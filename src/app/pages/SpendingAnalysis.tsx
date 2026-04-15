import { useEffect, useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { apiFetch, getStoredUser } from "../lib/api";
import { formatCurrency } from "../lib/format";

const chartColors = ["#2563EB", "#F59E0B", "#16A34A", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6"];

type SummaryResponse = {
  spendingByCategory: Array<{
    category: string;
    amount: number;
  }>;
};

export function SpendingAnalysis() {
  const [categoryBreakdown, setCategoryBreakdown] = useState<Array<{ category: string; amount: number }>>([]);
  const user = getStoredUser();

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    apiFetch<SummaryResponse>(`/transactions/summary/${user.id}`)
      .then((data) => setCategoryBreakdown(data.spendingByCategory || []))
      .catch((error) => console.error(error));
  }, [user?.id]);

  const spendingData = categoryBreakdown.map((item, index) => ({
    name: item.category,
    value: item.amount,
    color: chartColors[index % chartColors.length],
  }));
  const totalSpending = spendingData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-[#1F2937] mb-8">Spending Analysis</h1>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-semibold text-[#1F2937] mb-4">Monthly Spending Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Spending</p>
                <p className="text-3xl font-bold text-[#1F2937]">{formatCurrency(totalSpending)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Average Daily</p>
                <p className="text-3xl font-bold text-[#2563EB]">{formatCurrency(totalSpending / 30 || 0)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Categories</p>
                <p className="text-3xl font-bold text-[#16A34A]">{spendingData.length}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-[#1F2937] mb-4">Spending by Category</h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={spendingData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {spendingData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-[#1F2937] mb-4">Category Breakdown</h2>
              <div className="space-y-4">
                {categoryBreakdown.map((item, index) => {
                  const percentage = totalSpending > 0 ? (item.amount / totalSpending) * 100 : 0;

                  return (
                    <div key={index} className="border-b border-gray-100 pb-4 last:border-0">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{item.category}</span>
                        <span className="font-semibold text-gray-900">{formatCurrency(item.amount)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 mr-4">
                          <div
                            className="bg-[#2563EB] h-2 rounded-full"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-500 min-w-[60px] text-right">
                          {percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
