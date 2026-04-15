const DATE_PATTERNS = [
  /\b(\d{2}[/-]\d{2}[/-]\d{4})\b/,
  /\b(\d{2}[/-]\d{2}[/-]\d{2})\b/,
  /\b(\d{4}[/-]\d{2}[/-]\d{2})\b/,
  /\b(\d{2}\s+[A-Za-z]{3}\s+\d{4})\b/i,
  /\b(\d{2}\s+[A-Za-z]{3}\s+\d{2})\b/i,
];

const HEADER_PATTERNS = [
  /^description$/i,
  /^narration$/i,
  /^statement$/i,
  /^transaction$/i,
  /^amount$/i,
  /^balance$/i,
  /^date\s+particular/i,
  /^date\s+description/i,
  /^date\s+narration/i,
  /^date\s+transaction/i,
  /^particular/i,
  /^withdrawal\s+deposit/i,
  /^debit\s+credit/i,
];

const NOISE_PATTERNS = [
  /page \d+/i,
  /generated on/i,
  /customer id/i,
  /account number/i,
  /branch/i,
  /ifsc/i,
];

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

const CATEGORY_RULES = [
  { category: "Food", keywords: ["swiggy", "zomato", "restaurant", "cafe", "food", "grocery", "blinkit", "zepto", "bigbasket"] },
  { category: "Transport", keywords: ["uber", "ola", "metro", "fuel", "petrol", "diesel", "irctc", "rapido", "transport"] },
  { category: "Shopping", keywords: ["amazon", "flipkart", "myntra", "ajio", "shopping", "store"] },
  { category: "Utilities", keywords: ["electricity", "water", "gas", "internet", "broadband", "recharge", "bill", "utility"] },
  { category: "Entertainment", keywords: ["netflix", "spotify", "prime video", "movie", "bookmyshow", "entertainment"] },
  { category: "Health", keywords: ["hospital", "clinic", "pharmacy", "apollo", "medplus", "health"] },
  { category: "Education", keywords: ["course", "udemy", "coursera", "college", "school", "education"] },
  { category: "Income", keywords: ["salary", "credited", "refund", "cashback", "interest", "dividend", "income"] },
  { category: "Savings", keywords: ["fd", "rd", "investment", "mutual fund", "sip", "saving"] },
];

function normalizeWhitespace(value = "") {
  return String(value).replace(/\s+/g, " ").trim();
}

function hasDate(line = "") {
  return DATE_PATTERNS.some((pattern) => pattern.test(line));
}

function parseDateFromText(input = "") {
  for (const pattern of DATE_PATTERNS) {
    const match = input.match(pattern);
    if (!match) {
      continue;
    }

    const value = match[1].trim();
    const slashMatch = value.match(/^(\d{2})[/-](\d{2})[/-](\d{2}|\d{4})$/);
    if (slashMatch) {
      const [, day, month, yearToken] = slashMatch;
      const year = yearToken.length === 2 ? `20${yearToken}` : yearToken;
      const parsed = new Date(Number(year), Number(month) - 1, Number(day));
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }

    const isoMatch = value.match(/^(\d{4})[/-](\d{2})[/-](\d{2})$/);
    if (isoMatch) {
      const [, year, month, day] = isoMatch;
      const parsed = new Date(Number(year), Number(month) - 1, Number(day));
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }

    const parsed = new Date(value.replace(/-/g, " "));
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return null;
}

function parseAmount(rawAmount = "") {
  const normalized = rawAmount.replace(/[^\d.-]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isSummaryLine(line = "") {
  return SUMMARY_PATTERNS.some((pattern) => pattern.test(line));
}

function isLikelyDateOrReference(line, start, end, normalized) {
  const before = line[start - 1] || "";
  const after = line[end] || "";
  const beforeWindow = line.slice(Math.max(0, start - 3), start);
  const afterWindow = line.slice(end, Math.min(line.length, end + 3));
  const digitsOnly = normalized.replace(/[^\d]/g, "");
  const value = parseAmount(normalized);

  if ((before === "/" || before === "-") || (after === "/" || after === "-")) {
    return true;
  }

  if ((/[/-]/.test(beforeWindow) || /[/-]/.test(afterWindow)) && value >= 1 && value <= 2100) {
    return true;
  }

  if (digitsOnly.length >= 9 && !normalized.includes(".") && !normalized.includes(",")) {
    return true;
  }

  return false;
}

function extractAmountCandidates(line = "") {
  return [...line.matchAll(/(?:â‚¹|Ã¢â€šÂ¹|₹|rs\.?|inr)?-?[\d,]+(?:\.\d{1,2})?/gi)]
    .map((match) => {
      const rawToken = match[0] || "";
      const normalized = rawToken.replace(/(?:â‚¹|Ã¢â€šÂ¹|₹|rs\.?|inr)\s*/gi, "").replace(/\s+/g, "");
      const start = match.index || 0;
      const end = start + rawToken.length;
      const before = line[start - 1] || "";
      const after = line[end] || "";

      if (/[A-Za-z0-9]/.test(before) || /[A-Za-z0-9]/.test(after)) {
        return null;
      }

      if (isLikelyDateOrReference(line, start, end, normalized)) {
        return null;
      }

      const amount = parseAmount(normalized);
      if (!amount) {
        return null;
      }

      return { amount, rawToken: normalized };
    })
    .filter(Boolean);
}

function cleanupDescription(line = "") {
  return normalizeWhitespace(
    line
      .replace(/\b\d{2}[/-]\d{2}[/-]\d{2,4}\b/g, "")
      .replace(/\b\d{4}[/-]\d{2}[/-]\d{2}\b/g, "")
      .replace(/\b\d{2}\s+[A-Za-z]{3}\s+\d{2,4}\b/g, "")
      .replace(/(?:â‚¹|Ã¢â€šÂ¹|₹|rs\.?|inr)?\s*[\d,]+(?:\.\d{1,2})?/gi, "")
      .replace(/\b(dr|cr|debit|credit|debited|credited|balance|avl|upi|txn|ref|utr)\b/gi, "")
      .replace(/[|:]+/g, " ")
  );
}

function inferType(text = "") {
  const lower = text.toLowerCase();
  if (/\b(credited|received|deposit|salary|refund|cashback|cr)\b/.test(lower)) {
    return "income";
  }

  return "expense";
}

function inferCategory(description = "", type = "expense") {
  const text = description.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((keyword) => text.includes(keyword))) {
      return type === "income" ? "Income" : rule.category;
    }
  }

  return type === "income" ? "Income" : "Other";
}

function chooseAmount(line = "", candidates = []) {
  const lower = line.toLowerCase();
  const amounts = candidates.map((candidate) => candidate.amount).filter(Boolean);

  if (!amounts.length) {
    return 0;
  }

  if (amounts.length === 1) {
    return amounts[0];
  }

  if (/\b(balance|bal|avl|available|closing|opening)\b/.test(lower)) {
    return amounts[0];
  }

  if (/\b(credited|credit|cr|salary|refund|deposit)\b/.test(lower)) {
    return amounts[0];
  }

  if (/\b(debited|debit|dr|withdrawn|spent|purchase|upi|pos|imps|neft|rtgs)\b/.test(lower)) {
    return amounts[0];
  }

  return amounts[0];
}

function parseStatementLinesStrict(lines = []) {
  const transactions = [];
  let lastSeenDate = null;

  for (const rawLine of lines) {
    const line = normalizeWhitespace(rawLine);

    if (
      !line ||
      HEADER_PATTERNS.some((pattern) => pattern.test(line)) ||
      NOISE_PATTERNS.some((pattern) => pattern.test(line)) ||
      isSummaryLine(line)
    ) {
      continue;
    }

    if (hasDate(line)) {
      lastSeenDate = parseDateFromText(line) || lastSeenDate;
    }

    const amountCandidates = extractAmountCandidates(line);
    const amount = chooseAmount(line, amountCandidates);
    const description = cleanupDescription(line);

    if (!amount || !description || (description.match(/[A-Za-z]/g) || []).length < 3) {
      continue;
    }

    if (!hasDate(line) && !lastSeenDate) {
      continue;
    }

    const type = inferType(line);
    transactions.push({
      amount: type === "income" ? Math.abs(amount) : -Math.abs(amount),
      category: inferCategory(description, type),
      type,
      merchant: description,
      description,
      date: hasDate(line) ? parseDateFromText(line) || new Date() : lastSeenDate || new Date(),
      source: "statement",
      rawText: line,
    });
  }

  return transactions;
}

function parseStatementTextStrict(rawText = "") {
  const lines = String(rawText)
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => normalizeWhitespace(line))
    .filter(Boolean);

  return parseStatementLinesStrict(lines);
}

module.exports = {
  parseStatementLinesStrict,
  parseStatementTextStrict,
};
