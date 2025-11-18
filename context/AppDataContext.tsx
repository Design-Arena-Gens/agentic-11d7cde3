"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  Account,
  AccountType,
  getDb,
  InventoryItem,
  InventoryStock,
  Invoice,
  InvoiceLine,
  JournalEntry,
  JournalLine,
  Party,
  PartyType,
  UserSettings,
  Warehouse
} from "@/lib/db";
import { useToast } from "@/context/ToastContext";
import { format } from "date-fns";

interface AppDataState {
  accounts: Account[];
  journalEntries: JournalEntry[];
  parties: Party[];
  warehouses: Warehouse[];
  inventoryItems: InventoryItem[];
  inventoryStock: InventoryStock[];
  invoices: Invoice[];
  settings: UserSettings | null;
  isReady: boolean;
}

const INITIAL_STATE: AppDataState = {
  accounts: [],
  journalEntries: [],
  parties: [],
  warehouses: [],
  inventoryItems: [],
  inventoryStock: [],
  invoices: [],
  settings: null,
  isReady: false
};

interface AppDataContextValue extends AppDataState {
  refresh: () => Promise<void>;
  addAccount: (input: Omit<Account, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  updateAccount: (id: string, changes: Partial<Omit<Account, "id">>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  addJournalEntry: (entry: Omit<JournalEntry, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  deleteJournalEntry: (id: string) => Promise<void>;
  upsertParty: (party: Partial<Party> & { type: PartyType }) => Promise<void>;
  deleteParty: (id: string) => Promise<void>;
  upsertWarehouse: (warehouse: Partial<Warehouse>) => Promise<void>;
  deleteWarehouse: (id: string) => Promise<void>;
  upsertInventoryItem: (item: Partial<InventoryItem>) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;
  adjustStock: (itemId: string, warehouseId: string, quantity: number) => Promise<void>;
  createInvoice: (invoice: {
    partyId: string;
    date: string;
    dueDate?: string;
    billingAddress?: string;
    shippingAddress?: string;
    notes?: string;
    currency?: string;
    items: Array<
      Omit<InvoiceLine, "id" | "amount"> & {
        id?: string;
      }
    >;
  }) => Promise<Invoice>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const db = useMemo(() => getDb(), []);
  const [state, setState] = useState<AppDataState>(INITIAL_STATE);

  const loadState = useCallback(async () => {
    const [
      accounts,
      journalEntries,
      parties,
      warehouses,
      inventoryItems,
      inventoryStock,
      invoices,
      settings
    ] = await Promise.all([
      db.accounts.orderBy("name").toArray(),
      db.journalEntries.orderBy("date").reverse().toArray(),
      db.parties.orderBy("name").toArray(),
      db.warehouses.orderBy("name").toArray(),
      db.inventoryItems.orderBy("name").toArray(),
      db.inventoryStock.toArray(),
      db.invoices.orderBy("date").reverse().toArray(),
      db.settings.get("primary")
    ]);

    setState({
      accounts,
      journalEntries,
      parties,
      warehouses,
      inventoryItems,
      inventoryStock,
      invoices,
      settings: settings ?? null,
      isReady: true
    });
  }, [db]);

  const ensureDefaults = useCallback(async () => {
    const hasAccounts = (await db.accounts.count()) > 0;
    if (!hasAccounts) {
      const now = new Date().toISOString();
      const defaultAccounts: Array<[string, AccountType, string?]> = [
        ["Cash", "Assets"],
        ["Bank", "Assets"],
        ["Inventory", "Assets"],
        ["Accounts Receivable", "Assets"],
        ["Accounts Payable", "Liabilities"],
        ["Sales", "Revenue"],
        ["Cost of Goods Sold", "Expenses"],
        ["Operating Expenses", "Expenses"],
        ["Owner's Equity", "Equity"]
      ];
      await db.accounts.bulkAdd(
        defaultAccounts.map(([name, type], index) => ({
          id: crypto.randomUUID(),
          name,
          type,
          code: `${1000 + index}`,
          createdAt: now,
          updatedAt: now,
          isSystem: true
        }))
      );
    }

    const hasWarehouse = (await db.warehouses.count()) > 0;
    if (!hasWarehouse) {
      const now = new Date().toISOString();
      await db.warehouses.add({
        id: crypto.randomUUID(),
        name: "Main Warehouse",
        isPrimary: true,
        createdAt: now,
        updatedAt: now
      });
    }

    const hasSettings = await db.settings.get("primary");
    if (!hasSettings) {
      const now = new Date().toISOString();
      await db.settings.put({
        id: "primary",
        firmName: "YOUREKA by QUAZENTA",
        legalName: "",
        gstin: "",
        email: "",
        phone: "",
        addressLine1: "",
        city: "",
        state: "",
        postalCode: "",
        country: "",
        bankName: "",
        accountNumber: "",
        ifsc: "",
        currency: "INR",
        dateFormat: "yyyy-MM-dd",
        enableTwoFactor: false,
        defaultAccounts: {},
        updatedAt: now
      });
    }
  }, [db]);

  useEffect(() => {
    (async () => {
      await ensureDefaults();
      await loadState();
    })().catch((error) => {
      console.error("Failed to initialize data", error);
      showToast({
        title: "Initialization error",
        description: (error as Error).message,
        variant: "error"
      });
    });
  }, [ensureDefaults, loadState, showToast]);

  const refresh = useCallback(async () => {
    await loadState();
  }, [loadState]);

  const addAccount = useCallback(
    async (input: Omit<Account, "id" | "createdAt" | "updatedAt">) => {
      const now = new Date().toISOString();
      await db.accounts.add({
        ...input,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now
      });
      await refresh();
      showToast({ title: "Account created", variant: "success" });
    },
    [db.accounts, refresh, showToast]
  );

  const updateAccount = useCallback(
    async (id: string, changes: Partial<Omit<Account, "id">>) => {
      await db.accounts.update(id, { ...changes, updatedAt: new Date().toISOString() });
      await refresh();
      showToast({ title: "Account updated", variant: "success" });
    },
    [db.accounts, refresh, showToast]
  );

  const deleteAccount = useCallback(
    async (id: string) => {
      await db.accounts.delete(id);
      await refresh();
      showToast({ title: "Account removed", variant: "info" });
    },
    [db.accounts, refresh, showToast]
  );

  const addJournalEntry = useCallback(
    async (entry: Omit<JournalEntry, "id" | "createdAt" | "updatedAt">) => {
      const totalDebit = entry.lines.reduce((sum, line) => sum + (line.debit ?? 0), 0);
      const totalCredit = entry.lines.reduce((sum, line) => sum + (line.credit ?? 0), 0);
      const roundedDebit = Math.round(totalDebit * 100) / 100;
      const roundedCredit = Math.round(totalCredit * 100) / 100;

      if (Math.abs(roundedDebit - roundedCredit) > 0.01) {
        throw new Error("Journal entry must be balanced.");
      }

      const now = new Date().toISOString();
      await db.journalEntries.add({
        ...entry,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now
      });
      await refresh();
      showToast({ title: "Journal entry recorded", variant: "success" });
    },
    [db.journalEntries, refresh, showToast]
  );

  const deleteJournalEntry = useCallback(
    async (id: string) => {
      await db.journalEntries.delete(id);
      await refresh();
      showToast({ title: "Journal entry removed", variant: "info" });
    },
    [db.journalEntries, refresh, showToast]
  );

  const upsertParty = useCallback(
    async (party: Partial<Party> & { type: PartyType }) => {
      const now = new Date().toISOString();
      if (party.id) {
        await db.parties.put({
          ...party,
          id: party.id,
          createdAt: party.createdAt ?? now,
          updatedAt: now
        } as Party);
        showToast({ title: "Party updated", variant: "success" });
      } else {
        await db.parties.add({
          ...party,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now
        } as Party);
        showToast({ title: "Party added", variant: "success" });
      }
      await refresh();
    },
    [db.parties, refresh, showToast]
  );

  const deleteParty = useCallback(
    async (id: string) => {
      await db.parties.delete(id);
      await refresh();
      showToast({ title: "Party removed", variant: "info" });
    },
    [db.parties, refresh, showToast]
  );

  const upsertWarehouse = useCallback(
    async (warehouse: Partial<Warehouse>) => {
      const now = new Date().toISOString();
      if (warehouse.id) {
        await db.warehouses.put({
          ...warehouse,
          id: warehouse.id,
          createdAt: warehouse.createdAt ?? now,
          updatedAt: now
        } as Warehouse);
        showToast({ title: "Warehouse updated", variant: "success" });
      } else {
        await db.warehouses.add({
          ...warehouse,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now
        } as Warehouse);
        showToast({ title: "Warehouse created", variant: "success" });
      }
      await refresh();
    },
    [db.warehouses, refresh, showToast]
  );

  const deleteWarehouse = useCallback(
    async (id: string) => {
      await db.warehouses.delete(id);
      await refresh();
      showToast({ title: "Warehouse removed", variant: "info" });
    },
    [db.warehouses, refresh, showToast]
  );

  const upsertInventoryItem = useCallback(
    async (item: Partial<InventoryItem>) => {
      const now = new Date().toISOString();
      if (item.id) {
        await db.inventoryItems.put({
          ...item,
          id: item.id,
          createdAt: item.createdAt ?? now,
          updatedAt: now
        } as InventoryItem);
        showToast({ title: "Inventory item updated", variant: "success" });
      } else {
        await db.inventoryItems.add({
          ...item,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now
        } as InventoryItem);
        showToast({ title: "Inventory item added", variant: "success" });
      }
      await refresh();
    },
    [db.inventoryItems, refresh, showToast]
  );

  const deleteInventoryItem = useCallback(
    async (id: string) => {
      await db.inventoryItems.delete(id);
      await refresh();
      showToast({ title: "Inventory item removed", variant: "info" });
    },
    [db.inventoryItems, refresh, showToast]
  );

  const adjustStock = useCallback(
    async (itemId: string, warehouseId: string, quantity: number) => {
      const now = new Date().toISOString();
      const existing = await db.inventoryStock
        .where("[itemId+warehouseId]")
        .equals([itemId, warehouseId])
        .first();

      if (existing) {
        await db.inventoryStock.update(existing.id, {
          quantity,
          updatedAt: now
        });
      } else {
        await db.inventoryStock.add({
          id: crypto.randomUUID(),
          itemId,
          warehouseId,
          quantity,
          updatedAt: now
        });
      }

      await refresh();
      showToast({ title: "Stock level adjusted", variant: "success" });
    },
    [db.inventoryStock, refresh, showToast]
  );

  const postInvoiceJournal = useCallback(
    async (invoice: Invoice) => {
      const receivableAccount =
        state.settings?.defaultAccounts?.receivables ??
        state.accounts.find((account) => account.name === "Accounts Receivable")?.id;
      const salesAccount =
        state.settings?.defaultAccounts?.revenue ??
        state.accounts.find((account) => account.name === "Sales")?.id;
      const taxAccount =
        state.accounts.find((account) => account.name === "Operating Expenses")?.id;
      const inventoryAccount =
        state.settings?.defaultAccounts?.inventory ??
        state.accounts.find((account) => account.name === "Inventory")?.id;
      const cogsAccount =
        state.accounts.find((account) => account.name === "Cost of Goods Sold")?.id;

      if (!receivableAccount || !salesAccount) {
        return;
      }

      const journalLines: JournalLine[] = [
        {
          id: crypto.randomUUID(),
          accountId: receivableAccount,
          debit: invoice.total,
          credit: 0,
          narration: `Invoice ${invoice.number}`
        },
        {
          id: crypto.randomUUID(),
          accountId: salesAccount,
          debit: 0,
          credit: invoice.subtotal - invoice.discountTotal,
          narration: `Revenue for invoice ${invoice.number}`
        }
      ];

      if (invoice.taxTotal > 0 && taxAccount) {
        journalLines.push({
          id: crypto.randomUUID(),
          accountId: taxAccount,
          debit: 0,
          credit: invoice.taxTotal,
          narration: `Taxes for invoice ${invoice.number}`
        });
      }

      if (inventoryAccount && cogsAccount) {
        const costOfGoods = invoice.lines.reduce((total, line) => {
          if (!line.itemId) return total;

          const item = state.inventoryItems.find((inv) => inv.id === line.itemId);
          if (!item) return total;

          return total + item.unitPrice * line.quantity * 0.6;
        }, 0);

        if (costOfGoods > 0) {
          journalLines.push(
            {
              id: crypto.randomUUID(),
              accountId: cogsAccount,
              debit: costOfGoods,
              credit: 0,
              narration: `COGS for invoice ${invoice.number}`
            },
            {
              id: crypto.randomUUID(),
              accountId: inventoryAccount,
              debit: 0,
              credit: costOfGoods,
              narration: `Inventory adjustment for invoice ${invoice.number}`
            }
          );
        }
      }

      await db.journalEntries.add({
        id: crypto.randomUUID(),
        documentNumber: invoice.number,
        date: invoice.date,
        description: `Invoice ${invoice.number}`,
        lines: journalLines,
        linkedInvoiceId: invoice.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    },
    [db.journalEntries, state.accounts, state.inventoryItems, state.settings]
  );

  const deductInvoiceStock = useCallback(
    async (invoice: Invoice) => {
      for (const line of invoice.lines) {
        if (!line.itemId) continue;

        const preferredWarehouseId =
          state.inventoryItems.find((item) => item.id === line.itemId)?.preferredWarehouseId ??
          state.warehouses.find((warehouse) => warehouse.isPrimary)?.id;

        if (!preferredWarehouseId) continue;

        const stockRecord = await db.inventoryStock
          .where("[itemId+warehouseId]")
          .equals([line.itemId, preferredWarehouseId])
          .first();

        const newQuantity = Math.max(
          0,
          (stockRecord?.quantity ?? 0) - line.quantity
        );

        if (stockRecord) {
          await db.inventoryStock.update(stockRecord.id, {
            quantity: newQuantity,
            updatedAt: new Date().toISOString()
          });
        } else {
          await db.inventoryStock.add({
            id: crypto.randomUUID(),
            itemId: line.itemId,
            warehouseId: preferredWarehouseId,
            quantity: newQuantity,
            updatedAt: new Date().toISOString()
          });
        }
      }
    },
    [db.inventoryStock, state.inventoryItems, state.warehouses]
  );

  const createInvoice = useCallback(
    async ({
      partyId,
      date,
      dueDate,
      billingAddress,
      shippingAddress,
      notes,
      currency,
      items
    }: {
      partyId: string;
      date: string;
      dueDate?: string;
      billingAddress?: string;
      shippingAddress?: string;
      notes?: string;
      currency?: string;
      items: Array<
        Omit<InvoiceLine, "id" | "amount"> & {
          id?: string;
        }
      >;
    }) => {
      if (!items.length) {
        throw new Error("Invoice must include at least one line item");
      }

      const computedLines: InvoiceLine[] = items.map((line) => {
        const discountRate = line.discount ?? 0;
        const baseAmount = line.unitPrice * line.quantity;
        const discountedAmount = baseAmount - baseAmount * (discountRate / 100);
        const taxAmount = (line.taxRate ?? 0) > 0 ? discountedAmount * ((line.taxRate ?? 0) / 100) : 0;
        return {
          ...line,
          id: line.id ?? crypto.randomUUID(),
          amount: discountedAmount + taxAmount
        };
      });

      const subtotal = computedLines.reduce(
        (acc, line) => acc + line.unitPrice * line.quantity,
        0
      );
      const discountTotal = computedLines.reduce(
        (acc, line) =>
          acc + line.unitPrice * line.quantity * ((line.discount ?? 0) / 100),
        0
      );
      const taxTotal = computedLines.reduce((acc, line) => {
        const base = line.unitPrice * line.quantity * (1 - (line.discount ?? 0) / 100);
        return acc + base * ((line.taxRate ?? 0) / 100);
      }, 0);
      const total = subtotal - discountTotal + taxTotal;

      const now = new Date().toISOString();
      const sequence = state.invoices.length + 1;
      const autoNumber = `INV-${format(new Date(date || now), "yyyyMMdd")}-${sequence
        .toString()
        .padStart(4, "0")}`;

      const invoice: Invoice = {
        id: crypto.randomUUID(),
        number: autoNumber,
        partyId,
        date,
        dueDate,
        billingAddress,
        shippingAddress,
        notes,
        currency: currency ?? state.settings?.currency ?? "INR",
        status: "issued",
        lines: computedLines,
        subtotal,
        discountTotal,
        taxTotal,
        total,
        createdAt: now,
        updatedAt: now
      };

      await db.transaction("rw", db.invoices, db.journalEntries, db.inventoryStock, async () => {
        await db.invoices.add(invoice);
        await postInvoiceJournal(invoice);
        await deductInvoiceStock(invoice);
      });

      await refresh();
      showToast({
        title: "Invoice created",
        description: `Invoice ${invoice.number} issued successfully.`,
        variant: "success"
      });

      return invoice;
    },
    [
      db,
      deductInvoiceStock,
      postInvoiceJournal,
      refresh,
      showToast,
      state.invoices.length,
      state.settings?.currency
    ]
  );

  const updateSettings = useCallback(
    async (settings: Partial<UserSettings>) => {
      const now = new Date().toISOString();
      const existing = await db.settings.get("primary");
      await db.settings.put({
        ...existing,
        ...settings,
        id: "primary",
        updatedAt: now
      } as UserSettings);
      await refresh();
      showToast({ title: "Settings saved", variant: "success" });
    },
    [db.settings, refresh, showToast]
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      ...state,
      refresh,
      addAccount,
      updateAccount,
      deleteAccount,
      addJournalEntry,
      deleteJournalEntry,
      upsertParty,
      deleteParty,
      upsertWarehouse,
      deleteWarehouse,
      upsertInventoryItem,
      deleteInventoryItem,
      adjustStock,
      createInvoice,
      updateSettings
    }),
    [
      state,
      refresh,
      addAccount,
      updateAccount,
      deleteAccount,
      addJournalEntry,
      deleteJournalEntry,
      upsertParty,
      deleteParty,
      upsertWarehouse,
      deleteWarehouse,
      upsertInventoryItem,
      deleteInventoryItem,
      adjustStock,
      createInvoice,
      updateSettings
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error("useAppData must be used within AppDataProvider");
  }
  return ctx;
}
