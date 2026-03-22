import { useState } from "react";
import { useApi } from "../hooks/useApi";
import { transactionsApi, accountsApi, categoriesApi, importExportApi } from "../services/api";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2, Download } from "lucide-react";

export default function TransactionsPage() {
  const [filters, setFilters] = useState({ page: 1, limit: 20, accountId: "", categoryId: "", from: "", to: "" });
  const { data: result, loading, reload } = useApi(
    () => transactionsApi.list(Object.fromEntries(Object.entries(filters).filter(([, v]) => v))),
    [filters.page, filters.accountId, filters.categoryId, filters.from, filters.to]
  );
  const { data: accounts } = useApi(() => accountsApi.list());
  const { data: categories } = useApi(() => categoriesApi.list());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: "", description: "", amount: 0, transactionDate: "",
    isRequired: false, attachmentUrl: "", accountId: "", categoryId: "",
  });
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm({
      title: "", description: "", amount: 0,
      transactionDate: new Date().toISOString().split("T")[0],
      isRequired: false, attachmentUrl: "", accountId: "", categoryId: "",
    });
    setModalOpen(true);
  }

  function openEdit(tx) {
    setEditing(tx);
    setForm({
      title: tx.title,
      description: tx.description || "",
      amount: Number(tx.amount),
      transactionDate: new Date(tx.transactionDate).toISOString().split("T")[0],
      isRequired: tx.isRequired,
      attachmentUrl: tx.attachmentUrl || "",
      accountId: tx.accountId,
      categoryId: tx.categoryId || "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, categoryId: form.categoryId || null };
      if (editing) {
        await transactionsApi.update(editing.id, payload);
        toast.success("Transaction updated");
      } else {
        await transactionsApi.create(payload);
        toast.success("Transaction created");
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this transaction?")) return;
    try {
      await transactionsApi.delete(id);
      toast.success("Transaction deleted");
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function handleExport() {
    const params = {};
    if (filters.accountId) params.accountId = filters.accountId;
    if (filters.categoryId) params.categoryId = filters.categoryId;
    if (filters.from) params.from = filters.from;
    if (filters.to) params.to = filters.to;
    window.open(importExportApi.exportUrl(params), "_blank");
  }

  if (loading) return <Spinner />;

  const transactions = result?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn-secondary flex items-center gap-2">
            <Download className="h-4 w-4" /> Export
          </button>
          <button onClick={openCreate} className="btn-primary flex items-center gap-2">
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>

      <div className="card flex flex-wrap gap-3">
        <select className="input-field w-auto" value={filters.accountId} onChange={(e) => setFilters({ ...filters, accountId: e.target.value, page: 1 })}>
          <option value="">All Accounts</option>
          {(accounts || []).map((a) => <option key={a.id} value={a.id}>{a.bankName} ({a.code})</option>)}
        </select>
        <select className="input-field w-auto" value={filters.categoryId} onChange={(e) => setFilters({ ...filters, categoryId: e.target.value, page: 1 })}>
          <option value="">All Categories</option>
          {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input type="date" className="input-field w-auto" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value, page: 1 })} placeholder="From" />
        <input type="date" className="input-field w-auto" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value, page: 1 })} placeholder="To" />
      </div>

      {transactions.length === 0 ? (
        <EmptyState message="No transactions found" action={<button onClick={openCreate} className="btn-primary">Add a transaction</button>} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-600">Date</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Title</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Account</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Category</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">Amount</th>
                  <th className="px-4 py-3 font-medium text-gray-600"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{new Date(tx.transactionDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{tx.title}</div>
                      {tx.description && <div className="text-xs text-gray-400">{tx.description}</div>}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{tx.account?.bankName}</td>
                    <td className="px-4 py-3 text-gray-600">{tx.category?.name || "—"}</td>
                    <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${Number(tx.amount) >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                      {Number(tx.amount) >= 0 ? "+" : ""}₹{Math.abs(Number(tx.amount)).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(tx)} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => handleDelete(tx.id)} className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Page {result.page} of {result.totalPages} ({result.total} total)</p>
              <div className="flex gap-2">
                <button disabled={result.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })} className="btn-secondary">Previous</button>
                <button disabled={result.page >= result.totalPages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })} className="btn-secondary">Next</button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Transaction" : "New Transaction"} wide>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Title</label>
              <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Amount</label>
              <input className="input-field" type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: +e.target.value })} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Date</label>
              <input className="input-field" type="date" value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Account</label>
              <select className="input-field" value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })} required>
                <option value="">Select account</option>
                {(accounts || []).map((a) => <option key={a.id} value={a.id}>{a.bankName} ({a.code})</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Category</label>
              <select className="input-field" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">None</option>
                {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Attachment URL</label>
              <input className="input-field" value={form.attachmentUrl} onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })} placeholder="https://..." />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Description</label>
            <textarea className="input-field" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isRequired} onChange={(e) => setForm({ ...form, isRequired: e.target.checked })} className="rounded border-gray-300" />
            Required expense
          </label>
          <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving..." : editing ? "Update" : "Create"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
