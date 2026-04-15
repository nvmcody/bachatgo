import { useEffect, useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { Search, Filter } from "lucide-react";
import { apiFetch, getStoredUser } from "../lib/api";
import { formatCurrency } from "../lib/format";

type Transaction = {
  date: string;
  description: string;
  amount: number;
  category: string;
};

export function Transactions() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const user = getStoredUser();

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    apiFetch<Transaction[]>(`/transactions/${user.id}`)
      .then(setAllTransactions)
      .catch((error) => console.error(error));
  }, [user?.id]);

  const categories = ["All", ...new Set(allTransactions.map((transaction) => transaction.category || "Other"))];

  const filteredTransactions = allTransactions.filter((transaction) => {
    const matchesSearch =
      transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      filterCategory === "All" || transaction.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="mb-8 text-3xl font-bold">Transactions</h1>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 transform text-muted-foreground" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search transactions..."
                  className="w-full rounded-xl border border-border bg-background pl-10 pr-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 transform text-muted-foreground" />
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="cursor-pointer appearance-none rounded-xl border border-border bg-background pl-10 pr-8 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                    <tr className="border-b border-border">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">Description</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">Category</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-muted-foreground">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((transaction, index) => (
                    <tr key={index} className="border-b border-border/60 hover:bg-accent/50">
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {new Date(transaction.date).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground">{transaction.description}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs text-primary">
                          {transaction.category}
                        </span>
                      </td>
                      <td className={`px-4 py-3 text-right text-sm font-medium ${
                        transaction.amount > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                      }`}>
                        {transaction.amount > 0 ? "+" : ""}
                        {formatCurrency(Math.abs(transaction.amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredTransactions.length === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No transactions found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
