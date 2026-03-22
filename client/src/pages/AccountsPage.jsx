import { useState } from "react";
import { useApi } from "../hooks/useApi";
import { accountsApi } from "../services/api";
import Modal from "../components/Modal";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";

const EMPTY_FORM = {
  code: "",
  ifsc: "",
  bankName: "",
  isActive: true,
  currentBalance: 0,
  startingBalance: 0,
  accountType: "SAVINGS",
  loanDetails: { totalLoanAmount: 0, tenureMonths: 12, interestRate: 0, pendingPrincipal: 0, pendingInterest: 0 },
  creditDetails: { cardNumber: "", totalLimit: 0, totalPending: 0 },
};

const TYPE_BADGES = {
  SAVINGS: "bg-emerald-100 text-emerald-700",
  LOAN: "bg-amber-100 text-amber-700",
  CREDIT: "bg-violet-100 text-violet-700",
};

export default function AccountsPage() {
  const { data: accounts, loading, reload } = useApi(() => accountsApi.list());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(account) {
    setEditing(account);
    setForm({
      code: account.code,
      ifsc: account.ifsc || "",
      bankName: account.bankName,
      isActive: account.isActive,
      currentBalance: Number(account.currentBalance),
      startingBalance: Number(account.startingBalance),
      accountType: account.accountType,
      loanDetails: account.loanDetails
        ? {
            totalLoanAmount: Number(account.loanDetails.totalLoanAmount),
            tenureMonths: account.loanDetails.tenureMonths,
            interestRate: Number(account.loanDetails.interestRate),
            pendingPrincipal: Number(account.loanDetails.pendingPrincipal),
            pendingInterest: Number(account.loanDetails.pendingInterest),
          }
        : EMPTY_FORM.loanDetails,
      creditDetails: account.creditDetails
        ? {
            cardNumber: account.creditDetails.cardNumber,
            totalLimit: Number(account.creditDetails.totalLimit),
            totalPending: Number(account.creditDetails.totalPending),
          }
        : EMPTY_FORM.creditDetails,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        loanDetails: form.accountType === "LOAN" ? form.loanDetails : undefined,
        creditDetails: form.accountType === "CREDIT" ? form.creditDetails : undefined,
      };
      if (editing) {
        await accountsApi.update(editing.id, payload);
        toast.success("Account updated");
      } else {
        await accountsApi.create(payload);
        toast.success("Account created");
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
    if (!confirm("Delete this account?")) return;
    try {
      await accountsApi.delete(id);
      toast.success("Account deleted");
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function updateField(path, value) {
    setForm((prev) => {
      if (path.includes(".")) {
        const [parent, child] = path.split(".");
        return { ...prev, [parent]: { ...prev[parent], [child]: value } };
      }
      return { ...prev, [path]: value };
    });
  }

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Accounts</h1>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Account
        </button>
      </div>

      {(!accounts || accounts.length === 0) ? (
        <EmptyState
          message="No accounts yet"
          action={<button onClick={openCreate} className="btn-primary">Create your first account</button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((a) => (
            <div key={a.id} className="card space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{a.bankName}</h3>
                  <p className="text-sm text-gray-500">{a.code}</p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGES[a.accountType]}`}>
                  {a.accountType}
                </span>
              </div>
              <div className="text-2xl font-bold text-gray-900">
                ₹{Number(a.currentBalance).toLocaleString("en-IN")}
              </div>
              {a.loanDetails && (
                <div className="space-y-1 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                  <p>Rate: {Number(a.loanDetails.interestRate)}% &middot; Tenure: {a.loanDetails.tenureMonths}mo</p>
                  <p>Principal: ₹{Number(a.loanDetails.pendingPrincipal).toLocaleString("en-IN")}</p>
                </div>
              )}
              {a.creditDetails && (
                <div className="space-y-1 rounded-lg bg-violet-50 p-3 text-xs text-violet-800">
                  <p>Card: {a.creditDetails.cardNumber}</p>
                  <p>Limit: ₹{Number(a.creditDetails.totalLimit).toLocaleString("en-IN")} &middot; Pending: ₹{Number(a.creditDetails.totalPending).toLocaleString("en-IN")}</p>
                </div>
              )}
              <div className="flex gap-2 border-t border-gray-100 pt-3">
                <button onClick={() => openEdit(a)} className="btn-secondary flex items-center gap-1 text-xs">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button onClick={() => handleDelete(a.id)} className="btn-danger flex items-center gap-1 text-xs">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Account" : "New Account"} wide>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Account Code</label>
              <input className="input-field" value={form.code} onChange={(e) => updateField("code", e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Bank Name</label>
              <input className="input-field" value={form.bankName} onChange={(e) => updateField("bankName", e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">IFSC</label>
              <input className="input-field" value={form.ifsc} onChange={(e) => updateField("ifsc", e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Account Type</label>
              <select className="input-field" value={form.accountType} onChange={(e) => updateField("accountType", e.target.value)}>
                <option value="SAVINGS">Savings / Debit</option>
                <option value="LOAN">Loan</option>
                <option value="CREDIT">Credit Card</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Starting Balance</label>
              <input className="input-field" type="number" step="0.01" value={form.startingBalance} onChange={(e) => updateField("startingBalance", +e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Current Balance</label>
              <input className="input-field" type="number" step="0.01" value={form.currentBalance} onChange={(e) => updateField("currentBalance", +e.target.value)} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => updateField("isActive", e.target.checked)} className="rounded border-gray-300" />
            Active
          </label>

          {form.accountType === "LOAN" && (
            <fieldset className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/50 p-4">
              <legend className="px-2 text-sm font-semibold text-amber-800">Loan Details</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-gray-600">Total Loan Amount</label>
                  <input className="input-field" type="number" step="0.01" value={form.loanDetails.totalLoanAmount} onChange={(e) => updateField("loanDetails.totalLoanAmount", +e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-gray-600">Tenure (months)</label>
                  <input className="input-field" type="number" value={form.loanDetails.tenureMonths} onChange={(e) => updateField("loanDetails.tenureMonths", +e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-gray-600">Interest Rate (%)</label>
                  <input className="input-field" type="number" step="0.01" value={form.loanDetails.interestRate} onChange={(e) => updateField("loanDetails.interestRate", +e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-gray-600">Pending Principal</label>
                  <input className="input-field" type="number" step="0.01" value={form.loanDetails.pendingPrincipal} onChange={(e) => updateField("loanDetails.pendingPrincipal", +e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-gray-600">Pending Interest</label>
                  <input className="input-field" type="number" step="0.01" value={form.loanDetails.pendingInterest} onChange={(e) => updateField("loanDetails.pendingInterest", +e.target.value)} required />
                </div>
              </div>
            </fieldset>
          )}

          {form.accountType === "CREDIT" && (
            <fieldset className="space-y-3 rounded-lg border border-violet-200 bg-violet-50/50 p-4">
              <legend className="px-2 text-sm font-semibold text-violet-800">Credit Card Details</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-gray-600">Card Number (masked)</label>
                  <input className="input-field" placeholder="XXXX-XXXX-XXXX-1234" value={form.creditDetails.cardNumber} onChange={(e) => updateField("creditDetails.cardNumber", e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-gray-600">Total Limit</label>
                  <input className="input-field" type="number" step="0.01" value={form.creditDetails.totalLimit} onChange={(e) => updateField("creditDetails.totalLimit", +e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-gray-600">Total Pending</label>
                  <input className="input-field" type="number" step="0.01" value={form.creditDetails.totalPending} onChange={(e) => updateField("creditDetails.totalPending", +e.target.value)} />
                </div>
              </div>
            </fieldset>
          )}

          <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving..." : editing ? "Update" : "Create"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
