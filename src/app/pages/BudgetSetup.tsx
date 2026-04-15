import { useEffect, useMemo, useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { Plus } from "lucide-react";
import { apiFetch } from "../lib/api";
import { formatCurrency } from "../lib/format";

type Budget = {
  _id: string;
  category: string;
  amount: number;
  period: string;
  startDate: string;
  endDate?: string | null;
};

type UserProfile = {
  occupationType: string;
  monthlyIncome: number;
  budgetPreference: string;
  savingsGoalRate: number;
};

const categories = [
  "Food",
  "Transport",
  "Shopping",
  "Utilities",
  "Entertainment",
  "Health",
  "Education",
  "Savings",
  "Other",
];

const suggestionMap: Record<string, Array<{ category: string; share: number }>> = {
  student: [
    { category: "Food", share: 0.2 },
    { category: "Transport", share: 0.1 },
    { category: "Education", share: 0.2 },
    { category: "Savings", share: 0.1 },
  ],
  salaried: [
    { category: "Food", share: 0.15 },
    { category: "Utilities", share: 0.12 },
    { category: "Transport", share: 0.1 },
    { category: "Savings", share: 0.2 },
  ],
  "self-employed": [
    { category: "Food", share: 0.14 },
    { category: "Utilities", share: 0.1 },
    { category: "Transport", share: 0.1 },
    { category: "Savings", share: 0.18 },
  ],
  freelancer: [
    { category: "Food", share: 0.14 },
    { category: "Utilities", share: 0.1 },
    { category: "Transport", share: 0.08 },
    { category: "Savings", share: 0.2 },
  ],
};

export function BudgetSetup() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selectedCategory, setSelectedCategory] = useState(categories[0]);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [period, setPeriod] = useState("monthly");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");

  const loadBudgets = async () => {
    const data = await apiFetch<Budget[]>("/budgets");
    setBudgets(data);
  };

  useEffect(() => {
    loadBudgets().catch((error) => console.error(error));

    apiFetch<UserProfile>("/auth/me")
      .then((data) => {
        setProfile(data);
        setPeriod(data.budgetPreference || "monthly");
      })
      .catch((error) => console.error(error));
  }, []);

  const personalizedSuggestions = useMemo(() => {
    if (!profile?.monthlyIncome) {
      return [];
    }

    const rules = suggestionMap[profile.occupationType] || suggestionMap.salaried;
    return rules.map((rule) => ({
      category: rule.category,
      amount: profile.monthlyIncome * rule.share,
    }));
  }, [profile]);

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();

    await apiFetch("/budgets", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        category: selectedCategory,
        amount: Number(budgetAmount),
        period,
        startDate,
        endDate: period === "custom" ? endDate : null,
      }),
    });

    setBudgetAmount("");
    await loadBudgets();
  };

  const handleRemoveBudget = async (budgetId: string) => {
    await apiFetch(`/budgets/${budgetId}`, {
      method: "DELETE",
    });

    await loadBudgets();
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-3xl font-bold text-[#1F2937] mb-8">Budget Setup</h1>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-[#1F2937] mb-6">Set Budget Limit</h2>
              <form onSubmit={handleAddBudget} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Timeline</label>
                  <select
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                    <option value="custom">Custom range</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                    />
                  </div>

                  {period === "custom" && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Budget Amount (INR)</label>
                  <input
                    type="number"
                    value={budgetAmount}
                    onChange={(e) => setBudgetAmount(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                    placeholder="Enter budget amount"
                    required
                    min="0"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#2563EB] text-white py-3 rounded-lg hover:bg-[#1d4ed8] transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Save Budget
                </button>
              </form>
            </div>

            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-[#1F2937] mb-4">Personalized Starting Point</h2>
                {profile ? (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600 capitalize">
                      Profile: {profile.occupationType} | Preferred timeline: {profile.budgetPreference}
                    </p>
                    <p className="text-sm text-gray-600">
                      Savings target: {profile.savingsGoalRate}% {profile.monthlyIncome ? `| Monthly income: ${formatCurrency(profile.monthlyIncome)}` : ""}
                    </p>
                    {personalizedSuggestions.map((item) => (
                      <div key={item.category} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                        <span className="text-gray-700">{item.category}</span>
                        <span className="font-semibold text-[#2563EB]">{formatCurrency(item.amount)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Add your profile details to get personalized budget suggestions.</p>
                )}
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-[#1F2937] mb-6">Current Budgets</h2>
                {budgets.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500">No budgets set yet</p>
                    <p className="text-sm text-gray-400 mt-2">Add your first budget to get started</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {budgets.map((budget) => (
                      <div
                        key={budget._id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div>
                          <p className="font-medium text-gray-900">{budget.category}</p>
                          <p className="text-sm text-gray-500 capitalize">{budget.period}</p>
                          <p className="text-2xl font-bold text-[#2563EB] mt-1">
                            {formatCurrency(budget.amount)}
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemoveBudget(budget._id)}
                          className="text-red-600 hover:text-red-700 text-sm"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">Total Budget:</span>{" "}
                    {formatCurrency(budgets.reduce((sum, budget) => sum + Number(budget.amount || 0), 0))}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
