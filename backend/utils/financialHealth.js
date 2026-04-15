function toCurrencyTotals(transactions = [], userProfile = {}) {
  return transactions.reduce(
    (acc, transaction) => {
      const amount = Number(transaction.amount || 0);

      if (amount >= 0 || transaction.type === "income") {
        acc.income += Math.abs(amount);
      } else {
        acc.expenses += Math.abs(amount);
      }

      return acc;
    },
    {
      income:
        Number(userProfile.monthlyIncome || 0) > 0
          ? Number(userProfile.monthlyIncome || 0)
          : Number(userProfile.annualIncome || 0) > 0
          ? Number(userProfile.annualIncome || 0) / 12
          : 0,
      expenses: 0,
    }
  );
}

function computeCategorySpending(transactions = []) {
  const totals = {};

  transactions.forEach((transaction) => {
    const amount = Number(transaction.amount || 0);
    if (amount >= 0) {
      return;
    }

    const category = transaction.category || "Other";
    totals[category] = (totals[category] || 0) + Math.abs(amount);
  });

  return Object.entries(totals)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

function computeFinancialHealth(transactions = [], userProfile = {}) {
  const totals = toCurrencyTotals(transactions, userProfile);
  const categorySpending = computeCategorySpending(transactions);
  const transactionCount = transactions.length;
  const savings = Math.max(totals.income - totals.expenses, 0);
  const savingsRate = totals.income > 0 ? (savings / totals.income) * 100 : 0;
  const expenseRatio = totals.income > 0 ? (totals.expenses / totals.income) * 100 : 100;
  const essentials = categorySpending
    .filter((item) => ["Food", "Transport", "Utilities", "Health", "Education"].includes(item.category))
    .reduce((sum, item) => sum + item.amount, 0);
  const essentialsRatio = totals.expenses > 0 ? (essentials / totals.expenses) * 100 : 0;

  let score = 0;
  score += Math.max(0, 25 - Math.max(0, expenseRatio - 80) * 0.5);
  score += Math.min(25, savingsRate * 1.25);
  score += essentialsRatio <= 70 ? 20 : Math.max(5, 20 - (essentialsRatio - 70) * 0.5);
  score += transactionCount >= 10 ? 15 : Math.min(15, transactionCount * 1.5);
  score += categorySpending.length >= 4 ? 15 : Math.min(15, categorySpending.length * 3.5);

  const roundedScore = Math.max(0, Math.min(100, Math.round(score)));
  const topCategory = categorySpending[0];
  const insights = [
    {
      title: "Savings Rate",
      status: savingsRate >= 20 ? "excellent" : savingsRate >= 10 ? "good" : "warning",
      message:
        totals.income > 0
          ? `You are saving ${savingsRate.toFixed(1)}% of your income this period.`
          : "Add income transactions to unlock a more complete savings analysis.",
    },
    {
      title: "Expense Load",
      status: expenseRatio <= 80 ? "good" : "warning",
      message:
        totals.income > 0
          ? `Your expenses are ${expenseRatio.toFixed(1)}% of income.`
          : "No income data yet, so spending pressure is estimated from expenses alone.",
    },
    {
      title: "Top Spending Category",
      status: topCategory ? "warning" : "good",
      message: topCategory
        ? `${topCategory.category} is your highest spend at Rs. ${topCategory.amount.toFixed(0)}.`
        : "No expense categories detected yet.",
    },
    {
      title: "Coverage",
      status: transactionCount >= 10 ? "good" : "warning",
      message: `This score is based on ${transactionCount} tracked transactions.`,
    },
    {
      title: "Profile Context",
      status: userProfile.occupationType && userProfile.occupationType !== "unspecified" ? "good" : "warning",
      message:
        userProfile.occupationType && userProfile.occupationType !== "unspecified"
          ? `Personalization is tuned for your profile as ${userProfile.occupationType}.`
          : "Add your occupation and income details to personalize guidance further.",
    },
  ];

  const advice = [
    {
      title: savingsRate < 20 ? "Increase monthly savings" : "Keep your savings momentum",
      priority: savingsRate < 10 ? "high" : "medium",
      description:
        savingsRate < 20
          ? "Aim for a savings rate of at least 20% by trimming one recurring spending category."
          : "Your current savings rate is healthy. Keep recurring expenses under control to hold it there.",
    },
    {
      title: topCategory ? `Review ${topCategory.category} spending` : "Track more expense categories",
      priority: topCategory ? "medium" : "low",
      description: topCategory
        ? `This category currently leads your spending. Check if there are repeated charges you can reduce.`
        : "More categorized expense data will improve both insights and recommendations.",
    },
    {
      title:
        userProfile.occupationType === "student"
          ? "Keep fixed essentials lean"
          : userProfile.occupationType === "salaried"
          ? "Create payroll-day automations"
          : "Set a steady income baseline",
      priority: "medium",
      description:
        userProfile.occupationType === "student"
          ? "Student budgets work best when food, transport, and study costs are capped early in the month."
          : userProfile.occupationType === "salaried"
          ? "Auto-moving part of each salary into savings will improve both consistency and financial health."
          : "If income changes month to month, track average inflow so budgets stay realistic.",
    },
  ];

  return {
    score: roundedScore,
    totals: {
      income: Number(totals.income.toFixed(2)),
      expenses: Number(totals.expenses.toFixed(2)),
      savings: Number(savings.toFixed(2)),
    },
    savingsRate: Number(savingsRate.toFixed(1)),
    expenseRatio: Number(expenseRatio.toFixed(1)),
    categorySpending,
    insights,
    advice,
  };
}

module.exports = {
  computeFinancialHealth,
  computeCategorySpending,
};
