"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  ArrowDownTrayIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon
} from "@heroicons/react/24/outline";

import { useAppData } from "@/context/AppDataContext";
import type { AccountType, JournalLine } from "@/lib/db";
import { useToast } from "@/context/ToastContext";

interface JournalFilters {
  query: string;
  accountId: string;
  startDate?: string;
  endDate?: string;
}

const EMPTY_LINE: JournalLine = {
  id: "",
  accountId: "",
  debit: 0,
  credit: 0
};

export function JournalModule() {
  const {
    accounts,
    journalEntries,
    addJournalEntry,
    deleteJournalEntry,
    addAccount,
    updateAccount,
    deleteAccount
  } = useAppData();
  const { showToast } = useToast();

  const [filters, setFilters] = useState<JournalFilters>({ query: "", accountId: "" });
  const [entryDate, setEntryDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<JournalLine[]>([
    { ...EMPTY_LINE, id: crypto.randomUUID() },
    { ...EMPTY_LINE, id: crypto.randomUUID() }
  ]);
  const [accountForm, setAccountForm] = useState<{
    name: string;
    type: AccountType;
    code: string;
    description?: string;
  }>({
    name: "",
    type: "Assets",
    code: ""
  });
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    return journalEntries
      .filter((entry) => {
        if (filters.accountId) {
          const containsAccount = entry.lines.some(
            (line) => line.accountId === filters.accountId
          );
          if (!containsAccount) return false;
        }

        if (filters.query) {
          const queryLower = filters.query.toLowerCase();
          const matches =
            entry.description.toLowerCase().includes(queryLower) ||
            entry.lines.some((line) => {
              const accountName =
                accounts.find((account) => account.id === line.accountId)?.name ?? "";
              return accountName.toLowerCase().includes(queryLower);
            });
          if (!matches) return false;
        }

        if (filters.startDate && entry.date < filters.startDate) return false;
        if (filters.endDate && entry.date > filters.endDate) return false;
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [accounts, filters.accountId, filters.endDate, filters.query, filters.startDate, journalEntries]);

  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => ({
        debit: acc.debit + (line.debit ?? 0),
        credit: acc.credit + (line.credit ?? 0)
      }),
      { debit: 0, credit: 0 }
    );
  }, [lines]);

  const balanced = Math.abs(totals.debit - totals.credit) < 0.01 && totals.debit > 0;

  const handleAddLine = () => {
    setLines((prev) => [...prev, { ...EMPTY_LINE, id: crypto.randomUUID() }]);
  };

  const handleLineChange = (id: string, changes: Partial<JournalLine>) => {
    setLines((prev) =>
      prev.map((line) => (line.id === id ? { ...line, ...changes } : line))
    );
  };

  const handleRemoveLine = (id: string) => {
    setLines((prev) => prev.filter((line) => line.id !== id));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validLines = lines.filter(
      (line) =>
        line.accountId &&
        (line.debit > 0 || line.credit > 0) &&
        !(line.debit > 0 && line.credit > 0)
    );

    if (!validLines.length) {
      showToast({
        title: "Validation error",
        description: "Add at least one debit or credit line.",
        variant: "error"
      });
      return;
    }

    if (!balanced) {
      showToast({
        title: "Entry not balanced",
        description: "Debits and credits must balance before posting.",
        variant: "error"
      });
      return;
    }

    try {
      await addJournalEntry({
        date: entryDate,
        description,
        lines: validLines.map((line) => ({
          ...line,
          debit: Number(line.debit.toFixed(2)),
          credit: Number(line.credit.toFixed(2))
        }))
      });
      setDescription("");
      setLines([
        { ...EMPTY_LINE, id: crypto.randomUUID() },
        { ...EMPTY_LINE, id: crypto.randomUUID() }
      ]);
      showToast({
        title: "Journal entry posted",
        variant: "success"
      });
    } catch (error) {
      showToast({
        title: "Failed to post entry",
        description: (error as Error).message,
        variant: "error"
      });
    }
  };

  const handleAccountSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!accountForm.name.trim()) {
      showToast({
        title: "Account name required",
        variant: "error"
      });
      return;
    }

    if (editingAccountId) {
      await updateAccount(editingAccountId, {
        name: accountForm.name,
        type: accountForm.type,
        code: accountForm.code,
        description: accountForm.description
      });
      showToast({ title: "Account updated", variant: "success" });
    } else {
      await addAccount({
        name: accountForm.name,
        type: accountForm.type,
        code: accountForm.code,
        description: accountForm.description,
        isSystem: false
      });
    }

    setAccountForm({ name: "", type: "Assets", code: "" });
    setEditingAccountId(null);
  };

  const startEditAccount = (accountId: string) => {
    const target = accounts.find((account) => account.id === accountId);
    if (!target) return;
    setAccountForm({
      name: target.name,
      type: target.type,
      code: target.code ?? "",
      description: target.description
    });
    setEditingAccountId(accountId);
  };

  const resetAccountForm = () => {
    setAccountForm({ name: "", type: "Assets", code: "" });
    setEditingAccountId(null);
  };

  return (
    <div className="grid h-full gap-6 lg:grid-cols-[1.2fr,1fr]">
      <section className="flex h-full flex-col">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-semibold text-white">Journal</h2>
            <p className="text-sm text-slate-300/75">
              Capture balanced debit and credit transactions with precision.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              placeholder="Search description or account"
              value={filters.query}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, query: event.target.value }))
              }
              className="rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
            />
            <select
              value={filters.accountId}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, accountId: event.target.value }))
              }
              className="rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
            >
              <option value="">All accounts</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-300/60">
                From
                <input
                  type="date"
                  value={filters.startDate ?? ""}
                  onChange={(event) =>
                    setFilters((prev) => ({
                      ...prev,
                      startDate: event.target.value || undefined
                    }))
                  }
                  className="rounded-lg border border-white/10 bg-white/10 px-2 py-1 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300/60">
                To
                <input
                  type="date"
                  value={filters.endDate ?? ""}
                  onChange={(event) =>
                    setFilters((prev) => ({
                      ...prev,
                      endDate: event.target.value || undefined
                    }))
                  }
                  className="rounded-lg border border-white/10 bg-white/10 px-2 py-1 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                />
              </label>
            </div>
          </div>
        </header>

        <div className="mt-6 flex-1 overflow-hidden rounded-3xl border border-white/5 bg-slate-900/40">
          <div className="max-h-[520px] overflow-auto scrollbar-thin">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wide text-slate-300/80">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Description</th>
                  <th className="px-4 py-3 text-left">Account</th>
                  <th className="px-4 py-3 text-right">Debit</th>
                  <th className="px-4 py-3 text-right">Credit</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-slate-100/90">
                {filteredEntries.map((entry) =>
                  entry.lines.map((line, index) => (
                    <tr key={`${entry.id}-${line.id}`} className="hover:bg-white/5">
                      {index === 0 && (
                        <>
                          <td className="px-4 py-3 align-top" rowSpan={entry.lines.length}>
                            {format(parseISO(entry.date), "dd MMM yyyy")}
                          </td>
                          <td className="px-4 py-3 align-top" rowSpan={entry.lines.length}>
                            <div className="flex flex-col gap-1">
                              <span className="font-medium text-white">{entry.description}</span>
                              {entry.documentNumber ? (
                                <span className="text-xs uppercase tracking-wide text-slate-300/60">
                                  Ref: {entry.documentNumber}
                                </span>
                              ) : null}
                            </div>
                          </td>
                        </>
                      )}
                      <td className="px-4 py-3">
                        {accounts.find((account) => account.id === line.accountId)?.name ??
                          "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono">
                        {line.debit > 0 ? line.debit.toFixed(2) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono">
                        {line.credit > 0 ? line.credit.toFixed(2) : "—"}
                      </td>
                      {index === 0 && (
                        <td className="px-4 py-3 text-center align-top" rowSpan={entry.lines.length}>
                          <button
                            type="button"
                            onClick={() => deleteJournalEntry(entry.id)}
                            className="inline-flex items-center justify-center gap-1 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-slate-200 hover:border-red-400/50 hover:text-red-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400/40"
                          >
                            <TrashIcon className="h-4 w-4" aria-hidden />
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}

                {!filteredEntries.length ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">
                      No journal entries recorded yet. Post your first transaction using the
                      form on the right.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="flex h-full flex-col rounded-3xl border border-white/5 bg-white/5 p-6 shadow-lg">
        <header>
          <h2 className="font-heading text-xl font-semibold text-white">
            New Journal Entry
          </h2>
          <p className="text-xs text-slate-300/70">
            Use smart account lookup and automatic balancing validation.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-1 flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
              Entry Date
              <input
                required
                type="date"
                value={entryDate}
                onChange={(event) => setEntryDate(event.target.value)}
                className="rounded-lg border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-slate-100 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
              Reference
              <input
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Narration / Reference"
                className="rounded-lg border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
              />
            </label>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10">
            <div className="max-h-[320px] overflow-y-auto scrollbar-thin">
              <table className="min-w-full divide-y divide-white/10 text-sm">
                <thead className="bg-slate-900/60 text-xs uppercase tracking-wide text-slate-300/70">
                  <tr>
                    <th className="px-3 py-3 text-left">Account</th>
                    <th className="px-3 py-3 text-right">Debit</th>
                    <th className="px-3 py-3 text-right">Credit</th>
                    <th className="px-3 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 bg-slate-950/30 text-slate-100">
                  {lines.map((line) => (
                    <tr key={line.id}>
                      <td className="px-3 py-3">
                        <select
                          required
                          value={line.accountId}
                          onChange={(event) =>
                            handleLineChange(line.id, { accountId: event.target.value })
                          }
                          className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-2 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                        >
                          <option value="">Select account</option>
                          {accounts.map((account) => (
                            <option key={account.id} value={account.id}>
                              {account.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={line.debit}
                          onChange={(event) =>
                            handleLineChange(line.id, {
                              debit: Number(event.target.value),
                              credit: 0
                            })
                          }
                          className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-2 py-2 text-right font-mono text-sm text-slate-100 focus:border-success-400 focus:outline-none focus:ring-2 focus:ring-success-400/40"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={line.credit}
                          onChange={(event) =>
                            handleLineChange(line.id, {
                              credit: Number(event.target.value),
                              debit: 0
                            })
                          }
                          className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-2 py-2 text-right font-mono text-sm text-slate-100 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-400/40"
                        />
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(line.id)}
                          className="inline-flex items-center rounded-full border border-white/5 bg-white/10 p-2 text-white transition hover:border-red-400/50 hover:text-red-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400/40"
                          aria-label="Remove line"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between bg-slate-900/60 px-4 py-3 text-sm">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="inline-flex items-center gap-2 rounded-full bg-primary-500/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-primary-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/40"
                >
                  <PlusIcon className="h-3.5 w-3.5" aria-hidden />
                  Add Line
                </button>
              </div>
              <div className="flex items-center gap-6 font-mono text-xs text-slate-200">
                <span>Debit: {totals.debit.toFixed(2)}</span>
                <span>Credit: {totals.credit.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-4">
            <div
              className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wide ${
                balanced
                  ? "bg-success-500/20 text-success-200"
                  : "bg-red-500/20 text-red-200"
              }`}
            >
              {balanced ? "Balanced entry" : "Entry out of balance"}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200 transition hover:border-white/30 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              >
                <ArrowDownTrayIcon className="h-4 w-4" aria-hidden />
                Import template
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-success-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-success-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-success-400/40 disabled:cursor-not-allowed disabled:bg-success-500/40"
                disabled={!balanced}
              >
                Post Entry
              </button>
            </div>
          </div>
        </form>

        <div className="mt-8 rounded-2xl border border-white/10 bg-slate-900/40 p-4">
          <header className="flex items-center justify-between">
            <div>
              <h3 className="font-heading text-lg font-semibold text-white">
                Chart of Accounts
              </h3>
              <p className="text-xs text-slate-300/70">
                Add, edit, or deactivate ledgers to keep records aligned with accounting standards.
              </p>
            </div>
            {editingAccountId ? (
              <button
                type="button"
                onClick={resetAccountForm}
                className="rounded-full border border-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-200 hover:border-white/30 hover:text-white"
              >
                Cancel Edit
              </button>
            ) : null}
          </header>

          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={handleAccountSubmit}
          >
            <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
              Account Name
              <input
                required
                value={accountForm.name}
                onChange={(event) =>
                  setAccountForm((prev) => ({ ...prev, name: event.target.value }))
                }
                className="rounded-lg border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
              Account Type
              <select
                value={accountForm.type}
                onChange={(event) =>
                  setAccountForm((prev) => ({
                    ...prev,
                    type: event.target.value as AccountType
                  }))
                }
                className="rounded-lg border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
              >
                <option value="Assets">Assets</option>
                <option value="Liabilities">Liabilities</option>
                <option value="Equity">Equity</option>
                <option value="Revenue">Revenue</option>
                <option value="Expenses">Expenses</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
              Account Code
              <input
                value={accountForm.code}
                onChange={(event) =>
                  setAccountForm((prev) => ({ ...prev, code: event.target.value }))
                }
                className="rounded-lg border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
              Description
              <input
                value={accountForm.description ?? ""}
                onChange={(event) =>
                  setAccountForm((prev) => ({
                    ...prev,
                    description: event.target.value
                  }))
                }
                className="rounded-lg border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
              />
            </label>
            <div className="col-span-full flex justify-end gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-primary-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-primary-400"
              >
                <PlusIcon className="h-4 w-4" aria-hidden />
                {editingAccountId ? "Update Account" : "Add Account"}
              </button>
            </div>
          </form>

          <div className="mt-4 max-h-48 overflow-y-auto rounded-xl border border-white/10">
            <table className="min-w-full divide-y divide-white/10 text-xs text-slate-100">
              <thead className="sticky top-0 bg-slate-900/80 text-[10px] uppercase tracking-wide text-slate-300/60">
                <tr>
                  <th className="px-3 py-2 text-left">Name</th>
                  <th className="px-3 py-2 text-left">Type</th>
                  <th className="px-3 py-2 text-left">Code</th>
                  <th className="px-3 py-2 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {accounts.map((account) => (
                  <tr key={account.id}>
                    <td className="px-3 py-2">{account.name}</td>
                    <td className="px-3 py-2">{account.type}</td>
                    <td className="px-3 py-2 font-mono text-xs">{account.code ?? "—"}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 hover:border-primary-400/60 hover:text-primary-100"
                          onClick={() => startEditAccount(account.id)}
                        >
                          <PencilSquareIcon className="h-4 w-4" aria-hidden />
                          Edit
                        </button>
                        {!account.isSystem ? (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 hover:border-red-400/60 hover:text-red-200"
                            onClick={() => deleteAccount(account.id)}
                          >
                            <TrashIcon className="h-4 w-4" aria-hidden />
                            Delete
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
