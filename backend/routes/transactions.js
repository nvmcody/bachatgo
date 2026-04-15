const express = require("express");
const router = express.Router();
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const auth = require("../middleware/auth");
const {
  parseCsvRows,
  parseSmsText,
} = require("../utils/transactionParsers");
const {
  parseStatementLinesStrict,
  parseStatementTextStrict,
} = require("../utils/statementLineExtractor");
const { computeFinancialHealth, computeCategorySpending } = require("../utils/financialHealth");
const { extractTransactionsWithAI } = require("../utils/mlStatementExtractor");
const {
  collapseReceiptTransactions,
  sanitizeExtractedTransactions,
  shouldPreferAiTransactions,
} = require("../utils/statementSanitizer");

// Add transaction
router.post("/add", auth, async (req, res) => {
  const transaction = new Transaction({
    ...req.body,
    userId: req.user.id,
  });

  await transaction.save();

  res.json({ message: "Transaction added" });
});

router.post("/bulk", auth, async (req, res) => {
  const items = Array.isArray(req.body.transactions) ? req.body.transactions : [];

  if (!items.length) {
    return res.status(400).json({ message: "No transactions provided" });
  }

  const preparedTransactions = items.map((item) => ({
    ...item,
    userId: req.user.id,
  }));

  const saved = await Transaction.insertMany(preparedTransactions);
  res.json({ message: "Transactions imported", count: saved.length });
});

router.post("/parse-sms", auth, async (req, res) => {
  const parsed = parseSmsText(req.body.smsText || "");

  if (!parsed) {
    return res.status(400).json({ message: "Could not parse transaction details from this SMS" });
  }

  res.json(parsed);
});

router.post("/parse-statement", auth, async (req, res) => {
  const { text, rows, lines, images } = req.body;
  let transactions = [];
  const hasImages = Array.isArray(images) && images.length > 0;

  if (Array.isArray(rows) && rows.length) {
    transactions = sanitizeExtractedTransactions(parseCsvRows(rows));
  } else {
    const heuristicTransactions = Array.isArray(lines) && lines.length
      ? parseStatementLinesStrict(lines)
      : parseStatementTextStrict(text || "");

    const sanitizedHeuristicTransactions = sanitizeExtractedTransactions(heuristicTransactions);
    transactions = sanitizedHeuristicTransactions;

    if (process.env.OPENAI_API_KEY && (hasImages || text || (Array.isArray(lines) && lines.length))) {
      try {
        const aiTransactions = sanitizeExtractedTransactions(await extractTransactionsWithAI({
          text,
          lines,
          images,
          heuristicTransactions: sanitizedHeuristicTransactions,
        }));

        const finalAiTransactions = hasImages ? collapseReceiptTransactions(aiTransactions) : aiTransactions;

        if (shouldPreferAiTransactions(finalAiTransactions, sanitizedHeuristicTransactions)) {
          transactions = finalAiTransactions;
        }
      } catch (error) {
        console.error("AI statement extraction failed:", error.message);
      }
    }

    if (Array.isArray(lines) && lines.length) {
      transactions = transactions.length ? transactions : sanitizeExtractedTransactions(parseStatementLinesStrict(lines));
    }

    if (!transactions.length && text) {
      transactions = sanitizeExtractedTransactions(parseStatementTextStrict(text || ""));
    }

    if (hasImages) {
      transactions = collapseReceiptTransactions(transactions);
    }
  }

  if (!transactions.length) {
    return res.status(400).json({ message: "No transactions could be extracted from the statement" });
  }

  res.json({ transactions });
});

router.get("/summary/:userId", auth, async (req, res) => {
  if (req.user.id !== req.params.userId) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const transactions = await Transaction.find({ userId: req.params.userId }).sort({ date: -1 });
  const user = await User.findById(req.params.userId).select("-password");
  const health = computeFinancialHealth(transactions, user || {});

  res.json({
    ...health,
    profile: user,
    recentTransactions: transactions.slice(0, 10),
    transactionCount: transactions.length,
    spendingByCategory: computeCategorySpending(transactions),
  });
});

// Get all
router.get("/:userId", auth, async (req, res) => {
  if (req.user.id !== req.params.userId) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const data = await Transaction.find({ userId: req.params.userId }).sort({ date: -1 });
  res.json(data);
});

module.exports = router;
