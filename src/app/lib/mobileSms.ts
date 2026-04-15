import { Capacitor, registerPlugin } from "@capacitor/core";
import { apiFetch } from "./api";

export type DeviceSmsMessage = {
  id: string;
  address: string;
  body: string;
  date: number;
  read?: boolean;
};

type SmsReaderPlugin = {
  getPermissionStatus: () => Promise<{ granted: boolean; receiveGranted?: boolean }>;
  requestSmsPermissions: () => Promise<{ granted: boolean }>;
  getCapturedMessages: (options?: { clearAfterRead?: boolean }) => Promise<{ messages: DeviceSmsMessage[] }>;
  getInboxMessages: (options?: { limit?: number; since?: number; unreadOnly?: boolean }) => Promise<{ messages: DeviceSmsMessage[] }>;
};

type ParsedTransaction = {
  amount: number;
  type: string;
  merchant: string;
  date: string;
  category: string;
  description: string;
  source: string;
  rawText: string;
};

const BANK_KEYWORDS = [
  "debited",
  "credited",
  "txn",
  "transaction",
  "upi",
  "imps",
  "neft",
  "rtgs",
  "avl bal",
  "account",
  "a/c",
  "bank",
  "spent",
  "withdrawn",
  "received",
  "deposit",
  "credit card",
];

const SmsReader = registerPlugin<SmsReaderPlugin>("SmsReader");
const AUTO_SYNC_KEY = "bachatgo_sms_auto_sync";
const LAST_SYNC_KEY = "bachatgo_sms_last_sync";

export function isNativeAndroid() {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export function isSmsAutoSyncEnabled() {
  return localStorage.getItem(AUTO_SYNC_KEY) === "true";
}

export function setSmsAutoSyncEnabled(enabled: boolean) {
  localStorage.setItem(AUTO_SYNC_KEY, String(enabled));
}

export async function getSmsPermissionStatus() {
  if (!isNativeAndroid()) {
    return { granted: false };
  }

  return SmsReader.getPermissionStatus();
}

export async function requestSmsPermission() {
  if (!isNativeAndroid()) {
    return { granted: false };
  }

  return SmsReader.requestSmsPermissions();
}

export function isLikelyBankSms(message: DeviceSmsMessage) {
  const haystack = `${message.address} ${message.body}`.toLowerCase();
  return BANK_KEYWORDS.some((keyword) => haystack.includes(keyword));
}

function dedupeMessages(messages: DeviceSmsMessage[]) {
  const seen = new Set<string>();
  return messages.filter((message) => {
    const key = `${message.address}|${message.date}|${message.body}`;
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

async function parseMessages(messages: DeviceSmsMessage[]) {
  const bankMessages = dedupeMessages(messages).filter(isLikelyBankSms);

  const parsed = await Promise.all(
    bankMessages.map(async (message) => {
      try {
        const transaction = await apiFetch<ParsedTransaction>("/transactions/parse-sms", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ smsText: message.body }),
        });

        return {
          ...transaction,
          source: "sms",
          rawText: message.body,
        };
      } catch {
        return null;
      }
    })
  );

  return parsed.filter(Boolean) as ParsedTransaction[];
}

async function importTransactions(transactions: ParsedTransaction[]) {
  if (!transactions.length) {
    return 0;
  }

  await apiFetch<{ message: string; count: number }>("/transactions/bulk", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ transactions }),
  });

  return transactions.length;
}

export async function syncCapturedSmsTransactions() {
  if (!isNativeAndroid()) {
    return { importedCount: 0, scannedCount: 0 };
  }

  const { messages } = await SmsReader.getCapturedMessages({ clearAfterRead: true });
  const parsed = await parseMessages(messages || []);
  const importedCount = await importTransactions(parsed);
  localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));

  return {
    importedCount,
    scannedCount: (messages || []).length,
  };
}

export async function syncInboxSmsTransactions(limit = 30) {
  if (!isNativeAndroid()) {
    return { importedCount: 0, scannedCount: 0 };
  }

  const lastSync = Number(localStorage.getItem(LAST_SYNC_KEY) || 0);
  const { messages } = await SmsReader.getInboxMessages({
    limit,
    since: lastSync || 0,
  });
  const parsed = await parseMessages(messages || []);
  const importedCount = await importTransactions(parsed);
  localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));

  return {
    importedCount,
    scannedCount: (messages || []).length,
  };
}
