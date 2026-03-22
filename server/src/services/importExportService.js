const XLSX = require("xlsx");
const { parse } = require("csv-parse/sync");
const fs = require("fs");
const path = require("path");
const prisma = require("../config/prisma");
const recurringRuleService = require("./recurringRuleService");

function parseUploadedFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === ".csv") {
    const content = fs.readFileSync(filePath, "utf-8");
    const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });
    const headers = records.length > 0 ? Object.keys(records[0]) : [];
    return { headers, rows: records, rowCount: records.length };
  }

  if (ext === ".xlsx" || ext === ".xls") {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
    const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
    return { headers, rows, rowCount: rows.length };
  }

  const err = new Error("Unsupported file format. Use .csv, .xlsx, or .xls");
  err.status = 400;
  throw err;
}

async function importTransactions(rows, columnMapping) {
  const results = { imported: 0, skipped: 0, errors: [] };

  for (let i = 0; i < rows.length; i++) {
    try {
      const row = rows[i];
      const title = row[columnMapping.title] || "";
      const description = row[columnMapping.description] || "";
      const amount = parseFloat(row[columnMapping.amount]);
      const dateRaw = row[columnMapping.transactionDate];

      if (!title || isNaN(amount) || !dateRaw) {
        results.skipped++;
        results.errors.push({ row: i + 1, reason: "Missing required fields (title, amount, or date)" });
        continue;
      }

      const transactionDate = new Date(dateRaw);
      if (isNaN(transactionDate.getTime())) {
        results.skipped++;
        results.errors.push({ row: i + 1, reason: `Invalid date: "${dateRaw}"` });
        continue;
      }

      let categoryId = null;
      let accountId = columnMapping.accountId
        ? row[columnMapping.accountId] || null
        : columnMapping.defaultAccountId || null;

      const ruleMatch = await recurringRuleService.matchTransaction(title, description);
      if (ruleMatch) {
        if (!categoryId) categoryId = ruleMatch.categoryId;
        if (!accountId) accountId = ruleMatch.accountId;
      }

      if (!accountId) {
        results.skipped++;
        results.errors.push({ row: i + 1, reason: "No account could be determined" });
        continue;
      }

      await prisma.transaction.create({
        data: {
          title,
          description: description || null,
          amount,
          transactionDate,
          accountId,
          categoryId,
          isRequired: false,
        },
      });

      results.imported++;
    } catch (err) {
      results.skipped++;
      results.errors.push({ row: i + 1, reason: err.message });
    }
  }

  return results;
}

async function exportTransactions(filters = {}) {
  const where = {};
  if (filters.accountId) where.accountId = filters.accountId;
  if (filters.categoryId) where.categoryId = filters.categoryId;
  if (filters.from || filters.to) {
    where.transactionDate = {};
    if (filters.from) where.transactionDate.gte = new Date(filters.from);
    if (filters.to) where.transactionDate.lte = new Date(filters.to);
  }

  const transactions = await prisma.transaction.findMany({
    where,
    include: { account: true, category: true },
    orderBy: { transactionDate: "desc" },
  });

  const exportData = transactions.map((t) => ({
    Date: t.transactionDate.toISOString().split("T")[0],
    Title: t.title,
    Description: t.description || "",
    Amount: Number(t.amount),
    Required: t.isRequired ? "Yes" : "No",
    Account: t.account.bankName,
    "Account Code": t.account.code,
    Category: t.category?.name || "Uncategorized",
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);

  ws["!cols"] = [
    { wch: 12 }, { wch: 30 }, { wch: 40 }, { wch: 14 },
    { wch: 10 }, { wch: 20 }, { wch: 15 }, { wch: 20 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Transactions");

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
}

module.exports = { parseUploadedFile, importTransactions, exportTransactions };
