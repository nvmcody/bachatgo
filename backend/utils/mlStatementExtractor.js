const OpenAI = require("openai");

function getClient() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

function buildPrompt({ text = "", lines = [], heuristicTransactions = [] }) {
  const normalizedLines = Array.isArray(lines) ? lines.slice(0, 300) : [];
  const heuristics = Array.isArray(heuristicTransactions) ? heuristicTransactions.slice(0, 50) : [];

  return [
    "Extract bank or spending transactions from the provided statement content.",
    "Return only real transactions, not headers, summaries, balances, opening balances, closing balances, or totals.",
    "If the content is a category spending table rather than a bank ledger, convert each spend row into an expense transaction.",
    "If the content is a photo or scan of a single receipt or restaurant bill, return exactly one expense transaction for the final payable total.",
    "For receipts, do not output line items, taxes, subtotals, discounts, or menu items as separate transactions unless the final payable total is missing.",
    "Infer category when reasonable. Use 'Other' when uncertain.",
    "Use negative amounts for expenses and positive amounts for income.",
    "Preserve date if visible. If a row lacks a date but is clearly part of a spending table, reuse the nearest visible statement date only if necessary; otherwise use today's date.",
    "Be conservative: do not invent transactions.",
    "",
    `Extracted text: ${text.slice(0, 12000)}`,
    "",
    `Row-like lines: ${JSON.stringify(normalizedLines)}`,
    "",
    `Heuristic parser output for reference: ${JSON.stringify(heuristics)}`,
  ].join("\n");
}

function normalizeAiTransactions(items = []) {
  return items
    .map((item) => {
      const amount = Number(item.amount || 0);
      if (!Number.isFinite(amount) || !amount) {
        return null;
      }

      const type = item.type === "income" ? "income" : "expense";
      const normalizedAmount = type === "income" ? Math.abs(amount) : -Math.abs(amount);

      return {
        amount: normalizedAmount,
        category: item.category || "Other",
        type,
        merchant: item.merchant || item.description || "",
        description: item.description || item.merchant || item.category || "Statement entry",
        date: item.date || new Date().toISOString(),
        source: "statement-ai",
        rawText: item.rawText || "",
      };
    })
    .filter(Boolean)
    .filter((item) => !/\b(opening balance|closing balance|available balance|statement summary|total debits?|total credits?)\b/i.test(`${item.description} ${item.rawText}`));
}

async function extractTransactionsWithAI({
  text = "",
  lines = [],
  images = [],
  heuristicTransactions = [],
}) {
  const client = getClient();
  if (!client) {
    return [];
  }

  const input = [
    {
      role: "system",
      content: [
        {
          type: "input_text",
          text: "You extract transactions from bank statements and spending tables into strict JSON.",
        },
      ],
    },
    {
      role: "user",
      content: [
        {
          type: "input_text",
          text: buildPrompt({ text, lines, heuristicTransactions }),
        },
        ...images.slice(0, 3).map((imageUrl) => ({
          type: "input_image",
          image_url: imageUrl,
          detail: "high",
        })),
      ],
    },
  ];

  const response = await client.responses.create({
    model: "gpt-4.1",
    input,
    text: {
      format: {
        type: "json_schema",
        name: "statement_transactions",
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            transactions: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  date: { type: "string" },
                  description: { type: "string" },
                  merchant: { type: "string" },
                  category: { type: "string" },
                  type: { type: "string", enum: ["income", "expense"] },
                  amount: { type: "number" },
                  rawText: { type: "string" },
                },
                required: ["date", "description", "category", "type", "amount", "rawText"],
              },
            },
          },
          required: ["transactions"],
        },
      },
    },
  });

  const outputText = response.output_text || "{}";
  const parsed = JSON.parse(outputText);
  return normalizeAiTransactions(parsed.transactions || []);
}

module.exports = {
  extractTransactionsWithAI,
};
