function normalizeWhitespace(value = "") {
  return String(value).replace(/\s+/g, " ").trim();
}

const SUMMARY_PATTERNS = [
  /\bopening balance\b/i,
  /\bclosing balance\b/i,
  /\bavailable balance\b/i,
  /\bledger balance\b/i,
  /\bavl(?:\.|\s)?bal\b/i,
  /\bstatement summary\b/i,
  /\bsummary\b/i,
  /\btotal debits?\b/i,
  /\btotal credits?\b/i,
  /\btotal withdrawals?\b/i,
  /\btotal deposits?\b/i,
  /\bcarried forward\b/i,
  /\bbrought forward\b/i,
];

const RECEIPT_TOTAL_PATTERNS = [
  /\bgrand total\b/i,
  /\bnet amount\b/i,
  /\bamount paid\b/i,
  /\bamount payable\b/i,
  /\bbill amount\b/i,
  /\btotal due\b/i,
];

function isSummaryText(text = "") {
  return SUMMARY_PATTERNS.some((pattern) => pattern.test(text));
}

function isReceiptTotalText(text = "") {
  return RECEIPT_TOTAL_PATTERNS.some((pattern) => pattern.test(text));
}

function median(values = []) {
  if (!values.length) {
    return 0;
  }

  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] || sorted[0];
}

function sanitizeExtractedTransactions(transactions = []) {
  const amounts = transactions
    .map((item) => Math.abs(Number(item?.amount || 0)))
    .filter((value) => Number.isFinite(value) && value > 0);
  const baseline = median(amounts);
  const seen = new Set();

  return transactions.filter((transaction) => {
    if (!transaction) {
      return false;
    }

    const amount = Math.abs(Number(transaction.amount || 0));
    const description = normalizeWhitespace(transaction.description || transaction.merchant || "");
    const rawText = normalizeWhitespace(transaction.rawText || description);
    const text = `${description} ${rawText}`;
    const type = transaction.type === "income" ? "income" : "expense";

    if (!amount || !description) {
      return false;
    }

    if (isSummaryText(text) && !isReceiptTotalText(text)) {
      return false;
    }

    if (amount >= 100000 && /\b(balance|bal|available|closing|opening|summary)\b/i.test(text)) {
      return false;
    }

    if (baseline > 0 && amount >= Math.max(100000, baseline * 20) && /\b(total|balance|summary)\b/i.test(text)) {
      return false;
    }

    const key = [
      new Date(transaction.date || Date.now()).toISOString().slice(0, 10),
      description.toLowerCase(),
      amount.toFixed(2),
      type,
    ].join("|");

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    transaction.description = description;
    transaction.merchant = normalizeWhitespace(transaction.merchant || description);
    transaction.rawText = rawText;
    transaction.type = type;
    transaction.amount = type === "income" ? amount : -amount;
    return true;
  });
}

function isSuspiciousTransactionSet(transactions = []) {
  if (!transactions.length) {
    return false;
  }

  const amounts = transactions
    .map((item) => Math.abs(Number(item.amount || 0)))
    .filter((value) => Number.isFinite(value) && value > 0);
  const baseline = median(amounts);

  return transactions.some((transaction) => {
    const amount = Math.abs(Number(transaction.amount || 0));
    const text = `${transaction.description || ""} ${transaction.rawText || ""}`;

    if (amount >= 100000 && isSummaryText(text)) {
      return true;
    }

    if (baseline > 0 && amount >= Math.max(100000, baseline * 20) && /\b(total|balance|summary)\b/i.test(text)) {
      return true;
    }

    return false;
  });
}

function shouldPreferAiTransactions(aiTransactions = [], heuristicTransactions = []) {
  if (!aiTransactions.length) {
    return false;
  }

  if (!heuristicTransactions.length) {
    return !isSuspiciousTransactionSet(aiTransactions);
  }

  const aiTotal = aiTransactions.reduce((sum, item) => sum + Math.abs(Number(item.amount || 0)), 0);
  const heuristicTotal = heuristicTransactions.reduce((sum, item) => sum + Math.abs(Number(item.amount || 0)), 0);

  if (isSuspiciousTransactionSet(aiTransactions) && !isSuspiciousTransactionSet(heuristicTransactions)) {
    return false;
  }

  if (heuristicTotal > 0 && aiTotal > heuristicTotal * 3) {
    return false;
  }

  return true;
}

function collapseReceiptTransactions(transactions = []) {
  if (transactions.length <= 1) {
    return transactions;
  }

  const receiptLike = transactions.some((transaction) =>
    /\b(gst|cgst|sgst|subtotal|sub total|qty|table|invoice|bill|grand total|amount paid|amount payable)\b/i.test(
      `${transaction.description || ""} ${transaction.rawText || ""}`
    )
  );

  if (!receiptLike) {
    return transactions;
  }

  const totalCandidates = transactions.filter((transaction) =>
    isReceiptTotalText(`${transaction.description || ""} ${transaction.rawText || ""}`)
  );
  const pool = totalCandidates.length ? totalCandidates : transactions;
  const finalTransaction = [...pool].sort((a, b) => Math.abs(Number(b.amount || 0)) - Math.abs(Number(a.amount || 0)))[0];

  return finalTransaction ? [finalTransaction] : transactions;
}

module.exports = {
  collapseReceiptTransactions,
  sanitizeExtractedTransactions,
  shouldPreferAiTransactions,
};
