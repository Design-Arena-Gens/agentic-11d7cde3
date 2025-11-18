"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import jsPDF from "jspdf";

import { useAppData } from "@/context/AppDataContext";
import type { Account, JournalEntry } from "@/lib/db";
import { useToast } from "@/context/ToastContext";

type ReportType = "profit_loss" | "balance_sheet" | "trial_balance" | "ledger" | "inventory";

interface ReportRow {
  label: string;
  debit?: number;
  credit?: number;
  value?: number;
  children?: ReportRow[];
}

function formatCurrency(value: number) {
  return `₹${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function computeAccountBalances(
  accounts: Account[],
  journalEntries: JournalEntry[],
  startDate?: string,
  endDate?: string
) {
  const balances = new Map<
    string,
    {
      account: Account;
      debit: number;
      credit: number;
    }
  >();

  accounts.forEach((account) => {
    balances.set(account.id, {
      account,
      debit: 0,
      credit: 0
    });
  });

  journalEntries.forEach((entry) => {
    if (startDate && entry.date < startDate) return;
    if (endDate && entry.date > endDate) return;

    entry.lines.forEach((line) => {
      const balance = balances.get(line.accountId);
      if (!balance) return;
      balance.debit += line.debit ?? 0;
      balance.credit += line.credit ?? 0;
    });
  });

  return Array.from(balances.values());
}

export function ReportsModule() {
  const { accounts, journalEntries, inventoryItems, inventoryStock, invoices, warehouses } =
    useAppData();
  const { showToast } = useToast();
  const [reportType, setReportType] = useState<ReportType>("profit_loss");
  const [startDate, setStartDate] = useState<string | undefined>();
  const [endDate, setEndDate] = useState<string | undefined>();

  const accountBalances = useMemo(
    () => computeAccountBalances(accounts, journalEntries, startDate, endDate),
    [accounts, endDate, journalEntries, startDate]
  );

  const reportRows = useMemo<ReportRow[]>(() => {
    switch (reportType) {
      case "profit_loss": {
        const revenue = accountBalances
          .filter((item) => item.account.type === "Revenue")
          .map((item) => ({
            label: item.account.name,
            value: item.credit - item.debit
          }));
        const expenses = accountBalances
          .filter((item) => item.account.type === "Expenses")
          .map((item) => ({
            label: item.account.name,
            value: item.debit - item.credit
          }));
        const totalRevenue = revenue.reduce((sum, row) => sum + (row.value ?? 0), 0);
        const totalExpenses = expenses.reduce((sum, row) => sum + (row.value ?? 0), 0);
        const netProfit = totalRevenue - totalExpenses;
        return [
          {
            label: "Revenue",
            children: revenue,
            value: totalRevenue
          },
          {
            label: "Expenses",
            children: expenses,
            value: totalExpenses
          },
          {
            label: "Net Profit",
            value: netProfit
          }
        ];
      }
      case "balance_sheet": {
        const assets = accountBalances.filter(
          (item) => item.account.type === "Assets"
        );
        const liabilities = accountBalances.filter(
          (item) => item.account.type === "Liabilities"
        );
        const equity = accountBalances.filter(
          (item) => item.account.type === "Equity"
        );

        const assetsRows = assets.map((item) => ({
          label: item.account.name,
          value: item.debit - item.credit
        }));
        const liabilitiesRows = liabilities.map((item) => ({
          label: item.account.name,
          value: item.credit - item.debit
        }));
        const equityRows = equity.map((item) => ({
          label: item.account.name,
          value: item.credit - item.debit
        }));

        return [
          {
            label: "Assets",
            children: assetsRows,
            value: assetsRows.reduce((sum, row) => sum + (row.value ?? 0), 0)
          },
          {
            label: "Liabilities",
            children: liabilitiesRows,
            value: liabilitiesRows.reduce((sum, row) => sum + (row.value ?? 0), 0)
          },
          {
            label: "Equity",
            children: equityRows,
            value: equityRows.reduce((sum, row) => sum + (row.value ?? 0), 0)
          }
        ];
      }
      case "trial_balance": {
        return accountBalances.map((item) => ({
          label: item.account.name,
          debit: item.debit,
          credit: item.credit
        }));
      }
      case "ledger": {
        return journalEntries
          .filter((entry) => {
            if (startDate && entry.date < startDate) return false;
            if (endDate && entry.date > endDate) return false;
            return true;
          })
          .map((entry) => ({
            label: `${format(parseISO(entry.date), "dd MMM yyyy")} · ${entry.description}`,
            children: entry.lines.map((line) => {
              const account = accounts.find((acc) => acc.id === line.accountId);
              return {
                label: account?.name ?? "Unknown",
                debit: line.debit,
                credit: line.credit
              };
            })
          }));
      }
      case "inventory": {
        return inventoryItems.map((item) => {
          const stockLevel = inventoryStock
            .filter((stock) => stock.itemId === item.id)
            .reduce((sum, stock) => sum + stock.quantity, 0);
          return {
            label: `${item.name} (${item.sku})`,
            value: stockLevel,
            children: inventoryStock
              .filter((stock) => stock.itemId === item.id)
              .map((stock) => ({
                label: `Warehouse: ${
                  warehouses.find((w) => w.id === stock.warehouseId)?.name ?? stock.warehouseId
                } · Qty: ${stock.quantity.toLocaleString()}`
              }))
          };
        });
      }
      default:
        return [];
    }
  }, [
    accountBalances,
    accounts,
    endDate,
    inventoryItems,
    inventoryStock,
    journalEntries,
    reportType,
    startDate,
    warehouses
  ]);

  const downloadCsv = () => {
    const lines: string[] = [];
    lines.push("Label,Debit,Credit,Value");
    const pushRow = (row: ReportRow, depth = 0) => {
      lines.push(
        `${" ".repeat(depth * 2)}${row.label},${row.debit ?? ""},${row.credit ?? ""},${row.value ?? ""}`
      );
      row.children?.forEach((child) => pushRow(child, depth + 1));
    };

    reportRows.forEach((row) => pushRow(row));

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `${reportType}-report.csv`);
    link.click();
  };

  const downloadPdf = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      const headingMap: Record<ReportType, string> = {
        profit_loss: "Profit & Loss Statement",
        balance_sheet: "Balance Sheet",
        trial_balance: "Trial Balance",
        ledger: "Ledger Report",
        inventory: "Inventory Snapshot"
      };
      doc.text(headingMap[reportType], 14, 20);
      doc.setFontSize(10);
      doc.text(
        `Period: ${startDate ?? "Beginning"} - ${endDate ?? "Current"}`,
        14,
        28
      );

      let y = 36;
      const printRow = (row: ReportRow, depth = 0) => {
        const indent = " ".repeat(depth * 2);
        const line = `${indent}${row.label}`;
        doc.text(line, 14, y);
        if (row.debit !== undefined) {
          doc.text(formatCurrency(row.debit), 120, y);
        }
        if (row.credit !== undefined) {
          doc.text(formatCurrency(row.credit), 150, y);
        }
        if (row.value !== undefined) {
          doc.text(formatCurrency(row.value), 180, y);
        }
        y += 6;
        row.children?.forEach((child) => printRow(child, depth + 1));
      };

      reportRows.forEach((row) => printRow(row));
      doc.save(`${reportType}-report.pdf`);
    } catch (error) {
      showToast({
        title: "Unable to export PDF",
        description: (error as Error).message,
        variant: "error"
      });
    }
  };

  const flatRows = useMemo(() => {
    const items: Array<ReportRow & { depth: number }> = [];
    const visit = (row: ReportRow, depth: number) => {
      items.push({ ...row, depth });
      row.children?.forEach((child) => visit(child, depth + 1));
    };
    reportRows.forEach((row) => visit(row, 0));
    return items;
  }, [reportRows]);

  const totalDebit = flatRows.reduce((sum, row) => sum + (row.debit ?? 0), 0);
  const totalCredit = flatRows.reduce((sum, row) => sum + (row.credit ?? 0), 0);

  return (
    <div className="flex h-full flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-white">
            Financial Reports
          </h2>
          <p className="text-sm text-slate-300/70">
            Generate books of accounts comparable to Tally Prime and export in PDF or CSV.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wide text-slate-200">
          <button
            type="button"
            onClick={downloadPdf}
            className="rounded-full border border-white/10 bg-white/10 px-4 py-2 hover:border-primary-400/60 hover:text-primary-100"
          >
            Export PDF
          </button>
          <button
            type="button"
            onClick={downloadCsv}
            className="rounded-full border border-white/10 bg-white/10 px-4 py-2 hover:border-primary-400/60 hover:text-primary-100"
          >
            Export CSV
          </button>
        </div>
      </header>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-lg">
        <div className="grid gap-4 lg:grid-cols-4">
          <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
            Report Type
            <select
              value={reportType}
              onChange={(event) => setReportType(event.target.value as ReportType)}
              className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
            >
              <option value="profit_loss">Profit &amp; Loss</option>
              <option value="balance_sheet">Balance Sheet</option>
              <option value="trial_balance">Trial Balance</option>
              <option value="ledger">Ledger</option>
              <option value="inventory">Inventory Summary</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
            Start Date
            <input
              type="date"
              value={startDate ?? ""}
              onChange={(event) => setStartDate(event.target.value || undefined)}
              className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
            End Date
            <input
              type="date"
              value={endDate ?? ""}
              onChange={(event) => setEndDate(event.target.value || undefined)}
              className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
            />
          </label>
        </div>

        <div className="mt-6 max-h-[420px] overflow-y-auto rounded-2xl border border-white/10">
          <table className="min-w-full divide-y divide-white/10 text-sm text-slate-100">
            <thead className="bg-slate-900/70 text-xs uppercase tracking-wide text-slate-300/60">
              <tr>
                <th className="px-4 py-3 text-left">Account / Description</th>
                <th className="px-4 py-3 text-right">Debit</th>
                <th className="px-4 py-3 text-right">Credit</th>
                <th className="px-4 py-3 text-right">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {flatRows.map((row) => (
                <tr key={`${row.depth}-${row.label}`} className="hover:bg-white/5">
                  <td className="px-4 py-3 font-medium text-white">
                    <span style={{ paddingLeft: `${row.depth * 16}px` }}>{row.label}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    {row.debit !== undefined ? formatCurrency(row.debit) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    {row.credit !== undefined ? formatCurrency(row.credit) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    {row.value !== undefined ? formatCurrency(row.value) : "—"}
                  </td>
                </tr>
              ))}
              {!flatRows.length ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-12 text-center text-sm text-slate-400"
                  >
                    No data available for the selected period.
                  </td>
                </tr>
              ) : null}
            </tbody>
            {reportType === "trial_balance" ? (
              <tfoot className="bg-slate-900/70 text-xs uppercase tracking-wide text-slate-300/70">
                <tr>
                  <td className="px-4 py-3 text-right font-semibold">Totals</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">
                    {formatCurrency(totalDebit)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">
                    {formatCurrency(totalCredit)}
                  </td>
                  <td className="px-4 py-3" />
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </section>
    </div>
  );
}
