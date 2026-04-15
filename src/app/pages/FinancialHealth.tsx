import { useEffect, useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { Heart, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";
import { apiFetch, getStoredUser } from "../lib/api";

type Insight = {
  title: string;
  status: string;
  message: string;
};

type Advice = {
  title: string;
  description: string;
  priority: string;
};

type HealthSummary = {
  score: number;
  insights: Insight[];
  advice: Advice[];
};

export function FinancialHealth() {
  const [healthSummary, setHealthSummary] = useState<HealthSummary | null>(null);
  const user = getStoredUser();

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    apiFetch<HealthSummary>(`/transactions/summary/${user.id}`)
      .then(setHealthSummary)
      .catch((error) => console.error(error));
  }, [user?.id]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-[#16A34A]";
    if (score >= 60) return "text-[#F59E0B]";
    return "text-red-600";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return "Excellent";
    if (score >= 60) return "Good";
    if (score >= 40) return "Fair";
    return "Needs Improvement";
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <Heart className="w-8 h-8 text-red-500" />
            <h1 className="text-3xl font-bold text-[#1F2937]">Financial Health Score</h1>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-8">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-48 h-48 rounded-full bg-gradient-to-br from-blue-50 to-green-50 mb-6 relative">
                <div className="absolute inset-4 rounded-full bg-white flex items-center justify-center flex-col">
                  <span className={`text-6xl font-bold ${getScoreColor(healthSummary?.score || 0)}`}>
                    {healthSummary?.score || 0}
                  </span>
                  <span className="text-lg text-gray-500">/ 100</span>
                </div>
              </div>
              <h2 className="text-2xl font-semibold text-[#1F2937] mb-2">
                {getScoreLabel(healthSummary?.score || 0)}
              </h2>
              <p className="text-gray-600">
                This score is calculated automatically from the transactions you import and track.
              </p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-xl font-semibold text-[#1F2937] mb-4">Financial Insights</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(healthSummary?.insights || []).map((insight, index) => {
                const Icon =
                  insight.status === "excellent"
                    ? TrendingUp
                    : insight.status === "warning"
                    ? AlertTriangle
                    : CheckCircle;
                const colorClass =
                  insight.status === "excellent" || insight.status === "good"
                    ? "text-[#16A34A]"
                    : insight.status === "warning"
                    ? "text-[#F59E0B]"
                    : "text-red-600";
                const bgClass =
                  insight.status === "excellent" || insight.status === "good"
                    ? "bg-green-50"
                    : insight.status === "warning"
                    ? "bg-orange-50"
                    : "bg-red-50";

                return (
                  <div key={index} className={`${bgClass} rounded-lg p-6 border border-gray-200`}>
                    <div className="flex items-start gap-3">
                      <Icon className={`w-6 h-6 ${colorClass} flex-shrink-0 mt-1`} />
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-1">{insight.title}</h3>
                        <p className="text-sm text-gray-600">{insight.message}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-[#1F2937] mb-6">Personalized Advice</h2>
            <div className="space-y-4">
              {(healthSummary?.advice || []).map((tip, index) => (
                <div
                  key={index}
                  className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{tip.title}</h3>
                      <span
                        className={`px-2 py-0.5 rounded text-xs ${
                          tip.priority === "high"
                            ? "bg-red-100 text-red-700"
                            : tip.priority === "medium"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {tip.priority.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{tip.description}</p>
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
