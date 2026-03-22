#!/bin/bash
BASE="http://localhost:4000/api"
PASS=0
FAIL=0
ERRORS=""

check() {
  local desc="$1"
  local expected_code="$2"
  local actual_code="$3"
  local body="$4"
  if [ "$actual_code" = "$expected_code" ]; then
    echo "  PASS: $desc (HTTP $actual_code)"
    PASS=$((PASS + 1))
  else
    echo "  FAIL: $desc (expected $expected_code, got $actual_code)"
    echo "        Body: $body"
    FAIL=$((FAIL + 1))
    ERRORS="$ERRORS\n  - $desc"
  fi
}

echo "============================================"
echo "  FINANCE TRACKER API TEST SUITE"
echo "============================================"

# ── Health Check ──
echo ""
echo "[1] Health Check"
RESP=$(curl -s -w "\n%{http_code}" "$BASE/health")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "GET /api/health" "200" "$CODE" "$BODY"

# ── Accounts CRUD ──
echo ""
echo "[2] Accounts CRUD"

# List accounts (seeded)
RESP=$(curl -s -w "\n%{http_code}" "$BASE/accounts")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "GET /api/accounts (list seeded)" "200" "$CODE" ""

# Create SAVINGS account
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/accounts" -H "Content-Type: application/json" -d '{
  "code": "TEST-SAV-001",
  "bankName": "Test Savings Bank",
  "accountType": "SAVINGS",
  "currentBalance": 10000,
  "startingBalance": 5000
}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/accounts (create SAVINGS)" "201" "$CODE" "$BODY"
SAV_ID=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).id)}catch(e){console.log('')}})")
echo "    -> Savings ID: $SAV_ID"

# Create LOAN account
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/accounts" -H "Content-Type: application/json" -d '{
  "code": "TEST-LOAN-001",
  "bankName": "Test Loan Bank",
  "accountType": "LOAN",
  "currentBalance": -100000,
  "startingBalance": -200000,
  "loanDetails": {
    "totalLoanAmount": 200000,
    "tenureMonths": 36,
    "interestRate": 9.5,
    "pendingPrincipal": 100000,
    "pendingInterest": 25000
  }
}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/accounts (create LOAN with details)" "201" "$CODE" "$BODY"
LOAN_ID=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).id)}catch(e){console.log('')}})")
echo "    -> Loan ID: $LOAN_ID"

# Create CREDIT account
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/accounts" -H "Content-Type: application/json" -d '{
  "code": "TEST-CC-001",
  "bankName": "Test Credit Bank",
  "accountType": "CREDIT",
  "creditDetails": {
    "cardNumber": "XXXX-XXXX-XXXX-9999",
    "totalLimit": 150000,
    "totalPending": 5000
  }
}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/accounts (create CREDIT with details)" "201" "$CODE" "$BODY"
CC_ID=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).id)}catch(e){console.log('')}})")
echo "    -> Credit ID: $CC_ID"

# Validation: LOAN without loanDetails should fail
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/accounts" -H "Content-Type: application/json" -d '{
  "code": "TEST-BAD-001",
  "bankName": "Bad Loan",
  "accountType": "LOAN"
}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/accounts (LOAN without details -> 400)" "400" "$CODE" "$BODY"

# Get single account
RESP=$(curl -s -w "\n%{http_code}" "$BASE/accounts/$SAV_ID")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "GET /api/accounts/:id" "200" "$CODE" ""

# Update account
RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/accounts/$SAV_ID" -H "Content-Type: application/json" -d '{
  "bankName": "Updated Savings Bank",
  "currentBalance": 15000
}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "PUT /api/accounts/:id (update)" "200" "$CODE" ""

# Filter by type
RESP=$(curl -s -w "\n%{http_code}" "$BASE/accounts?accountType=LOAN")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "GET /api/accounts?accountType=LOAN (filter)" "200" "$CODE" ""

# ── Categories CRUD ──
echo ""
echo "[3] Categories CRUD"

RESP=$(curl -s -w "\n%{http_code}" "$BASE/categories")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "GET /api/categories (list seeded)" "200" "$CODE" ""

# Create root category
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/categories" -H "Content-Type: application/json" -d '{
  "name": "Test Category",
  "icon": "test-icon"
}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/categories (create root)" "201" "$CODE" "$BODY"
CAT_ID=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).id)}catch(e){console.log('')}})")
echo "    -> Category ID: $CAT_ID"

# Create sub-category
RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/categories" -H "Content-Type: application/json" -d "{
  \"name\": \"Test SubCategory\",
  \"icon\": \"sub-icon\",
  \"parentCategoryId\": \"$CAT_ID\"
}")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/categories (create subcategory)" "201" "$CODE" "$BODY"
SUBCAT_ID=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).id)}catch(e){console.log('')}})")

# Get tree
RESP=$(curl -s -w "\n%{http_code}" "$BASE/categories/tree")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/categories/tree" "200" "$CODE" ""

# Update category
RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/categories/$CAT_ID" -H "Content-Type: application/json" -d '{
  "name": "Updated Category"
}')
CODE=$(echo "$RESP" | tail -1)
check "PUT /api/categories/:id" "200" "$CODE" ""

# ── Goals CRUD ──
echo ""
echo "[4] Goals CRUD"

RESP=$(curl -s -w "\n%{http_code}" "$BASE/goals")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/goals (list seeded)" "200" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/goals" -H "Content-Type: application/json" -d '{
  "goalName": "Test Goal",
  "targetAmount": 50000,
  "currentAmount": 10000,
  "deadlineDate": "2026-12-31"
}')
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/goals (create)" "201" "$CODE" "$BODY"
GOAL_ID=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).id)}catch(e){console.log('')}})")
echo "    -> Goal ID: $GOAL_ID"

RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/goals/$GOAL_ID" -H "Content-Type: application/json" -d '{
  "currentAmount": 20000
}')
CODE=$(echo "$RESP" | tail -1)
check "PUT /api/goals/:id (update progress)" "200" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" "$BASE/goals/$GOAL_ID")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/goals/:id" "200" "$CODE" ""

# ── Transactions CRUD ──
echo ""
echo "[5] Transactions CRUD"

# Get first seeded account for FK
FIRST_ACC_ID=$(curl -s "$BASE/accounts" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d)[0].id)}catch(e){console.log('')}})")
FIRST_CAT_ID=$(curl -s "$BASE/categories" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d)[0].id)}catch(e){console.log('')}})")
echo "    Using accountId=$FIRST_ACC_ID, categoryId=$FIRST_CAT_ID"

RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/transactions" -H "Content-Type: application/json" -d "{
  \"title\": \"Test Transaction\",
  \"description\": \"API test transaction\",
  \"amount\": -500,
  \"transactionDate\": \"2026-03-22\",
  \"isRequired\": true,
  \"accountId\": \"$FIRST_ACC_ID\",
  \"categoryId\": \"$FIRST_CAT_ID\"
}")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/transactions (create)" "201" "$CODE" "$BODY"
TX_ID=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).id)}catch(e){console.log('')}})")
echo "    -> Transaction ID: $TX_ID"

RESP=$(curl -s -w "\n%{http_code}" "$BASE/transactions")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "GET /api/transactions (list with pagination)" "200" "$CODE" ""
TOTAL=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).total)}catch(e){console.log('?')}})")
echo "    -> Total transactions: $TOTAL"

RESP=$(curl -s -w "\n%{http_code}" "$BASE/transactions?accountId=$FIRST_ACC_ID&from=2026-03-01&to=2026-03-31")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/transactions (filtered by account+date)" "200" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/transactions/$TX_ID" -H "Content-Type: application/json" -d '{
  "title": "Updated Transaction",
  "amount": -750
}')
CODE=$(echo "$RESP" | tail -1)
check "PUT /api/transactions/:id (update)" "200" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" "$BASE/transactions/$TX_ID")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/transactions/:id" "200" "$CODE" ""

# ── Recurring Rules CRUD ──
echo ""
echo "[6] Recurring Rules CRUD"

RESP=$(curl -s -w "\n%{http_code}" "$BASE/recurring-rules")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/recurring-rules (list seeded)" "200" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/recurring-rules" -H "Content-Type: application/json" -d "{
  \"matchString\": \"Swiggy\",
  \"targetCategoryId\": \"$FIRST_CAT_ID\",
  \"targetAccountId\": \"$FIRST_ACC_ID\"
}")
CODE=$(echo "$RESP" | tail -1)
BODY=$(echo "$RESP" | head -n -1)
check "POST /api/recurring-rules (create)" "201" "$CODE" "$BODY"
RULE_ID=$(echo "$BODY" | node -e "process.stdin.on('data',d=>{try{console.log(JSON.parse(d).id)}catch(e){console.log('')}})")
echo "    -> Rule ID: $RULE_ID"

RESP=$(curl -s -w "\n%{http_code}" -X PUT "$BASE/recurring-rules/$RULE_ID" -H "Content-Type: application/json" -d '{
  "matchString": "Swiggy Order"
}')
CODE=$(echo "$RESP" | tail -1)
check "PUT /api/recurring-rules/:id (update)" "200" "$CODE" ""

# ── Delete Tests ──
echo ""
echo "[7] Delete Operations"

RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE/transactions/$TX_ID")
CODE=$(echo "$RESP" | tail -1)
check "DELETE /api/transactions/:id" "204" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE/recurring-rules/$RULE_ID")
CODE=$(echo "$RESP" | tail -1)
check "DELETE /api/recurring-rules/:id" "204" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE/goals/$GOAL_ID")
CODE=$(echo "$RESP" | tail -1)
check "DELETE /api/goals/:id" "204" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE/categories/$SUBCAT_ID")
CODE=$(echo "$RESP" | tail -1)
check "DELETE /api/categories/:id (subcategory)" "204" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE/categories/$CAT_ID")
CODE=$(echo "$RESP" | tail -1)
check "DELETE /api/categories/:id (root)" "204" "$CODE" ""

# Delete test accounts (no transactions attached to these)
RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE/accounts/$CC_ID")
CODE=$(echo "$RESP" | tail -1)
check "DELETE /api/accounts/:id (credit)" "204" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE/accounts/$LOAN_ID")
CODE=$(echo "$RESP" | tail -1)
check "DELETE /api/accounts/:id (loan)" "204" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE/accounts/$SAV_ID")
CODE=$(echo "$RESP" | tail -1)
check "DELETE /api/accounts/:id (savings)" "204" "$CODE" ""

# ── 404 Tests ──
echo ""
echo "[8] Error Handling"

RESP=$(curl -s -w "\n%{http_code}" "$BASE/accounts/nonexistent-id")
CODE=$(echo "$RESP" | tail -1)
check "GET /api/accounts/:id (not found -> 404)" "404" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/accounts" -H "Content-Type: application/json" -d '{}')
CODE=$(echo "$RESP" | tail -1)
check "POST /api/accounts (empty body -> 400)" "400" "$CODE" ""

RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE/transactions" -H "Content-Type: application/json" -d '{
  "title": "Bad TX",
  "amount": 100,
  "transactionDate": "2026-01-01",
  "accountId": "nonexistent-uuid"
}')
CODE=$(echo "$RESP" | tail -1)
check "POST /api/transactions (bad FK -> 400)" "400" "$CODE" ""

# ── Summary ──
echo ""
echo "============================================"
echo "  RESULTS: $PASS passed, $FAIL failed"
echo "============================================"
if [ $FAIL -gt 0 ]; then
  echo -e "  Failed tests: $ERRORS"
  exit 1
fi
