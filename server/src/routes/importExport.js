const { Router } = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const importExportService = require("../services/importExportService");

const uploadDir = process.env.UPLOAD_DIR || "./uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const allowed = [".csv", ".xlsx", ".xls"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) return cb(null, true);
    cb(new Error("Only .csv, .xlsx, and .xls files are allowed"));
  },
  limits: { fileSize: 10 * 1024 * 1024 },
});

const router = Router();

function handleUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}

router.post("/upload", handleUpload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  const normalizedPath = req.file.path.replace(/\\/g, "/");
  const parsed = importExportService.parseUploadedFile(normalizedPath);
  res.json({
    fileName: req.file.originalname,
    filePath: normalizedPath,
    headers: parsed.headers,
    sampleRows: parsed.rows.slice(0, 5),
    totalRows: parsed.rowCount,
  });
});

router.post("/import", async (req, res) => {
  const { filePath, columnMapping } = req.body;

  if (!filePath || !columnMapping) {
    return res.status(400).json({ error: "filePath and columnMapping are required" });
  }

  if (!columnMapping.title || !columnMapping.amount || !columnMapping.transactionDate) {
    return res.status(400).json({
      error: "columnMapping must include title, amount, and transactionDate",
    });
  }

  const parsed = importExportService.parseUploadedFile(filePath);
  const results = await importExportService.importTransactions(parsed.rows, columnMapping);

  try {
    fs.unlinkSync(filePath);
  } catch (_) { }

  res.json(results);
});

router.get("/export", async (req, res) => {
  const { accountId, categoryId, from, to } = req.query;
  const buffer = await importExportService.exportTransactions({ accountId, categoryId, from, to });

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename=transactions-${Date.now()}.xlsx`);
  res.send(buffer);
});

module.exports = router;
