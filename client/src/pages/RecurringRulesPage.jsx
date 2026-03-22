import { useState } from "react";
import { useApi } from "../hooks/useApi";
import { recurringRulesApi, accountsApi, categoriesApi } from "../services/api";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";

export default function RecurringRulesPage() {
  const { data: rules, loading, reload } = useApi(() => recurringRulesApi.list());
  const { data: accounts } = useApi(() => accountsApi.list());
  const { data: categories } = useApi(() => categoriesApi.list());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ matchString: "", targetCategoryId: "", targetAccountId: "" });
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm({ matchString: "", targetCategoryId: "", targetAccountId: "" });
    setModalOpen(true);
  }

  function openEdit(rule) {
    setEditing(rule);
    setForm({
      matchString: rule.matchString,
      targetCategoryId: rule.targetCategoryId || "",
      targetAccountId: rule.targetAccountId || "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        targetCategoryId: form.targetCategoryId || null,
        targetAccountId: form.targetAccountId || null,
      };
      if (editing) {
        await recurringRulesApi.update(editing.id, payload);
        toast.success("Rule updated");
      } else {
        await recurringRulesApi.create(payload);
        toast.success("Rule created");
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
    if (!confirm("Delete this rule?")) return;
    try {
      await recurringRulesApi.delete(id);
      toast.success("Rule deleted");
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Recurring Rules</h1>
          <p className="text-sm text-gray-500">Auto-categorize imported transactions by matching keywords</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Rule
        </button>
      </div>

      {(!rules || rules.length === 0) ? (
        <EmptyState message="No recurring rules yet" action={<button onClick={openCreate} className="btn-primary">Create your first rule</button>} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="px-4 py-3 font-medium text-gray-600">Match String</th>
                <th className="px-4 py-3 font-medium text-gray-600">Target Category</th>
                <th className="px-4 py-3 font-medium text-gray-600">Target Account</th>
                <th className="px-4 py-3 font-medium text-gray-600"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <code className="rounded bg-gray-100 px-2 py-0.5 text-sm">{rule.matchString}</code>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{rule.targetCategory?.name || "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{rule.targetAccount?.bankName || "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(rule)} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(rule.id)} className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Rule" : "New Rule"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Match String</label>
            <input className="input-field" value={form.matchString} onChange={(e) => setForm({ ...form, matchString: e.target.value })} placeholder='e.g. "Netflix", "Salary"' required />
            <p className="mt-1 text-xs text-gray-400">Transactions with this text in title/description will be auto-matched</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Target Category</label>
            <select className="input-field" value={form.targetCategoryId} onChange={(e) => setForm({ ...form, targetCategoryId: e.target.value })}>
              <option value="">None</option>
              {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Target Account</label>
            <select className="input-field" value={form.targetAccountId} onChange={(e) => setForm({ ...form, targetAccountId: e.target.value })}>
              <option value="">None</option>
              {(accounts || []).map((a) => <option key={a.id} value={a.id}>{a.bankName} ({a.code})</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving..." : editing ? "Update" : "Create"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
