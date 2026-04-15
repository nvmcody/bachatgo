import { useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { Upload, FileText } from "lucide-react";
import Papa from "papaparse";
import * as pdfjsLib from "pdfjs-dist";
import { createWorker } from "tesseract.js";
import { apiFetch } from "../lib/api";
import { formatCurrency } from "../lib/format";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

type ParsedTransaction = {
  amount: number;
  category: string;
  description: string;
  date: string;
  type: string;
};

type PositionedTextItem = {
  str?: string;
  transform?: number[];
};

type PdfExtractedPayload = {
  lines: string[];
  text: string;
  images: string[];
};

const MAX_PREVIEW_IMAGES = 3;

export function UploadStatement() {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pdfPassword, setPdfPassword] = useState("");
  const [needsPdfPassword, setNeedsPdfPassword] = useState(false);
  const [parsedTransactions, setParsedTransactions] = useState<ParsedTransaction[]>([]);
  const [statusMessage, setStatusMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
      setNeedsPdfPassword(false);
      setParsedTransactions([]);
      setStatusMessage("");
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setNeedsPdfPassword(false);
      setParsedTransactions([]);
      setStatusMessage("");
    }
  };

  const isPdfFile = (file: File) =>
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  const buildPdfLines = (items: PositionedTextItem[]) => {
    const rowMap = new Map<number, Array<{ x: number; text: string }>>();

    items.forEach((item) => {
      const text = item.str?.trim();
      const transform = item.transform || [];
      const y = Math.round((transform[5] || 0) / 4) * 4;
      const x = transform[4] || 0;

      if (!text) {
        return;
      }

      const row = rowMap.get(y) || [];
      row.push({ x, text });
      rowMap.set(y, row);
    });

    return [...rowMap.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([, row]) => row.sort((a, b) => a.x - b.x).map((entry) => entry.text).join(" "))
      .filter(Boolean);
  };

  const extractPdfPayload = async (file: File): Promise<PdfExtractedPayload> => {
    const buffer = await file.arrayBuffer();
    const documentTask = pdfjsLib.getDocument({
      data: buffer,
      password: pdfPassword || undefined,
    });
    const pdf = await documentTask.promise;
    const lines: string[] = [];
    let fallbackText = "";
    const images: string[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const items = content.items as PositionedTextItem[];
      const pageLines = buildPdfLines(items);
      const pageText = pageLines.join("\n");

      if (pageText.trim().length > 30) {
        if (images.length < MAX_PREVIEW_IMAGES) {
          const viewport = page.getViewport({ scale: 1.35 });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");

          if (context) {
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({
              canvasContext: context,
              viewport,
            }).promise;
            images.push(canvas.toDataURL("image/jpeg", 0.75));
          }
        }

        lines.push(...pageLines);
        fallbackText += `${pageText}\n`;
        continue;
      }

      const viewport = page.getViewport({ scale: 2.2 });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) {
        continue;
      }

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({
        canvasContext: context,
        viewport,
      }).promise;

      if (images.length < MAX_PREVIEW_IMAGES) {
        images.push(canvas.toDataURL("image/jpeg", 0.8));
      }

      const worker = await createWorker("eng");
      const result = await worker.recognize(canvas);
      const ocrLines = result.data.text.split("\n").map((line) => line.trim()).filter(Boolean);
      lines.push(...ocrLines);
      fallbackText += `${result.data.text}\n`;
      await worker.terminate();
    }

    return {
      lines,
      text: fallbackText,
      images,
    };
  };

  const getPdfErrorMessage = (error: unknown) => {
    if (error && typeof error === "object" && "name" in error) {
      const errorName = String(error.name);
      if (errorName === "PasswordException") {
        return pdfPassword
          ? "That PDF password looks incorrect. Please recheck the bank statement password and try again."
          : "This bank statement PDF is password protected. Enter the PDF password and try again.";
      }
      if (errorName === "InvalidPDFException") {
        return "This file could not be read as a valid PDF.";
      }
    }

    return error instanceof Error ? error.message : "Could not process this statement.";
  };

  const extractTextFromImage = async (file: File) => {
    const worker = await createWorker("eng");
    const result = await worker.recognize(file);
    await worker.terminate();
    return result.data.text;
  };

  const fileToDataUrl = async (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read file"));
      reader.readAsDataURL(file);
    });

  const handleUpload = async () => {
    if (!selectedFile) {
      return;
    }

    setIsProcessing(true);
    setStatusMessage("Extracting transactions from your statement...");

    try {
      let transactions: ParsedTransaction[] = [];

      if (selectedFile.name.toLowerCase().endsWith(".csv")) {
        const csvText = await selectedFile.text();
        const parsed = Papa.parse<Record<string, string>>(csvText, {
          header: true,
          skipEmptyLines: true,
        });

        const result = await apiFetch<{ transactions: ParsedTransaction[] }>("/transactions/parse-statement", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ rows: parsed.data }),
        });

        transactions = result.transactions;
      } else if (isPdfFile(selectedFile)) {
        try {
          const extracted = await extractPdfPayload(selectedFile);
          const result = await apiFetch<{ transactions: ParsedTransaction[] }>("/transactions/parse-statement", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              lines: extracted.lines,
              text: extracted.text,
              images: extracted.images,
            }),
          });

          transactions = result.transactions;
          setNeedsPdfPassword(false);
        } catch (error) {
          const message = getPdfErrorMessage(error);
          if (message.toLowerCase().includes("password")) {
            setNeedsPdfPassword(true);
          }
          throw new Error(message);
        }
      } else {
        const extractedText = await extractTextFromImage(selectedFile);
        const imageDataUrl = await fileToDataUrl(selectedFile);
        const result = await apiFetch<{ transactions: ParsedTransaction[] }>("/transactions/parse-statement", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: extractedText,
            images: imageDataUrl ? [imageDataUrl] : [],
          }),
        });

        transactions = result.transactions;
      }

      setParsedTransactions(transactions);
      setStatusMessage(`Found ${transactions.length} transactions. Review them below, then import.`);
    } catch (error) {
      setParsedTransactions([]);
      setStatusMessage(error instanceof Error ? error.message : "Could not process this statement.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImport = async () => {
    try {
      await apiFetch("/transactions/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ transactions: parsedTransactions }),
      });

      setStatusMessage(`Imported ${parsedTransactions.length} transactions successfully.`);
      setSelectedFile(null);
      setParsedTransactions([]);
      setPdfPassword("");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Import failed.");
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-5xl mx-auto">
          <h1 className="mb-8 text-3xl font-bold">Upload Statement</h1>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
            <div
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                dragActive
                  ? "border-primary bg-primary/10"
                  : "border-border bg-accent/40"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <Upload className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-700 mb-2">Drag and drop your file here</h3>
              <p className="text-sm text-gray-500 mb-4">
                CSV files are parsed directly, PDFs preserve row-like text before OCR fallback, and images use OCR.
              </p>
              <input
                type="file"
                id="file-upload"
                className="hidden"
                accept=".csv,.pdf,.png,.jpg,.jpeg"
                onChange={handleChange}
              />
              <label
                htmlFor="file-upload"
                className="inline-block cursor-pointer rounded-lg bg-primary px-6 py-2 text-white transition-colors hover:opacity-90"
              >
                Browse Files
              </label>
              <p className="text-xs text-gray-400 mt-4">Supported formats: CSV, PDF, Images (PNG, JPG)</p>
            </div>

            {selectedFile && (
              <div className="mt-6 flex items-center justify-between rounded-xl bg-primary/10 p-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-8 w-8 text-primary" />
                  <div>
                    <p className="font-medium text-gray-900">{selectedFile.name}</p>
                    <p className="text-sm text-gray-500">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                  </div>
                </div>
                <button onClick={() => setSelectedFile(null)} className="text-red-600 hover:text-red-700">
                  Remove
                </button>
              </div>
            )}

            {selectedFile && isPdfFile(selectedFile) && (
              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  PDF Password {needsPdfPassword ? "(Required for this file)" : "(Optional)"}
                </label>
                <input
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  placeholder="Enter bank statement PDF password"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Many bank PDFs are protected with a statement password, often based on your DOB, customer ID, or PAN pattern from the bank.
                </p>
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={!selectedFile || isProcessing}
              className={`w-full mt-6 py-3 rounded-lg transition-colors ${
                selectedFile ? "bg-primary text-white hover:opacity-90" : "bg-gray-300 text-gray-500 cursor-not-allowed"
              }`}
            >
              {isProcessing ? "Processing..." : "Extract Transactions"}
            </button>

            {statusMessage && (
              <div className="mt-4 rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-foreground">
                {statusMessage}
              </div>
            )}

            {parsedTransactions.length > 0 && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-[#1F2937]">Extracted Transactions</h2>
                  <button
                    onClick={handleImport}
                    className="bg-[#16A34A] text-white px-5 py-2 rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Import All
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3">Date</th>
                        <th className="text-left py-3">Description</th>
                        <th className="text-left py-3">Category</th>
                        <th className="text-right py-3">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedTransactions.slice(0, 20).map((transaction, index) => (
                        <tr key={`${transaction.description}-${index}`} className="border-b border-gray-100">
                          <td className="py-3 text-sm text-gray-600">{new Date(transaction.date).toLocaleDateString("en-IN")}</td>
                          <td className="py-3 text-sm text-gray-900">{transaction.description}</td>
                          <td className="py-3 text-sm text-gray-700">{transaction.category}</td>
                          <td className={`py-3 text-sm text-right font-medium ${transaction.amount >= 0 ? "text-green-600" : "text-red-600"}`}>
                            {formatCurrency(Math.abs(transaction.amount))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
