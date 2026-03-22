import { useState } from "react";
import { useApi } from "../hooks/useApi";
import { categoriesApi } from "../services/api";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2, ChevronRight } from "lucide-react";

export default function CategoriesPage() {
  const { data: categories, loading, reload } = useApi(() => categoriesApi.list());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", icon: "", parentCategoryId: "" });
  const [saving, setSaving] = useState(false);

  function openCreate(parentId = null) {
    setEditing(null);
    setForm({ name: "", icon: "", parentCategoryId: parentId || "" });
    setModalOpen(true);
  }

  function openEdit(cat) {
    setEditing(cat);
    setForm({ name: cat.name, icon: cat.icon || "", parentCategoryId: cat.parentCategoryId || "" });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, parentCategoryId: form.parentCategoryId || null };
      if (editing) {
        await categoriesApi.update(editing.id, payload);
        toast.success("Category updated");
      } else {
        await categoriesApi.create(payload);
        toast.success("Category created");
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
    if (!confirm("Delete this category?")) return;
    try {
      await categoriesApi.delete(id);
      toast.success("Category deleted");
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) return <Spinner />;

  const roots = (categories || []).filter((c) => !c.parentCategoryId);
  const childrenOf = (parentId) => (categories || []).filter((c) => c.parentCategoryId === parentId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
        <button onClick={() => openCreate()} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </div>

      {roots.length === 0 ? (
        <EmptyState message="No categories yet" action={<button onClick={() => openCreate()} className="btn-primary">Create your first category</button>} />
      ) : (
        <div className="space-y-2">
          {roots.map((cat) => (
            <div key={cat.id} className="card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{cat.icon || "📁"}</span>
                  <span className="font-medium text-gray-900">{cat.name}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openCreate(cat.id)} className="btn-secondary text-xs">+ Sub</button>
                  <button onClick={() => openEdit(cat)} className="btn-secondary text-xs"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => handleDelete(cat.id)} className="btn-danger text-xs"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              {childrenOf(cat.id).length > 0 && (
                <div className="mt-3 ml-6 space-y-2 border-l-2 border-gray-100 pl-4">
                  {childrenOf(cat.id).map((child) => (
                    <div key={child.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                        <span className="text-sm">{child.icon || "📄"}</span>
                        <span className="text-sm text-gray-700">{child.name}</span>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(child)} className="btn-secondary text-xs"><Pencil className="h-3 w-3" /></button>
                        <button onClick={() => handleDelete(child.id)} className="btn-danger text-xs"><Trash2 className="h-3 w-3" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Category" : "New Category"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Name</label>
            <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Icon (emoji or name)</label>
            <input className="input-field" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="e.g. 🍔 or utensils" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Parent Category</label>
            <select className="input-field" value={form.parentCategoryId} onChange={(e) => setForm({ ...form, parentCategoryId: e.target.value })}>
              <option value="">None (root level)</option>
              {(categories || []).filter((c) => !c.parentCategoryId && c.id !== editing?.id).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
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
