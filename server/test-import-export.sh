#!/bin/bash
BASE="http://localhost:4000/api"
PASS=0
FAIL=0

check() {
  local desc="$1" expected="$2" actual="$3" body="$4"
  if [ "$actual" = "$expected" ]; then
    echo "  PASS: $desc (HTTP $actual)"
    PASS=$((PASS + 1))
  else
    echo "  FAIL: $desc (expected $expected, got $actual)"
    echo "        Body: $body"
    FAIL=$((FAIL + 1))
  fi
}

echo "============================================"
echo "  IMPORT / EXPORT PIPELINE TEST"
echo "============================================"

# Create a test CSV file
cat > /tmp/test-transactions.csv << 'CSVEOF'
Date,Title,Description,Amount
2026-03-01,Monthly Salary,Salary credit for March,75000
2026-03-03,Netflix Subscription,Monthly streaming sub,-649
2026-03-05,Grocery Store,Weekly groceries at BigBasket,-2300
2026-03-07,Uber Ride,Office commute,-350
2026-03-10,Electricity Bill,March power bill,-2800
2026-03-12,Swiggy Order,Dinner delivery,-450
2026-03-15,Amazon Purchase,Office supplies,-1200
2026-03-18,Freelance Income,Web design project,25000
2026-03-20,,,
2026-03-22,Bad Date Row,Testing invalid date,100
CSVEOF

echo ""
echo "[1] Upload CSV File"
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/import-export/upload" \
  -F "file=@/tmp/test-transactions.csv")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/import-export/upload" "200" "$CODE" "$BODY"

# Extract filePath using node, escaping backslashes
FILE_PATH=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).filePath)}catch(e){console.log('')}})")
HEADERS=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).headers.join(', '))}catch(e){console.log('')}})")
TOTAL_ROWS=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).totalRows)}catch(e){console.log('')}})")
SAMPLE_COUNT=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).sampleRows.length)}catch(e){console.log('')}})")

echo "    -> File path: $FILE_PATH"
echo "    -> Headers: $HEADERS"
echo "    -> Total rows: $TOTAL_ROWS"
echo "    -> Sample rows returned: $SAMPLE_COUNT"

if [ "$HEADERS" = "Date, Title, Description, Amount" ]; then
  echo "  PASS: Correct headers parsed"
  PASS=$((PASS + 1))
else
  echo "  FAIL: Headers mismatch (got: $HEADERS)"
  FAIL=$((FAIL + 1))
fi

if [ "$TOTAL_ROWS" = "10" ]; then
  echo "  PASS: Correct row count (10)"
  PASS=$((PASS + 1))
else
  echo "  FAIL: Expected 10 rows, got $TOTAL_ROWS"
  FAIL=$((FAIL + 1))
fi

# Get first account ID for import
FIRST_ACC_ID=$(curl -s "$BASE/accounts" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d)[0].id)}catch(e){console.log('')}})")
echo "    Using default accountId: $FIRST_ACC_ID"

echo ""
echo "[2] Import with Column Mapping"

# Upload a fresh file since import deletes it
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/import-export/upload" \
  -F "file=@/tmp/test-transactions.csv")
BODY2=$(echo "$RESP" | head -n -1)
FILE_PATH=$(echo "$BODY2" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).filePath)}catch(e){console.log('')}})")
echo "    -> Fresh upload path: $FILE_PATH"

# Build the JSON payload using node to handle path escaping properly
IMPORT_PAYLOAD=$(node -e "console.log(JSON.stringify({
  filePath: '$FILE_PATH',
  columnMapping: {
    title: 'Title',
    description: 'Description',
    amount: 'Amount',
    transactionDate: 'Date',
    defaultAccountId: '$FIRST_ACC_ID'
  }
}))")

RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/import-export/import" \
  -H "Content-Type: application/json" \
  -d "$IMPORT_PAYLOAD")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/import-export/import" "200" "$CODE" "$BODY"

IMPORTED=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).imported)}catch(e){console.log('')}})")
SKIPPED=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).skipped)}catch(e){console.log('')}})")
ERR_COUNT=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).errors.length)}catch(e){console.log('')}})")

echo "    -> Imported: $IMPORTED"
echo "    -> Skipped: $SKIPPED"
echo "    -> Errors: $ERR_COUNT"

if [ "$IMPORTED" -gt 0 ] 2>/dev/null; then
  echo "  PASS: Transactions imported successfully ($IMPORTED records)"
  PASS=$((PASS + 1))
else
  echo "  FAIL: No transactions imported"
  FAIL=$((FAIL + 1))
fi

if [ "$SKIPPED" -gt 0 ] 2>/dev/null; then
  echo "  PASS: Invalid rows correctly skipped ($SKIPPED)"
  PASS=$((PASS + 1))
else
  echo "  FAIL: Expected some skipped rows"
  FAIL=$((FAIL + 1))
fi

echo ""
echo "[3] Verify auto-categorization via Recurring Rules"
RESP=$(curl -s "$BASE/transactions?limit=100")
NETFLIX_CAT=$(echo "$RESP" | node -e "
  process.stdin.on('data', d => {
    try {
      const txs = JSON.parse(d).data;
      const netflix = txs.find(t => t.title.includes('Netflix'));
      console.log(netflix && netflix.category ? netflix.category.name : 'null');
    } catch(e) { console.log('error: ' + e.message); }
  });
")
echo "    Netflix transaction category: $NETFLIX_CAT"
if [ "$NETFLIX_CAT" != "null" ] && [ -n "$NETFLIX_CAT" ]; then
  echo "  PASS: Netflix auto-categorized to '$NETFLIX_CAT'"
  PASS=$((PASS + 1))
else
  echo "  FAIL: Netflix was not auto-categorized"
  FAIL=$((FAIL + 1))
fi

SALARY_CAT=$(echo "$RESP" | node -e "
  process.stdin.on('data', d => {
    try {
      const txs = JSON.parse(d).data;
      const sal = txs.find(t => t.title.includes('Salary') && t.description && t.description.includes('March'));
      console.log(sal && sal.category ? sal.category.name : 'null');
    } catch(e) { console.log('error: ' + e.message); }
  });
")
echo "    Imported Salary category: $SALARY_CAT"
if [ "$SALARY_CAT" != "null" ] && [ -n "$SALARY_CAT" ]; then
  echo "  PASS: Salary auto-categorized to '$SALARY_CAT'"
  PASS=$((PASS + 1))
else
  echo "  FAIL: Salary was not auto-categorized"
  FAIL=$((FAIL + 1))
fi

ELEC_CAT=$(echo "$RESP" | node -e "
  process.stdin.on('data', d => {
    try {
      const txs = JSON.parse(d).data;
      const e = txs.find(t => t.title.includes('Electricity') && t.description && t.description.includes('March power'));
      console.log(e && e.category ? e.category.name : 'null');
    } catch(e) { console.log('error: ' + e.message); }
  });
")
echo "    Imported Electricity category: $ELEC_CAT"
if [ "$ELEC_CAT" != "null" ] && [ -n "$ELEC_CAT" ]; then
  echo "  PASS: Electricity auto-categorized to '$ELEC_CAT'"
  PASS=$((PASS + 1))
else
  echo "  FAIL: Electricity was not auto-categorized"
  FAIL=$((FAIL + 1))
fi

echo ""
echo "[4] Export to Excel"
RESP=$(curl -s -w "\n%{http_code}" -o /tmp/test-export.xlsx "$BASE/import-export/export")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/import-export/export" "200" "$CODE" ""

FILE_SIZE=$(wc -c < /tmp/test-export.xlsx 2>/dev/null || echo "0")
echo "    -> Export file size: ${FILE_SIZE} bytes"
if [ "$FILE_SIZE" -gt 100 ] 2>/dev/null; then
  echo "  PASS: Export file generated with content"
  PASS=$((PASS + 1))
else
  echo "  FAIL: Export file is empty or too small"
  FAIL=$((FAIL + 1))
fi

RESP=$(curl -s -w "\n%{http_code}" -o /tmp/test-export-filtered.xlsx \
  "$BASE/import-export/export?from=2026-03-01&to=2026-03-15")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/import-export/export (date filtered)" "200" "$CODE" ""

echo ""
echo "[5] Validation: import without required mapping"
RESP2=$(curl -s -w "\n%{http_code}" -X POST "$BASE/import-export/upload" \
  -F "file=@/tmp/test-transactions.csv")
BODY5=$(echo "$RESP2" | head -n -1)
FP5=$(echo "$BODY5" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).filePath)}catch(e){console.log('')}})")

PAYLOAD5=$(node -e "console.log(JSON.stringify({filePath:'$FP5',columnMapping:{title:'Title'}}))")
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/import-export/import" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD5")
CODE=$(echo "$RESP" | tail -1)
check "POST import (missing required mapping -> 400)" "400" "$CODE" ""

echo ""
echo "[6] Validation: upload invalid file type"
echo "not a real file" > /tmp/test-bad.txt
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/import-export/upload" \
  -F "file=@/tmp/test-bad.txt")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST upload (bad file type -> 400)" "400" "$CODE" "$BODY"

rm -f /tmp/test-transactions.csv /tmp/test-export.xlsx /tmp/test-export-filtered.xlsx /tmp/test-bad.txt

echo ""
echo "============================================"
echo "  RESULTS: $PASS passed, $FAIL failed"
echo "============================================"
