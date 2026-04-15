import { useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { useNavigate } from "react-router";
import { TrendingUp } from "lucide-react";

export function InvestmentAdvisor() {
  const [age, setAge] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [savingsPercentage, setSavingsPercentage] = useState("");
  const [riskTolerance, setRiskTolerance] = useState("moderate");
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Pass form data via state to the result page
    navigate("/investment-result", {
      state: {
        age,
        monthlyIncome,
        savingsPercentage,
        riskTolerance,
      },
    });
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <TrendingUp className="w-8 h-8 text-[#2563EB]" />
            <h1 className="text-3xl font-bold text-[#1F2937]">Investment Advisor</h1>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <p className="text-gray-600 mb-6">
              Answer a few questions to get personalized investment recommendations based on your
              financial profile and risk tolerance.
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Age
                </label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                  placeholder="Enter your age"
                  required
                  min="18"
                  max="100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Monthly Income (₹)
                </label>
                <input
                  type="number"
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                  placeholder="Enter your monthly income"
                  required
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Savings Percentage (%)
                </label>
                <input
                  type="number"
                  value={savingsPercentage}
                  onChange={(e) => setSavingsPercentage(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                  placeholder="What % of income do you save?"
                  required
                  min="0"
                  max="100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Risk Tolerance
                </label>
                <select
                  value={riskTolerance}
                  onChange={(e) => setRiskTolerance(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-transparent outline-none"
                >
                  <option value="conservative">Conservative - Low Risk, Stable Returns</option>
                  <option value="moderate">Moderate - Balanced Risk & Returns</option>
                  <option value="aggressive">Aggressive - High Risk, High Returns</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full bg-[#2563EB] text-white py-3 rounded-lg hover:bg-[#1d4ed8] transition-colors flex items-center justify-center gap-2"
              >
                <TrendingUp className="w-5 h-5" />
                Generate Investment Strategy
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
