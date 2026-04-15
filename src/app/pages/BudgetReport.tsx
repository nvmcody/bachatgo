import { useEffect, useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { CheckCircle, AlertCircle } from "lucide-react";
import { apiFetch } from "../lib/api";
import { formatCurrency } from "../lib/format";

type BudgetReportItem = {
  id: string;
  category: string;
  budget: number;
  spent: number;
  remaining: number;
  period: string;
  status: string;
};

type BudgetReportResponse = {
  items: BudgetReportItem[];
  totalBudget: number;
  totalSpent: number;
  budgetUsedPercentage: number;
};

export function BudgetReport() {
  const [report, setReport] = useState<BudgetReportResponse>({
    items: [],
    totalBudget: 0,
    totalSpent: 0,
    budgetUsedPercentage: 0,
  });

  useEffect(() => {
    apiFetch<BudgetReportResponse>("/budgets/report")
      .then(setReport)
      .catch((error) => console.error(error));
  }, []);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-[#1F2937] mb-8">Budget Report</h1>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <p className="text-sm text-gray-500 mb-1">Total Budget</p>
              <p className="text-3xl font-bold text-[#1F2937]">{formatCurrency(report.totalBudget)}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <p className="text-sm text-gray-500 mb-1">Total Spent</p>
              <p className="text-3xl font-bold text-[#2563EB]">{formatCurrency(report.totalSpent)}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <p className="text-sm text-gray-500 mb-1">Budget Used</p>
              <p className="text-3xl font-bold text-[#F59E0B]">{report.budgetUsedPercentage}%</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-[#1F2937] mb-6">Category Breakdown</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Category</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Timeline</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Budget Limit</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount Spent</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Remaining</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {report.items.map((item) => {
                    const percentage = item.budget > 0 ? ((item.spent / item.budget) * 100).toFixed(0) : "0";

                    return (
                      <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-4 px-4">
                          <span className="font-medium text-gray-900">{item.category}</span>
                        </td>
                        <td className="py-4 px-4 text-gray-600 capitalize">{item.period}</td>
                        <td className="py-4 px-4 text-right text-gray-700">{formatCurrency(item.budget)}</td>
                        <td className="py-4 px-4 text-right text-gray-900 font-medium">{formatCurrency(item.spent)}</td>
                        <td className={`py-4 px-4 text-right font-medium ${item.remaining >= 0 ? "text-[#16A34A]" : "text-red-600"}`}>
                          {formatCurrency(Math.abs(item.remaining))}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-center">
                            {item.status === "within" ? (
                              <span className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                                <CheckCircle className="w-4 h-4" />
                                Within Budget ({percentage}%)
                              </span>
                            ) : (
                              <span className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">
                                <AlertCircle className="w-4 h-4" />
                                Over Budget ({percentage}%)
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
