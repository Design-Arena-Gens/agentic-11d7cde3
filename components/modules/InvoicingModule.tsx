"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  ArrowDownTrayIcon,
  CurrencyRupeeIcon,
  DocumentPlusIcon,
  PlusIcon,
  TrashIcon
} from "@heroicons/react/24/outline";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { useAppData } from "@/context/AppDataContext";
import type { Invoice } from "@/lib/db";
import { useToast } from "@/context/ToastContext";

interface InvoiceLineDraft {
  id: string;
  itemId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
}

const createEmptyLine = (): InvoiceLineDraft => ({
  id: crypto.randomUUID(),
  description: "",
  quantity: 1,
  unitPrice: 0,
  discount: 0,
  taxRate: 0
});

function downloadPdf(invoice: Invoice, context: ReturnType<typeof useAppData>) {
  const party = context.parties.find((item) => item.id === invoice.partyId);
  const doc = new jsPDF();

  const settings = context.settings;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(settings?.firmName ?? "YOUREKA by QUAZENTA", 14, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  doc.text(`Invoice #: ${invoice.number}`, 14, 30);
  doc.text(`Date: ${format(new Date(invoice.date), "dd MMM yyyy")}`, 14, 36);
  if (invoice.dueDate) {
    doc.text(`Due: ${format(new Date(invoice.dueDate), "dd MMM yyyy")}`, 14, 42);
  }

  if (settings) {
    doc.text(`GSTIN: ${settings.gstin ?? "NA"}`, 110, 30);
    doc.text(`Email: ${settings.email ?? ""}`, 110, 36);
    doc.text(`Phone: ${settings.phone ?? ""}`, 110, 42);
  }

  doc.setFont("helvetica", "bold");
  doc.text("Bill To:", 14, 54);
  doc.setFont("helvetica", "normal");
  doc.text(party?.name ?? "Unknown", 14, 60);
  if (invoice.billingAddress) {
    doc.text(invoice.billingAddress, 14, 66);
  }

  const tableBody = invoice.lines.map((line, index) => [
    (index + 1).toString(),
    line.description,
    line.quantity.toString(),
    line.unitPrice.toFixed(2),
    `${line.discount ?? 0}%`,
    `${line.taxRate ?? 0}%`,
    line.amount.toFixed(2)
  ]);

  autoTable(doc, {
    startY: 74,
    head: [["#", "Description", "Qty", "Unit", "Discount", "Tax", "Amount"]],
    body: tableBody
  });

  const summaryY = (doc as any).lastAutoTable.finalY + 10;
  doc.text(`Subtotal: ₹${invoice.subtotal.toFixed(2)}`, 130, summaryY);
  doc.text(`Discount: ₹${invoice.discountTotal.toFixed(2)}`, 130, summaryY + 6);
  doc.text(`Tax: ₹${invoice.taxTotal.toFixed(2)}`, 130, summaryY + 12);
  doc.setFont("helvetica", "bold");
  doc.text(`Total: ₹${invoice.total.toFixed(2)}`, 130, summaryY + 20);
  doc.setFont("helvetica", "normal");

  doc.save(`Invoice-${invoice.number}.pdf`);
}

export function InvoicingModule() {
  const appData = useAppData();
  const { showToast } = useToast();
  const { parties, inventoryItems, invoices } = appData;

  const customerParties = useMemo(
    () => parties.filter((party) => party.type === "customer"),
    [parties]
  );

  const [invoiceDate, setInvoiceDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [dueDate, setDueDate] = useState("");
  const [partyId, setPartyId] = useState<string>("");
  const [currency, setCurrency] = useState(appData.settings?.currency ?? "INR");
  const [billingAddress, setBillingAddress] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<InvoiceLineDraft[]>([
    createEmptyLine(),
    createEmptyLine()
  ]);

  const totals = useMemo(() => {
    const subtotal = lines.reduce(
      (sum, line) => sum + line.unitPrice * line.quantity,
      0
    );
    const discountTotal = lines.reduce(
      (sum, line) =>
        sum + line.unitPrice * line.quantity * ((line.discount ?? 0) / 100),
      0
    );
    const taxTotal = lines.reduce((sum, line) => {
      const base = line.unitPrice * line.quantity * (1 - (line.discount ?? 0) / 100);
      return sum + base * ((line.taxRate ?? 0) / 100);
    }, 0);
    return {
      subtotal,
      discountTotal,
      taxTotal,
      total: subtotal - discountTotal + taxTotal
    };
  }, [lines]);

  const handleLineUpdate = (id: string, changes: Partial<InvoiceLineDraft>) => {
    setLines((prev) =>
      prev.map((line) => (line.id === id ? { ...line, ...changes } : line))
    );
  };

  const handleInventorySelect = (id: string, itemId: string) => {
    const item = inventoryItems.find((inv) => inv.id === itemId);
    if (!item) return;
    handleLineUpdate(id, {
      itemId,
      description: item.name,
      unitPrice: item.unitPrice ?? 0,
      taxRate: item.taxRate ?? 0
    });
  };

  const resetForm = () => {
    setInvoiceDate(format(new Date(), "yyyy-MM-dd"));
    setDueDate("");
    setPartyId("");
    setCurrency(appData.settings?.currency ?? "INR");
    setBillingAddress("");
    setShippingAddress("");
    setNotes("");
    setLines([createEmptyLine(), createEmptyLine()]);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      if (!partyId) {
        showToast({
          title: "Customer required",
          description: "Select a customer before generating an invoice.",
          variant: "error"
        });
        return;
      }

      const validLines = lines
        .filter((line) => line.description && line.quantity > 0)
        .map((line) => ({
          ...line,
          unitPrice: Number(line.unitPrice ?? 0),
          quantity: Number(line.quantity ?? 0),
          discount: Number(line.discount ?? 0),
          taxRate: Number(line.taxRate ?? 0)
        }));

      if (!validLines.length) {
        showToast({
          title: "Line items missing",
          description: "Add at least one product or service line.",
          variant: "error"
        });
        return;
      }

      const createdInvoice = await appData.createInvoice({
        partyId,
        date: invoiceDate,
        dueDate: dueDate || undefined,
        billingAddress: billingAddress || undefined,
        shippingAddress: shippingAddress || undefined,
        notes: notes || undefined,
        currency,
        items: validLines
      });

      resetForm();
      showToast({
        title: "Invoice generated",
        description: "Auto-journal entry and inventory adjustments posted.",
        variant: "success"
      });

      downloadPdf(createdInvoice, appData);
    } catch (error) {
      showToast({
        title: "Failed to create invoice",
        description: (error as Error).message,
        variant: "error"
      });
    }
  };

  return (
    <div className="flex h-full flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-white">Invoicing</h2>
          <p className="text-sm text-slate-300/70">
            Generate GST-ready invoices with automatic ledger postings and stock updates.
          </p>
        </div>
        <div className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-semibold uppercase tracking-wide text-slate-100">
          <CurrencyRupeeIcon className="mr-2 inline h-4 w-4" aria-hidden />
          {currency}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.1fr,0.9fr]">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-lg">
          <header>
            <h3 className="font-heading text-xl font-semibold text-white">
              Issue Invoice
            </h3>
            <p className="text-xs text-slate-300/70">
              Auto-create journal entry and decrement inventory in one action.
            </p>
          </header>

          <form className="mt-6 flex flex-col gap-5" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                Customer
                <select
                  required
                  value={partyId}
                  onChange={(event) => setPartyId(event.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                >
                  <option value="">Select party</option>
                  {customerParties.map((party) => (
                    <option key={party.id} value={party.id}>
                      {party.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                Invoice Date
                <input
                  type="date"
                  required
                  value={invoiceDate}
                  onChange={(event) => setInvoiceDate(event.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                Due Date
                <input
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                Currency
                <input
                  type="text"
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                Billing Address
                <textarea
                  rows={3}
                  value={billingAddress}
                  onChange={(event) => setBillingAddress(event.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                Shipping Address
                <textarea
                  rows={3}
                  value={shippingAddress}
                  onChange={(event) => setShippingAddress(event.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-white/10">
              <div className="max-h-[320px] overflow-y-auto scrollbar-thin">
                <table className="min-w-full divide-y divide-white/10 text-sm text-slate-100">
                  <thead className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-300/60">
                    <tr>
                      <th className="px-3 py-3 text-left">Item</th>
                      <th className="px-3 py-3 text-left">Description</th>
                      <th className="px-3 py-3 text-right">Qty</th>
                      <th className="px-3 py-3 text-right">Unit</th>
                      <th className="px-3 py-3 text-right">Discount %</th>
                      <th className="px-3 py-3 text-right">Tax %</th>
                      <th className="px-3 py-3 text-right">Amount</th>
                      <th className="px-3 py-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 bg-slate-950/30">
                    {lines.map((line) => {
                      const lineAmount =
                        line.unitPrice * line.quantity * (1 - (line.discount ?? 0) / 100);
                      const lineTax = lineAmount * ((line.taxRate ?? 0) / 100);
                      return (
                        <tr key={line.id} className="hover:bg-white/5">
                          <td className="px-3 py-3">
                            <select
                              value={line.itemId ?? ""}
                              onChange={(event) => {
                                const value = event.target.value;
                                if (value) {
                                  handleInventorySelect(line.id, value);
                                } else {
                                  handleLineUpdate(line.id, { itemId: undefined });
                                }
                              }}
                              className="w-full rounded-lg border border-white/10 bg-slate-900/70 px-2 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                            >
                              <option value="">Custom item</option>
                              {inventoryItems.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              value={line.description}
                              onChange={(event) =>
                                handleLineUpdate(line.id, { description: event.target.value })
                              }
                              className="w-full rounded-lg border border-white/10 bg-slate-900/70 px-2 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="number"
                              min={0}
                              step="1"
                              value={line.quantity}
                              onChange={(event) =>
                                handleLineUpdate(line.id, {
                                  quantity: Number(event.target.value) || 0
                                })
                              }
                              className="w-full rounded-lg border border-white/10 bg-slate-900/70 px-2 py-2 text-right font-mono text-sm"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={line.unitPrice}
                              onChange={(event) =>
                                handleLineUpdate(line.id, {
                                  unitPrice: Number(event.target.value) || 0
                                })
                              }
                              className="w-full rounded-lg border border-white/10 bg-slate-900/70 px-2 py-2 text-right font-mono text-sm"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={line.discount ?? 0}
                              onChange={(event) =>
                                handleLineUpdate(line.id, {
                                  discount: Number(event.target.value) || 0
                                })
                              }
                              className="w-full rounded-lg border border-white/10 bg-slate-900/70 px-2 py-2 text-right font-mono text-sm"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={line.taxRate ?? 0}
                              onChange={(event) =>
                                handleLineUpdate(line.id, {
                                  taxRate: Number(event.target.value) || 0
                                })
                              }
                              className="w-full rounded-lg border border-white/10 bg-slate-900/70 px-2 py-2 text-right font-mono text-sm"
                            />
                          </td>
                          <td className="px-3 py-3 text-right font-mono">
                            ₹{(lineAmount + lineTax).toFixed(2)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setLines((prev) => prev.filter((candidate) => candidate.id !== line.id))
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 text-xs hover:border-red-400/60 hover:text-red-200"
                            >
                              <TrashIcon className="h-4 w-4" aria-hidden />
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between bg-slate-900/70 px-4 py-3 text-sm">
                <button
                  type="button"
                  onClick={() => setLines((prev) => [...prev, createEmptyLine()])}
                  className="inline-flex items-center gap-2 rounded-full bg-primary-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-primary-400"
                >
                  <PlusIcon className="h-4 w-4" aria-hidden />
                  Add Line
                </button>
                <div className="grid gap-1 text-right font-mono text-xs text-slate-200">
                  <span>Subtotal: ₹{totals.subtotal.toFixed(2)}</span>
                  <span>Discount: ₹{totals.discountTotal.toFixed(2)}</span>
                  <span>Tax: ₹{totals.taxTotal.toFixed(2)}</span>
                  <span className="text-sm font-bold text-primary-200">
                    Total: ₹{totals.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
              Notes
              <textarea
                rows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
              />
            </label>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full border border-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200 hover:border-white/30 hover:text-white"
              >
                Reset
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-success-500 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-success-400"
              >
                <DocumentPlusIcon className="h-4 w-4" aria-hidden />
                Generate Invoice
              </button>
            </div>
          </form>
        </section>

        <section className="flex flex-col rounded-3xl border border-white/10 bg-white/5 p-6 shadow-lg">
          <header className="flex items-center justify-between">
            <div>
              <h3 className="font-heading text-xl font-semibold text-white">
                Issued Invoices
              </h3>
              <p className="text-xs text-slate-300/70">
                Download PDFs or drill down into ledger postings.
              </p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-200">
              {invoices.length} Records
            </span>
          </header>

          <div className="mt-4 flex-1 overflow-y-auto rounded-2xl border border-white/10">
            <table className="min-w-full divide-y divide-white/10 text-sm text-slate-100">
              <thead className="bg-slate-900/70 text-xs uppercase tracking-wide text-slate-300/60">
                <tr>
                  <th className="px-3 py-3 text-left">Invoice</th>
                  <th className="px-3 py-3 text-left">Customer</th>
                  <th className="px-3 py-3 text-left">Date</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-3 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-white/5">
                    <td className="px-3 py-3 font-mono text-xs">{invoice.number}</td>
                    <td className="px-3 py-3">
                      {customerParties.find((party) => party.id === invoice.partyId)?.name ??
                        "—"}
                    </td>
                    <td className="px-3 py-3 text-xs">
                      {format(new Date(invoice.date), "dd MMM yyyy")}
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      ₹{invoice.total.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs hover:border-primary-400/60 hover:text-primary-100"
                        onClick={() => downloadPdf(invoice, appData)}
                      >
                        <ArrowDownTrayIcon className="h-4 w-4" aria-hidden />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
                {!invoices.length ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-12 text-center text-sm text-slate-400"
                    >
                      No invoices issued yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
