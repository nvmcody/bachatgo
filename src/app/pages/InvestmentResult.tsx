import { Sidebar } from "../components/Sidebar";
import { useLocation, useNavigate } from "react-router";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { ArrowLeft, CheckCircle } from "lucide-react";

export function InvestmentResult() {
  const location = useLocation();
  const navigate = useNavigate();
  const formData = location.state as {
    age: string;
    monthlyIncome: string;
    savingsPercentage: string;
    riskTolerance: string;
  };

  // If no data, redirect back
  if (!formData) {
    navigate("/investment-advisor");
    return null;
  }

  const monthlySavings = (parseInt(formData.monthlyIncome) * parseInt(formData.savingsPercentage)) / 100;

  // Determine investor profile
  const getInvestorProfile = () => {
    if (formData.riskTolerance === "conservative") return "Conservative Investor";
    if (formData.riskTolerance === "aggressive") return "Aggressive Investor";
    return "Balanced Investor";
  };

  // Generate allocation based on risk tolerance
  const getAllocation = () => {
    if (formData.riskTolerance === "conservative") {
      return [
        { name: "Fixed Deposits", value: 40, color: "#2563EB" },
        { name: "Bonds", value: 30, color: "#16A34A" },
        { name: "Index Funds", value: 20, color: "#F59E0B" },
        { name: "Gold", value: 10, color: "#EF4444" },
      ];
    } else if (formData.riskTolerance === "aggressive") {
      return [
        { name: "Equity Stocks", value: 50, color: "#2563EB" },
        { name: "Mutual Funds", value: 30, color: "#16A34A" },
        { name: "Crypto/High Risk", value: 15, color: "#F59E0B" },
        { name: "Gold", value: 5, color: "#EF4444" },
      ];
    } else {
      return [
        { name: "Mutual Funds", value: 35, color: "#2563EB" },
        { name: "Equity Stocks", value: 25, color: "#16A34A" },
        { name: "Bonds", value: 25, color: "#F59E0B" },
        { name: "Gold", value: 15, color: "#EF4444" },
      ];
    }
  };

  const allocationData = getAllocation();

  // Generate recommendations
  const getRecommendations = () => {
    if (formData.riskTolerance === "conservative") {
      return [
        { name: "PPF (Public Provident Fund)", return: "7-8% p.a.", risk: "Low" },
        { name: "Fixed Deposits", return: "6-7% p.a.", risk: "Low" },
        { name: "Government Bonds", return: "7-8% p.a.", risk: "Low" },
        { name: "Debt Mutual Funds", return: "7-9% p.a.", risk: "Low-Medium" },
      ];
    } else if (formData.riskTolerance === "aggressive") {
      return [
        { name: "Large Cap Stocks", return: "12-15% p.a.", risk: "High" },
        { name: "Small Cap Mutual Funds", return: "15-20% p.a.", risk: "Very High" },
        { name: "Sectoral Funds", return: "12-18% p.a.", risk: "High" },
        { name: "Cryptocurrency", return: "Varies", risk: "Very High" },
      ];
    } else {
      return [
        { name: "Balanced Mutual Funds", return: "10-12% p.a.", risk: "Medium" },
        { name: "Index Funds (Nifty 50)", return: "10-12% p.a.", risk: "Medium" },
        { name: "Corporate Bonds", return: "8-10% p.a.", risk: "Low-Medium" },
        { name: "Gold ETF", return: "8-10% p.a.", risk: "Medium" },
      ];
    }
  };

  const recommendations = getRecommendations();

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-6xl mx-auto">
          <button
            onClick={() => navigate("/investment-advisor")}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Form
          </button>

          <h1 className="text-3xl font-bold text-[#1F2937] mb-8">Your Investment Strategy</h1>

          {/* Profile Summary */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-semibold text-[#1F2937] mb-4">Investment Profile</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <p className="text-sm text-gray-500 mb-1">Investor Type</p>
                <p className="text-lg font-semibold text-[#2563EB]">{getInvestorProfile()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Age</p>
                <p className="text-lg font-semibold text-gray-900">{formData.age} years</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Monthly Income</p>
                <p className="text-lg font-semibold text-gray-900">₹{parseInt(formData.monthlyIncome).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Monthly Savings</p>
                <p className="text-lg font-semibold text-[#16A34A]">₹{monthlySavings.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Allocation Chart */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-[#1F2937] mb-4">Recommended Allocation</h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={allocationData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name} ${value}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {allocationData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value}%`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Allocation Breakdown */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-[#1F2937] mb-4">Investment Breakdown</h2>
              <div className="space-y-4">
                {allocationData.map((item, index) => {
                  const amount = (monthlySavings * item.value) / 100;
                  return (
                    <div key={index} className="border-b border-gray-100 pb-4 last:border-0">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{item.name}</span>
                        <span className="font-semibold text-gray-900">₹{amount.toFixed(0)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 mr-4">
                          <div
                            className="h-2 rounded-full"
                            style={{ width: `${item.value}%`, backgroundColor: item.color }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-500 min-w-[50px] text-right">
                          {item.value}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recommended Investments */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-[#1F2937] mb-6">Recommended Investments</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recommendations.map((rec, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-[#16A34A] flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-1">{rec.name}</h3>
                      <p className="text-sm text-gray-600 mb-2">Expected Return: {rec.return}</p>
                      <span className={`inline-block px-2 py-1 rounded text-xs ${
                        rec.risk === "Low" || rec.risk === "Low-Medium"
                          ? "bg-green-100 text-green-700"
                          : rec.risk === "Medium"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-red-100 text-red-700"
                      }`}>
                        Risk: {rec.risk}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
