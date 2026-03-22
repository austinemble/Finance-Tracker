import { useState } from "react";
import { useApi } from "../hooks/useApi";
import { goalsApi } from "../services/api";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";

export default function GoalsPage() {
  const { data: goals, loading, reload } = useApi(() => goalsApi.list());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ goalName: "", targetAmount: 0, currentAmount: 0, deadlineDate: "" });
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm({ goalName: "", targetAmount: 0, currentAmount: 0, deadlineDate: "" });
    setModalOpen(true);
  }

  function openEdit(g) {
    setEditing(g);
    setForm({
      goalName: g.goalName,
      targetAmount: Number(g.targetAmount),
      currentAmount: Number(g.currentAmount),
      deadlineDate: new Date(g.deadlineDate).toISOString().split("T")[0],
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await goalsApi.update(editing.id, form);
        toast.success("Goal updated");
      } else {
        await goalsApi.create(form);
        toast.success("Goal created");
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
    if (!confirm("Delete this goal?")) return;
    try {
      await goalsApi.delete(id);
      toast.success("Goal deleted");
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Goals</h1>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Goal
        </button>
      </div>

      {(!goals || goals.length === 0) ? (
        <EmptyState message="No goals yet" action={<button onClick={openCreate} className="btn-primary">Set your first goal</button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((Number(g.currentAmount) / Number(g.targetAmount)) * 100));
            const daysLeft = Math.max(0, Math.ceil((new Date(g.deadlineDate) - new Date()) / 86400000));
            return (
              <div key={g.id} className="card space-y-3">
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold text-gray-900">{g.goalName}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${pct >= 100 ? "bg-emerald-100 text-emerald-700" : "bg-primary-100 text-primary-700"}`}>
                    {pct}%
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-gray-200">
                  <div className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-emerald-500" : "bg-primary-500"}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between text-sm text-gray-500">
                  <span>₹{Number(g.currentAmount).toLocaleString("en-IN")}</span>
                  <span>₹{Number(g.targetAmount).toLocaleString("en-IN")}</span>
                </div>
                <p className="text-xs text-gray-400">{daysLeft} days remaining &middot; Due {new Date(g.deadlineDate).toLocaleDateString()}</p>
                <div className="flex gap-2 border-t border-gray-100 pt-3">
                  <button onClick={() => openEdit(g)} className="btn-secondary flex items-center gap-1 text-xs">
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button onClick={() => handleDelete(g.id)} className="btn-danger flex items-center gap-1 text-xs">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Goal" : "New Goal"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Goal Name</label>
            <input className="input-field" value={form.goalName} onChange={(e) => setForm({ ...form, goalName: e.target.value })} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Target Amount</label>
              <input className="input-field" type="number" step="0.01" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: +e.target.value })} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Current Amount</label>
              <input className="input-field" type="number" step="0.01" value={form.currentAmount} onChange={(e) => setForm({ ...form, currentAmount: +e.target.value })} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Deadline</label>
            <input className="input-field" type="date" value={form.deadlineDate} onChange={(e) => setForm({ ...form, deadlineDate: e.target.value })} required />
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
