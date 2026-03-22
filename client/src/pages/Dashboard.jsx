import { useApi } from "../hooks/useApi";
import { accountsApi, transactionsApi, goalsApi } from "../services/api";
import Spinner from "../components/Spinner";
import { Wallet, ArrowLeftRight, Target, TrendingUp } from "lucide-react";

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`rounded-lg p-3 ${color}`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: accounts, loading: loadingAccounts } = useApi(() => accountsApi.list());
  const { data: txResult, loading: loadingTx } = useApi(() =>
    transactionsApi.list({ limit: 10 })
  );
  const { data: goals, loading: loadingGoals } = useApi(() => goalsApi.list());

  if (loadingAccounts || loadingTx || loadingGoals) return <Spinner />;

  const totalBalance = (accounts || []).reduce(
    (sum, a) => sum + Number(a.currentBalance),
    0
  );
  const activeAccounts = (accounts || []).filter((a) => a.isActive).length;
  const recentTx = txResult?.data || [];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Balance"
          value={`₹${totalBalance.toLocaleString("en-IN")}`}
          icon={TrendingUp}
          color="bg-emerald-500"
        />
        <StatCard
          label="Active Accounts"
          value={activeAccounts}
          icon={Wallet}
          color="bg-primary-500"
        />
        <StatCard
          label="Transactions"
          value={txResult?.total || 0}
          icon={ArrowLeftRight}
          color="bg-amber-500"
        />
        <StatCard
          label="Active Goals"
          value={(goals || []).length}
          icon={Target}
          color="bg-violet-500"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-4 text-lg font-semibold">Recent Transactions</h2>
          {recentTx.length === 0 ? (
            <p className="text-sm text-gray-400">No transactions yet</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentTx.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{tx.title}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(tx.transactionDate).toLocaleDateString()} &middot;{" "}
                      {tx.category?.name || "Uncategorized"}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      Number(tx.amount) >= 0 ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {Number(tx.amount) >= 0 ? "+" : ""}₹
                    {Math.abs(Number(tx.amount)).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="mb-4 text-lg font-semibold">Goals Progress</h2>
          {(goals || []).length === 0 ? (
            <p className="text-sm text-gray-400">No goals set</p>
          ) : (
            <div className="space-y-4">
              {(goals || []).map((g) => {
                const pct = Math.min(
                  100,
                  Math.round((Number(g.currentAmount) / Number(g.targetAmount)) * 100)
                );
                return (
                  <div key={g.id}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-700">{g.goalName}</span>
                      <span className="text-gray-500">{pct}%</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-gray-200">
                      <div
                        className="h-full rounded-full bg-primary-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-gray-400">
                      ₹{Number(g.currentAmount).toLocaleString("en-IN")} / ₹
                      {Number(g.targetAmount).toLocaleString("en-IN")}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
