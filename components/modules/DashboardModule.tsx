"use client";

import { useMemo } from "react";

import { useAppData } from "@/context/AppDataContext";
import type { Account } from "@/lib/db";
import { ensureChartsRegistered } from "@/lib/chart";
import { Bar, Line, Pie } from "react-chartjs-2";
import { format, parseISO } from "date-fns";
import clsx from "clsx";

ensureChartsRegistered();

const CARD_STYLES = [
  "from-primary-500/30 to-primary-400/10 border-primary-500/40 shadow-primary-900/40",
  "from-success-500/30 to-success-400/10 border-success-500/40 shadow-success-900/40",
  "from-red-500/30 to-red-400/10 border-red-500/40 shadow-red-900/40",
  "from-slate-500/30 to-slate-400/10 border-slate-500/40 shadow-slate-900/40"
];

export function DashboardModule() {
  const {
    invoices,
    accounts,
    journalEntries,
    parties,
    inventoryItems,
    inventoryStock
  } = useAppData();

  const summary = useMemo(() => {
    const revenue = invoices.reduce((sum, invoice) => sum + invoice.total, 0);
    const expenseAccountIds = new Set(
      accounts.filter((account) => account.type === "Expenses").map((account) => account.id)
    );

    const expenses = journalEntries.reduce((sum, entry) => {
      const expenseLines = entry.lines.filter(
        (line) => expenseAccountIds.has(line.accountId) && line.debit > 0
      );
      return (
        sum +
        expenseLines.reduce((subTotal, line) => subTotal + line.debit - line.credit, 0)
      );
    }, 0);

    const receivablesAccount = accounts.find((account) => account.name === "Accounts Receivable");
    const payablesAccount = accounts.find((account) => account.name === "Accounts Payable");

    const receivables = journalEntries.reduce((sum, entry) => {
      const lines = entry.lines.filter((line) => line.accountId === (receivablesAccount?.id ?? ""));
      return sum + lines.reduce((acc, line) => acc + line.debit - line.credit, 0);
    }, 0);

    const payables = journalEntries.reduce((sum, entry) => {
      const lines = entry.lines.filter((line) => line.accountId === (payablesAccount?.id ?? ""));
      return sum + lines.reduce((acc, line) => acc + line.credit - line.debit, 0);
    }, 0);

    const inventoryValue = inventoryItems.reduce((sum, item) => {
      const quantity = inventoryStock
        .filter((stock) => stock.itemId === item.id)
        .reduce((acc, stock) => acc + stock.quantity, 0);
      return sum + quantity * item.unitPrice;
    }, 0);

    return {
      revenue,
      expenses,
      profit: revenue - expenses,
      receivables,
      payables,
      inventoryValue
    };
  }, [accounts, inventoryItems, inventoryStock, invoices, journalEntries]);

  const trendData = useMemo(() => {
    const monthlyRevenue = new Map<string, number>();
    const monthlyExpenses = new Map<string, number>();

    invoices.forEach((invoice) => {
      const monthKey = format(parseISO(invoice.date), "yyyy-MM");
      monthlyRevenue.set(monthKey, (monthlyRevenue.get(monthKey) ?? 0) + invoice.total);
    });

    journalEntries.forEach((entry) => {
      const monthKey = format(parseISO(entry.date), "yyyy-MM");
      entry.lines.forEach((line) => {
        const account = accounts.find((acc) => acc.id === line.accountId);
        if (account?.type === "Expenses") {
          monthlyExpenses.set(monthKey, (monthlyExpenses.get(monthKey) ?? 0) + line.debit);
        }
      });
    });

    const months = Array.from(
      new Set([...monthlyRevenue.keys(), ...monthlyExpenses.keys()])
    ).sort();

    return {
      labels: months.map((month) => format(parseISO(`${month}-01`), "MMM yyyy")),
      datasets: [
        {
          label: "Revenue",
          data: months.map((month) => monthlyRevenue.get(month) ?? 0),
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56, 189, 248, 0.2)",
          tension: 0.4,
          fill: true
        },
        {
          label: "Expenses",
          data: months.map((month) => monthlyExpenses.get(month) ?? 0),
          borderColor: "#f97316",
          backgroundColor: "rgba(249, 115, 22, 0.2)",
          tension: 0.4,
          fill: true
        }
      ]
    };
  }, [accounts, invoices, journalEntries]);

  const partyImpact = useMemo(() => {
    const totals = new Map<string, number>();
    invoices.forEach((invoice) => {
      totals.set(invoice.partyId, (totals.get(invoice.partyId) ?? 0) + invoice.total);
    });
    const sorted = Array.from(totals.entries())
      .map(([partyId, value]) => ({
        party: parties.find((party) => party.id === partyId)?.name ?? "Unknown",
        value
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return {
      labels: sorted.map((item) => item.party),
      datasets: [
        {
          label: "Revenue by Party",
          data: sorted.map((item) => item.value),
          backgroundColor: ["#38bdf8", "#34d399", "#f97316", "#a855f7", "#facc15"]
        }
      ]
    };
  }, [invoices, parties]);

  const accountMix = useMemo(() => {
    const totals = accounts.reduce(
      (acc, account) => {
        acc[account.type] = (acc[account.type] ?? 0) + 1;
        return acc;
      },
      {} as Record<Account["type"], number>
    );

    const labels = Object.keys(totals) as Account["type"][];
    return {
      labels,
      datasets: [
        {
          data: labels.map((label) => totals[label]),
          backgroundColor: ["#38bdf8", "#34d399", "#f97316", "#a855f7", "#ef4444"]
        }
      ]
    };
  }, [accounts]);

  const cards = [
    {
      title: "Total Revenue",
      value: summary.revenue,
      helper: "Issued invoices",
      positive: true
    },
    {
      title: "Total Expenses",
      value: summary.expenses,
      helper: "Journalized expenses",
      positive: false
    },
    {
      title: "Net Profit",
      value: summary.profit,
      helper: "Revenue minus expenses",
      positive: summary.profit >= 0
    },
    {
      title: "Inventory Value",
      value: summary.inventoryValue,
      helper: "Current stock valuation",
      positive: true
    }
  ];

  return (
    <div className="flex h-full flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-white">
          Financial Pulse
        </h1>
        <p className="text-sm text-slate-300/80">
          Monitor YOUREKA&apos;s key performance indicators and drill into operational insights.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, index) => (
          <article
            key={card.title}
            className={clsx(
              "relative overflow-hidden rounded-2xl border p-5 shadow-xl backdrop-blur-xl transition hover:-translate-y-1",
              "bg-gradient-to-br",
              CARD_STYLES[index % CARD_STYLES.length]
            )}
          >
            <p className="text-sm text-slate-100/70">{card.title}</p>
            <p className="mt-3 font-heading text-2xl font-semibold tracking-tight text-white">
              ₹{card.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
            <p
              className={clsx(
                "mt-2 text-xs font-semibold uppercase tracking-wide",
                card.positive ? "text-success-200" : "text-red-200"
              )}
            >
              {card.helper}
            </p>
          </article>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="col-span-1 xl:col-span-2 rounded-3xl border border-white/5 bg-white/5 p-6 shadow-lg backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-heading text-lg font-semibold text-white">
                Revenue vs Expenses
              </h2>
              <p className="text-xs text-slate-300/70">
                Trend overview of financial performance across months.
              </p>
            </div>
          </div>
          <div className="mt-6">
            <Line
              data={trendData}
              options={{
                responsive: true,
                plugins: {
                  legend: { labels: { color: "#cbd5f5" } }
                },
                scales: {
                  x: {
                    ticks: { color: "#cbd5f5" },
                    grid: { color: "rgba(148, 163, 184, 0.2)" }
                  },
                  y: {
                    ticks: { color: "#cbd5f5" },
                    grid: { color: "rgba(148, 163, 184, 0.2)" }
                  }
                }
              }}
            />
          </div>
        </div>

        <div className="rounded-3xl border border-white/5 bg-white/5 p-6 shadow-lg backdrop-blur-xl">
          <h2 className="font-heading text-lg font-semibold text-white">
            Receivables vs Payables
          </h2>
          <div className="mt-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300/80">Receivables</span>
              <span className="font-semibold text-primary-200">
                ₹{summary.receivables.toLocaleString(undefined, {
                  maximumFractionDigits: 2
                })}
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-primary-400"
                style={{
                  width: `${Math.min(
                    100,
                    summary.receivables === 0
                      ? 0
                      : (summary.receivables /
                          (summary.receivables + summary.payables || 1)) *
                        100
                  )}%`
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300/80">Payables</span>
              <span className="font-semibold text-red-200">
                ₹{summary.payables.toLocaleString(undefined, {
                  maximumFractionDigits: 2
                })}
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-red-400"
                style={{
                  width: `${Math.min(
                    100,
                    summary.payables === 0
                      ? 0
                      : (summary.payables /
                          (summary.receivables + summary.payables || 1)) *
                        100
                  )}%`
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-white/5 bg-white/5 p-6 shadow-lg backdrop-blur-xl">
          <h2 className="font-heading text-lg font-semibold text-white">
            Top Performing Parties
          </h2>
          <div className="mt-6">
            <Bar
              data={partyImpact}
              options={{
                responsive: true,
                plugins: {
                  legend: { display: false }
                },
                scales: {
                  x: {
                    ticks: { color: "#cbd5f5" },
                    grid: { display: false }
                  },
                  y: {
                    ticks: { color: "#cbd5f5" },
                    grid: { color: "rgba(148, 163, 184, 0.2)" }
                  }
                }
              }}
            />
          </div>
        </div>
        <div className="rounded-3xl border border-white/5 bg-white/5 p-6 shadow-lg backdrop-blur-xl">
          <h2 className="font-heading text-lg font-semibold text-white">
            Account Mix
          </h2>
          <div className="mt-6">
            <Pie
              data={accountMix}
              options={{
                plugins: {
                  legend: {
                    position: "bottom",
                    labels: { color: "#cbd5f5" }
                  }
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
