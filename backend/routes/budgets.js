const express = require("express");
const router = express.Router();
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const auth = require("../middleware/auth");

function resolveBudgetWindow(budget) {
  const startDate = budget.startDate ? new Date(budget.startDate) : new Date();
  const endDate = budget.endDate ? new Date(budget.endDate) : new Date(startDate);

  if (!budget.endDate) {
    if (budget.period === "weekly") {
      endDate.setDate(endDate.getDate() + 7);
    } else if (budget.period === "monthly") {
      endDate.setMonth(endDate.getMonth() + 1);
    } else if (budget.period === "quarterly") {
      endDate.setMonth(endDate.getMonth() + 3);
    } else if (budget.period === "yearly") {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }
  }

  return {
    startDate,
    endDate,
  };
}

router.get("/", auth, async (req, res) => {
  const budgets = await Budget.find({ userId: req.user.id }).sort({ category: 1, period: 1 });
  res.json(budgets);
});

router.post("/", auth, async (req, res) => {
  const { category, amount, period, startDate, endDate } = req.body;

  const existing = await Budget.findOne({
    userId: req.user.id,
    category,
    period,
  });

  if (existing) {
    existing.amount = amount;
    existing.startDate = startDate || existing.startDate;
    existing.endDate = endDate || null;
    await existing.save();
    return res.json(existing);
  }

  const budget = await Budget.create({
    userId: req.user.id,
    category,
    amount,
    period,
    startDate,
    endDate: endDate || null,
  });

  res.json(budget);
});

router.delete("/:budgetId", auth, async (req, res) => {
  await Budget.deleteOne({
    _id: req.params.budgetId,
    userId: req.user.id,
  });

  res.json({ message: "Budget removed" });
});

router.get("/report", auth, async (req, res) => {
  const budgets = await Budget.find({ userId: req.user.id });
  const allTransactions = await Transaction.find({ userId: req.user.id });

  const report = budgets.map((budget) => {
    const { startDate, endDate } = resolveBudgetWindow(budget);
    const spent = allTransactions
      .filter((transaction) => {
        const transactionDate = new Date(transaction.date);
        return (
          transaction.category === budget.category &&
          Number(transaction.amount) < 0 &&
          transactionDate >= startDate &&
          transactionDate <= endDate
        );
      })
      .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount || 0)), 0);

    return {
      id: budget._id,
      category: budget.category,
      budget: Number(budget.amount),
      period: budget.period,
      startDate,
      endDate,
      spent: Number(spent.toFixed(2)),
      remaining: Number((Number(budget.amount) - spent).toFixed(2)),
      status: spent <= Number(budget.amount) ? "within" : "over",
    };
  });

  const totalBudget = report.reduce((sum, item) => sum + item.budget, 0);
  const totalSpent = report.reduce((sum, item) => sum + item.spent, 0);

  res.json({
    items: report,
    totalBudget,
    totalSpent,
    budgetUsedPercentage: totalBudget > 0 ? Number(((totalSpent / totalBudget) * 100).toFixed(1)) : 0,
  });
});

module.exports = router;
