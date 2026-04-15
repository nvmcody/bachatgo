import { useEffect, useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { StatCard } from "../components/StatCard";
import { DollarSign, ArrowLeftRight, Target, Heart } from "lucide-react";
import { apiFetch, getStoredUser } from "../lib/api";
import { formatCurrency } from "../lib/format";

type Transaction = {
  date: string;
  description?: string;
  category: string;
  amount: number;
};

type SummaryResponse = {
  score: number;
  transactionCount: number;
  totals: {
    expenses: number;
  };
  savingsRate: number;
};

export function Dashboard() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const user = getStoredUser();
  const userId = user?.id;

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/";
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      return;
    }

    apiFetch<Transaction[]>(`/transactions/${userId}`)
      .then(setTransactions)
      .catch((error) => console.error(error));

    apiFetch<SummaryResponse>(`/transactions/summary/${userId}`)
      .then(setSummary)
      .catch((error) => console.error(error));
  }, [userId]);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <h1 className="mb-6 text-3xl font-bold sm:mb-8">Dashboard</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          <StatCard title="Total Spending" value={formatCurrency(summary?.totals.expenses || 0)} icon={<DollarSign />} color="bg-primary/10" />
          <StatCard title="Transactions" value={(summary?.transactionCount || transactions.length).toString()} icon={<ArrowLeftRight />} color="bg-amber-100/80 dark:bg-amber-500/10" />
          <StatCard title="Savings Rate" value={`${summary?.savingsRate || 0}%`} icon={<Target />} color="bg-emerald-100 dark:bg-emerald-500/10" />
          <StatCard title="Health" value={`${summary?.score || 0}/100`} icon={<Heart />} color="bg-rose-100 dark:bg-rose-500/10" />
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <table className="w-full min-w-[560px]">
            <thead className="bg-accent/70">
              <tr>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>

            <tbody>
              {transactions.map((transaction, index) => (
                <tr key={index} className="border-t border-border/70">
                  <td className="px-4 py-3">{new Date(transaction.date).toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-3">{transaction.description || transaction.category}</td>
                  <td className={`px-4 py-3 text-right ${transaction.amount > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                    {formatCurrency(Math.abs(transaction.amount))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
