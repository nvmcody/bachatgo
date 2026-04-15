import { useEffect, useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { MessageSquare, CheckCircle } from "lucide-react";
import { apiFetch } from "../lib/api";
import { formatCurrency } from "../lib/format";
import {
  getSmsPermissionStatus,
  isNativeAndroid,
  isSmsAutoSyncEnabled,
  requestSmsPermission,
  setSmsAutoSyncEnabled,
  syncCapturedSmsTransactions,
  syncInboxSmsTransactions,
} from "../lib/mobileSms";

interface ParsedTransaction {
  amount: number;
  type: string;
  merchant: string;
  date: string;
  category: string;
  description: string;
  source: string;
  rawText: string;
}

export function SMSParser() {
  const [smsText, setSmsText] = useState("");
  const [parsedResult, setParsedResult] = useState<ParsedTransaction | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [autoSyncEnabled, setAutoSyncEnabledState] = useState(isSmsAutoSyncEnabled());
  const [syncMessage, setSyncMessage] = useState("");
  const nativeAndroid = isNativeAndroid();

  useEffect(() => {
    if (!nativeAndroid) {
      return;
    }

    void getSmsPermissionStatus().then((result) => setPermissionGranted(result.granted));
  }, [nativeAndroid]);

  const handleExtract = async () => {
    setIsLoading(true);

    try {
      const parsed = await apiFetch<ParsedTransaction>("/transactions/parse-sms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ smsText }),
      });

      setParsedResult(parsed);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Could not parse transaction details.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!parsedResult) {
      return;
    }

    try {
      await apiFetch("/transactions/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(parsedResult),
      });
      alert("Transaction saved");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Could not save transaction.");
    }
  };

  const sampleSMS = "Your a/c XX1234 is debited with Rs.1,250.00 on 16-03-2026 at Amazon India. Avl Bal: Rs.25,340.50";

  const handleEnableSmsAccess = async () => {
    try {
      const result = await requestSmsPermission();
      setPermissionGranted(result.granted);
      setSyncMessage(result.granted ? "SMS permission granted. You can sync bank messages now." : "SMS permission was not granted.");
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : "Could not request SMS permission.");
    }
  };

  const handleSyncCaptured = async () => {
    setIsLoading(true);
    try {
      const result = await syncCapturedSmsTransactions();
      setSyncMessage(`Imported ${result.importedCount} transactions from ${result.scannedCount} captured SMS message(s).`);
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : "Could not sync captured SMS.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncInbox = async () => {
    setIsLoading(true);
    try {
      const result = await syncInboxSmsTransactions(40);
      setSyncMessage(`Imported ${result.importedCount} transactions from ${result.scannedCount} recent inbox SMS message(s).`);
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : "Could not sync inbox SMS.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleAutoSync = (enabled: boolean) => {
    setSmsAutoSyncEnabled(enabled);
    setAutoSyncEnabledState(enabled);
    setSyncMessage(enabled ? "Automatic SMS sync is enabled on this Android device." : "Automatic SMS sync is turned off.");
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <MessageSquare className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">SMS Transaction Parser</h1>
          </div>

          <div className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Paste Your Bank SMS
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Paste a transaction SMS and BachatGo will extract the amount, type, merchant, and category.
            </p>

            {nativeAndroid && (
              <div className="mb-5 rounded-xl border border-primary/20 bg-primary/10 p-4">
                <p className="text-sm text-foreground">
                  Android app mode is active. You can grant SMS access, import recent inbox messages, and enable automatic sync for newly received bank SMS.
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleEnableSmsAccess}
                    className="rounded-lg border border-primary/30 bg-card px-4 py-2 text-sm text-foreground transition-colors hover:bg-accent"
                  >
                    {permissionGranted ? "SMS Access Granted" : "Enable SMS Access"}
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncCaptured}
                    disabled={!permissionGranted || isLoading}
                    className="rounded-lg bg-primary px-4 py-2 text-sm text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Sync New SMS
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncInbox}
                    disabled={!permissionGranted || isLoading}
                    className="rounded-lg border border-border px-4 py-2 text-sm transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Import Recent Inbox
                  </button>
                </div>
                <label className="mt-4 flex items-center gap-3 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={autoSyncEnabled}
                    onChange={(event) => handleToggleAutoSync(event.target.checked)}
                    className="h-4 w-4 accent-[var(--color-primary)]"
                  />
                  Auto-sync new bank SMS while the app is running
                </label>
              </div>
            )}

            <textarea
              value={smsText}
              onChange={(e) => setSmsText(e.target.value)}
              className="h-40 w-full resize-none rounded-xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="Paste your bank SMS here..."
            />

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={handleExtract}
                disabled={!smsText.trim() || isLoading}
                className={`flex-1 py-3 rounded-lg transition-colors ${
                  smsText.trim()
                    ? "bg-primary text-white hover:opacity-90"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                {isLoading ? "Extracting..." : "Extract Transaction"}
              </button>
              <button
                onClick={() => {
                  setSmsText(sampleSMS);
                  setParsedResult(null);
                }}
                className="rounded-lg border border-border px-6 py-3 transition-colors hover:bg-accent"
              >
                Use Sample SMS
              </button>
            </div>

            {syncMessage && (
              <div className="mt-4 rounded-xl border border-border bg-accent/40 px-4 py-3 text-sm text-foreground">
                {syncMessage}
              </div>
            )}
          </div>

          {parsedResult && (
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 mb-6">
                <CheckCircle className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-lg font-semibold">
                  Parsed Transaction Details
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-xl bg-accent/60 p-4">
                  <p className="mb-1 text-sm text-muted-foreground">Transaction Type</p>
                  <p className={`text-xl font-semibold ${
                    parsedResult.type === "expense" ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
                  }`}>
                    {parsedResult.type === "expense" ? "Debit" : "Credit"}
                  </p>
                </div>

                <div className="rounded-xl bg-accent/60 p-4">
                  <p className="mb-1 text-sm text-muted-foreground">Amount</p>
                  <p className="text-xl font-semibold">
                    {formatCurrency(Math.abs(parsedResult.amount))}
                  </p>
                </div>

                <div className="rounded-xl bg-accent/60 p-4">
                  <p className="mb-1 text-sm text-muted-foreground">Merchant/Description</p>
                  <p className="text-xl font-semibold">
                    {parsedResult.merchant || parsedResult.description}
                  </p>
                </div>

                <div className="rounded-xl bg-accent/60 p-4">
                  <p className="mb-1 text-sm text-muted-foreground">Category</p>
                  <p className="text-xl font-semibold">
                    {parsedResult.category}
                  </p>
                </div>

                <div className="rounded-xl bg-accent/60 p-4">
                  <p className="mb-1 text-sm text-muted-foreground">Date</p>
                  <p className="text-xl font-semibold">
                    {new Date(parsedResult.date).toLocaleDateString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-primary/20 bg-primary/10 p-4">
                <p className="text-sm text-foreground">
                  <span className="font-semibold">Note:</span> This SMS has been converted into a transaction entry you can save directly.
                </p>
              </div>

              <button
                onClick={handleSave}
                className="mt-6 rounded-lg bg-primary px-6 py-3 text-white transition-colors hover:opacity-90"
              >
                Save Transaction
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
