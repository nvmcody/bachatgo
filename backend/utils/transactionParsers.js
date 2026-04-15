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

const DATE_PATTERNS = [
  /\b(\d{2}[/-]\d{2}[/-]\d{4})\b/,
  /\b(\d{2}[/-]\d{2}[/-]\d{2})\b/,
  /\b(\d{4}[/-]\d{2}[/-]\d{2})\b/,
  /\b(\d{2}\s+[A-Za-z]{3}\s+\d{4})\b/,
  /\b(\d{2}\s+[A-Za-z]{3}\s+\d{2})\b/,
];

const HEADER_PATTERNS = [
  /description/i,
  /narration/i,
  /withdrawal/i,
  /deposit/i,
  /closing balance/i,
  /opening balance/i,
  /available balance/i,
  /statement/i,
  /date\s+particular/i,
  /particular/i,
  /transaction/i,
  /debit/i,
  /credit/i,
  /amount/i,
  /balance/i,
  /total/i,
  /spent by category/i,
  /spending by category/i,
];

const NOISE_PATTERNS = [
  /page \d+/i,
  /generated on/i,
  /customer id/i,
  /account number/i,
  /branch/i,
  /ifsc/i,
  /opening balance/i,
  /closing balance/i,
];

const SUMMARY_PATTERNS = [
  /\bopening balance\b/i,
  /\bclosing balance\b/i,
  /\bavailable balance\b/i,
  /\bledger balance\b/i,
  /\bavl(?:\.|\s)?bal\b/i,
  /\btotal debits?\b/i,
  /\btotal credits?\b/i,
  /\btotal withdrawals?\b/i,
  /\btotal deposits?\b/i,
  /\bstatement summary\b/i,
  /\bsummary\b/i,
  /\bcarried forward\b/i,
  /\bbrought forward\b/i,
];

const RECEIPT_PATTERNS = [
  /\bgrand total\b/i,
  /\bnet amount\b/i,
  /\bamount paid\b/i,
  /\bamount payable\b/i,
  /\bbill amount\b/i,
];

function normalizeWhitespace(value = "") {
  return value.replace(/\s+/g, " ").trim();
}

function parseDateFromText(input) {
  if (!input) {
    return new Date();
  }

  for (const pattern of DATE_PATTERNS) {
    const match = input.match(pattern);
    if (match) {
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
  }

  return new Date();
}

function parseAmount(rawAmount) {
  if (!rawAmount) {
    return 0;
  }

  const normalized = rawAmount.replace(/[^\d.-]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function looksLikeDateFragment(line, start, end, normalized) {
  const before = line[start - 1] || "";
  const after = line[end] || "";
  const beforeWindow = line.slice(Math.max(0, start - 3), start);
  const afterWindow = line.slice(end, Math.min(line.length, end + 3));
  const numeric = parseAmount(normalized);

  if ((before === "/" || before === "-") || (after === "/" || after === "-")) {
    return true;
  }

  if ((/[/-]/.test(beforeWindow) || /[/-]/.test(afterWindow)) && numeric >= 1 && numeric <= 2100) {
    return true;
  }

  return false;
}

function looksLikeReferenceNumber(rawToken, normalized) {
  if (!rawToken) {
    return false;
  }

  if (/[A-Za-z]/.test(rawToken)) {
    return false;
  }

  const digitsOnly = normalized.replace(/[^\d]/g, "");
  return digitsOnly.length >= 9 && !normalized.includes(".") && !normalized.includes(",");
}

function chooseTransactionAmount(line, amountMatches) {
  const lower = line.toLowerCase();
  const numericValues = amountMatches.map((value) => parseAmount(value)).filter(Boolean);

  if (!numericValues.length) {
    return 0;
  }

  if (numericValues.length === 1) {
    return numericValues[0];
  }

  if (/\b(balance|bal|avl|available|closing)\b/.test(lower)) {
    return numericValues[0];
  }

  if (/\b(credited|credit|cr|salary|refund)\b/.test(lower)) {
    return numericValues.find((value) => value > 0) || numericValues[numericValues.length - 1];
  }

  if (/\b(debited|debit|dr|withdrawn|spent|purchase|upi)\b/.test(lower)) {
    return numericValues[0];
  }

  return numericValues[numericValues.length - 1];
}

function looksLikeNarrativeLine(line) {
  const letters = (line.match(/[A-Za-z]/g) || []).length;
  return letters >= 3;
}

function cleanupDescription(line) {
  return normalizeWhitespace(
    line
      .replace(/\b\d{2}[/-]\d{2}[/-]\d{2,4}\b/g, "")
      .replace(/\b\d{4}[/-]\d{2}[/-]\d{2}\b/g, "")
      .replace(/\b\d{2}\s+[A-Za-z]{3}\s+\d{2,4}\b/g, "")
      .replace(/(?:₹|â‚¹|rs\.?|inr)?\s*[\d,]+(?:\.\d{1,2})?/gi, "")
      .replace(/\b(dr|cr|debit|credit|debited|credited|balance|avl|upi|txn|ref|utr)\b/gi, "")
      .replace(/[|:]+/g, " ")
  );
}

function hasDate(line) {
  return DATE_PATTERNS.some((pattern) => pattern.test(line));
}

function extractAmountMatches(line) {
  return [...line.matchAll(/(?:₹|â‚¹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/gi)]
    .map((match) => match[1])
    .filter(Boolean);
}

function parseCandidateLine(line, fallbackDate = null) {
  const amountMatches = extractAmountMatches(line);
  const amount = chooseTransactionAmount(line, amountMatches);
  if (!amount) {
    return null;
  }

  const description = cleanupDescription(line);
  if (!description || !looksLikeNarrativeLine(description)) {
    return null;
  }

  const type = inferType(line);
  const date = hasDate(line) ? parseDateFromText(line) : fallbackDate || new Date();

  return {
    amount: type === "expense" ? -Math.abs(amount) : Math.abs(amount),
    category: inferCategory(description, type),
    type,
    merchant: description,
    description,
    date,
    source: "statement",
    rawText: line,
  };
}

function parseStatementLines(lines = []) {
  const transactions = [];
  let lastSeenDate = null;

  for (const rawLine of lines) {
    const line = normalizeWhitespace(rawLine);

    if (
      !line ||
      HEADER_PATTERNS.some((pattern) => pattern.test(line)) ||
      NOISE_PATTERNS.some((pattern) => pattern.test(line))
    ) {
      continue;
    }

    if (hasDate(line)) {
      lastSeenDate = parseDateFromText(line);
    }

    const transaction = parseCandidateLine(line, lastSeenDate);
    if (!transaction) {
      continue;
    }

    if (!hasDate(line) && !lastSeenDate) {
      const lower = line.toLowerCase();
      if (!/\b(food|shopping|transport|utilities|entertainment|health|education|savings|amazon|swiggy|zomato|uber|ola)\b/.test(lower)) {
        continue;
      }
    }

    transactions.push(transaction);
  }

  return transactions;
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

function inferType(text = "") {
  const lower = text.toLowerCase();

  if (/\b(credited|received|deposit|salary|refund|cashback|cr)\b/.test(lower)) {
    return "income";
  }

  return "expense";
}

function parseSmsText(message) {
  const text = normalizeWhitespace(message);
  const amountMatch = text.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i) || text.match(/\b([\d,]+(?:\.\d{1,2})?)\s*(?:dr|cr)\b/i);

  if (!amountMatch) {
    return null;
  }

  const type = inferType(text);
  const amount = parseAmount(amountMatch[1]);
  const merchantMatch =
    text.match(/\b(?:at|to|from|via)\s+([a-z0-9&.,' -]+?)(?:\s+(?:on|avl|info|ref|utr|txn)|[.!,]|$)/i) ||
    text.match(/\bupi\s+to\s+([a-z0-9&.,' -]+?)(?:\s+(?:on|ref|utr)|[.!,]|$)/i);
  const merchant = normalizeWhitespace(merchantMatch ? merchantMatch[1] : "");
  const date = parseDateFromText(text);
  const description = merchant || text.slice(0, 80);

  return {
    amount: type === "expense" ? -Math.abs(amount) : Math.abs(amount),
    category: inferCategory(`${merchant} ${text}`, type),
    type,
    merchant,
    description,
    date,
    source: "sms",
    rawText: message,
  };
}

function parseStatementText(rawText) {
  const text = rawText.replace(/\r/g, "");
  const lines = text
    .split("\n")
    .map((line) => normalizeWhitespace(line))
    .filter(Boolean);

  return parseStatementLines(lines);
}

function parseCsvRows(rows = []) {
  return rows
    .map((row) => {
      const values = Object.fromEntries(
        Object.entries(row || {}).map(([key, value]) => [String(key).toLowerCase(), String(value ?? "").trim()])
      );

      const debit = parseAmount(values.debit || values.withdrawal || values.expense || "");
      const credit = parseAmount(values.credit || values.deposit || values.income || "");
      const amountValue = credit || debit || parseAmount(values.amount || "");
      const type = credit > 0 ? "income" : inferType(`${values.type || ""} ${values.description || ""}`);
      const amount = type === "income" ? Math.abs(amountValue) : -Math.abs(amountValue);
      const description = normalizeWhitespace(values.description || values.narration || values.merchant || values.details || "");

      if (!amountValue || !description) {
        return null;
      }

      return {
        amount,
        category: values.category || inferCategory(description, type),
        type,
        merchant: values.merchant || description,
        description,
        date: parseDateFromText(values.date || values.transactiondate || values.postedon || ""),
        source: "statement",
        rawText: JSON.stringify(row),
      };
    })
    .filter(Boolean);
}

module.exports = {
  inferCategory,
  parseCsvRows,
  parseSmsText,
  parseStatementLines,
  parseStatementText,
};
