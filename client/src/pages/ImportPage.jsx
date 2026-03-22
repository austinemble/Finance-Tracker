import { useState } from "react";
import { importExportApi, accountsApi } from "../services/api";
import { useApi } from "../hooks/useApi";
import Spinner from "../components/Spinner";
import toast from "react-hot-toast";
import { Upload, FileSpreadsheet, ArrowRight, CheckCircle2 } from "lucide-react";

const TX_FIELDS = [
  { key: "title", label: "Title", required: true },
  { key: "description", label: "Description", required: false },
  { key: "amount", label: "Amount", required: true },
  { key: "transactionDate", label: "Transaction Date", required: true },
  { key: "accountId", label: "Account ID", required: false },
];

export default function ImportPage() {
  const { data: accounts } = useApi(() => accountsApi.list());
  const [step, setStep] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [columnMapping, setColumnMapping] = useState({});
  const [defaultAccountId, setDefaultAccountId] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await importExportApi.upload(file);
      setUploadResult(res.data);

      const initialMapping = {};
      TX_FIELDS.forEach(({ key }) => {
        const match = res.data.headers.find(
          (h) => h.toLowerCase().replace(/[_\s]/g, "") === key.toLowerCase()
        );
        if (match) initialMapping[key] = match;
      });
      setColumnMapping(initialMapping);
      setStep(2);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleImport() {
    if (!columnMapping.title || !columnMapping.amount || !columnMapping.transactionDate) {
      toast.error("Map at least Title, Amount, and Transaction Date");
      return;
    }

    if (!columnMapping.accountId && !defaultAccountId) {
      toast.error("Either map an Account ID column or select a default account");
      return;
    }

    setImporting(true);
    try {
      const mapping = { ...columnMapping };
      if (!mapping.accountId && defaultAccountId) {
        mapping.defaultAccountId = defaultAccountId;
      }

      const res = await importExportApi.import(uploadResult.filePath, mapping);
      setImportResult(res.data);
      setStep(3);
      toast.success(`Imported ${res.data.imported} transactions`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setImporting(false);
    }
  }

  function reset() {
    setStep(1);
    setUploadResult(null);
    setColumnMapping({});
    setImportResult(null);
    setDefaultAccountId("");
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Import Transactions</h1>

      <div className="flex items-center gap-4 text-sm">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${step >= s ? "bg-primary-600 text-white" : "bg-gray-200 text-gray-500"}`}>
              {step > s ? <CheckCircle2 className="h-5 w-5" /> : s}
            </div>
            <span className={step >= s ? "font-medium text-gray-900" : "text-gray-400"}>
              {s === 1 ? "Upload" : s === 2 ? "Map Columns" : "Results"}
            </span>
            {s < 3 && <ArrowRight className="mx-2 h-4 w-4 text-gray-300" />}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="card">
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 py-16">
            {uploading ? (
              <Spinner />
            ) : (
              <>
                <FileSpreadsheet className="mb-4 h-16 w-16 text-gray-300" />
                <p className="mb-2 text-sm text-gray-500">Upload a .csv, .xlsx, or .xls file</p>
                <label className="btn-primary flex cursor-pointer items-center gap-2">
                  <Upload className="h-4 w-4" /> Choose File
                  <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileUpload} className="hidden" />
                </label>
              </>
            )}
          </div>
        </div>
      )}

      {step === 2 && uploadResult && (
        <div className="space-y-6">
          <div className="card">
            <h2 className="mb-1 text-lg font-semibold">File: {uploadResult.fileName}</h2>
            <p className="text-sm text-gray-500">{uploadResult.totalRows} rows found</p>
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-semibold">Column Mapping</h2>
            <p className="text-sm text-gray-500">Map your file columns to transaction fields</p>

            {TX_FIELDS.map(({ key, label, required }) => (
              <div key={key} className="flex items-center gap-4">
                <label className="w-40 text-sm font-medium text-gray-700">
                  {label} {required && <span className="text-red-500">*</span>}
                </label>
                <select
                  className="input-field"
                  value={columnMapping[key] || ""}
                  onChange={(e) => setColumnMapping({ ...columnMapping, [key]: e.target.value })}
                >
                  <option value="">— Skip —</option>
                  {uploadResult.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            ))}

            <div className="flex items-center gap-4">
              <label className="w-40 text-sm font-medium text-gray-700">Default Account</label>
              <select className="input-field" value={defaultAccountId} onChange={(e) => setDefaultAccountId(e.target.value)}>
                <option value="">Select if no Account ID column</option>
                {(accounts || []).map((a) => <option key={a.id} value={a.id}>{a.bankName} ({a.code})</option>)}
              </select>
            </div>
          </div>

          {uploadResult.sampleRows.length > 0 && (
            <div className="card overflow-x-auto">
              <h2 className="mb-3 text-lg font-semibold">Preview (first 5 rows)</h2>
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-gray-50">
                  <tr>
                    {uploadResult.headers.map((h) => <th key={h} className="px-3 py-2 font-medium text-gray-600">{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {uploadResult.sampleRows.map((row, i) => (
                    <tr key={i}>
                      {uploadResult.headers.map((h) => <td key={h} className="px-3 py-2 text-gray-700">{row[h]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={reset} className="btn-secondary">Start Over</button>
            <button onClick={handleImport} disabled={importing} className="btn-primary">
              {importing ? "Importing..." : "Import Transactions"}
            </button>
          </div>
        </div>
      )}

      {step === 3 && importResult && (
        <div className="card space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
            <h2 className="text-xl font-semibold text-gray-900">Import Complete</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-emerald-50 p-4 text-center">
              <p className="text-2xl font-bold text-emerald-700">{importResult.imported}</p>
              <p className="text-sm text-emerald-600">Imported</p>
            </div>
            <div className="rounded-lg bg-amber-50 p-4 text-center">
              <p className="text-2xl font-bold text-amber-700">{importResult.skipped}</p>
              <p className="text-sm text-amber-600">Skipped</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-4 text-center">
              <p className="text-2xl font-bold text-gray-700">{importResult.imported + importResult.skipped}</p>
              <p className="text-sm text-gray-600">Total Rows</p>
            </div>
          </div>

          {importResult.errors.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-lg bg-red-50 p-4">
              <h3 className="mb-2 text-sm font-semibold text-red-800">Errors:</h3>
              {importResult.errors.map((err, i) => (
                <p key={i} className="text-xs text-red-700">Row {err.row}: {err.reason}</p>
              ))}
            </div>
          )}

          <button onClick={reset} className="btn-primary">Import Another File</button>
        </div>
      )}
    </div>
  );
}
