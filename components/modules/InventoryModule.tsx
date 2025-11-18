"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { Dialog, Transition } from "@headlessui/react";
import {
  ArrowPathIcon,
  BuildingOfficeIcon,
  CubeIcon,
  ExclamationTriangleIcon,
  PlusIcon,
  TruckIcon
} from "@heroicons/react/24/outline";

import { useAppData } from "@/context/AppDataContext";
import type { InventoryItem, Warehouse } from "@/lib/db";
import { useToast } from "@/context/ToastContext";

interface ItemFormState extends Partial<InventoryItem> {}
interface WarehouseFormState extends Partial<Warehouse> {}

function InventoryModal({
  open,
  onClose,
  initialItem
}: {
  open: boolean;
  onClose: () => void;
  initialItem?: ItemFormState;
}) {
  const { upsertInventoryItem, warehouses } = useAppData();
  const [form, setForm] = useState<ItemFormState>({
    sku: "",
    name: "",
    unitPrice: 0,
    taxable: true,
    taxRate: 18,
    reorderPoint: 10
  });

  useEffect(() => {
    setForm(
      initialItem ?? {
        sku: "",
        name: "",
        unitPrice: 0,
        taxable: true,
        taxRate: 18,
        reorderPoint: 10
      }
    );
  }, [initialItem, open]);

  return (
    <Transition appear show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-40">
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="opacity-0 translate-y-6"
              enterTo="opacity-100 translate-y-0"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 translate-y-0"
              leaveTo="opacity-0 translate-y-6"
            >
              <Dialog.Panel className="w-full max-w-2xl rounded-3xl border border-white/10 bg-slate-900/95 p-6 shadow-2xl">
                <Dialog.Title className="font-heading text-2xl font-semibold text-white">
                  {form.id ? "Update Inventory Item" : "Add Inventory Item"}
                </Dialog.Title>
                <p className="mt-1 text-sm text-slate-300/70">
                  Manage SKUs, pricing, taxation, and warehouse preferences.
                </p>
                <form
                  className="mt-6 grid gap-4 sm:grid-cols-2"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    await upsertInventoryItem({
                      ...form,
                      unitPrice: Number(form.unitPrice ?? 0),
                      taxRate: Number(form.taxRate ?? 0),
                      reorderPoint: Number(form.reorderPoint ?? 0)
                    } as InventoryItem);
                    onClose();
                  }}
                >
                  <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    SKU
                    <input
                      required
                      value={form.sku ?? ""}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, sku: event.target.value }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    Item Name
                    <input
                      required
                      value={form.name ?? ""}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, name: event.target.value }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                  <label className="col-span-full flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    Description
                    <textarea
                      rows={3}
                      value={form.description ?? ""}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, description: event.target.value }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    Unit Price (₹)
                    <input
                      required
                      type="number"
                      min={0}
                      step="0.01"
                      value={form.unitPrice ?? 0}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          unitPrice: Number(event.target.value)
                        }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    Reorder Point
                    <input
                      type="number"
                      min={0}
                      value={form.reorderPoint ?? 0}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          reorderPoint: Number(event.target.value)
                        }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    Preferred Warehouse
                    <select
                      value={form.preferredWarehouseId ?? ""}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          preferredWarehouseId: event.target.value || undefined
                        }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    >
                      <option value="">Auto assign</option>
                      {warehouses.map((warehouse) => (
                        <option key={warehouse.id} value={warehouse.id}>
                          {warehouse.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300/60">
                    Taxable?
                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100">
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          checked={form.taxable !== false}
                          onChange={() => setForm((prev) => ({ ...prev, taxable: true }))}
                        />
                        <span>Yes</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          checked={form.taxable === false}
                          onChange={() => setForm((prev) => ({ ...prev, taxable: false }))}
                        />
                        <span>No</span>
                      </label>
                    </div>
                  </label>
                  {form.taxable !== false ? (
                    <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                      Tax Rate (%)
                      <input
                        type="number"
                        min={0}
                        value={form.taxRate ?? 18}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            taxRate: Number(event.target.value)
                          }))
                        }
                        className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                      />
                    </label>
                  ) : null}

                  <div className="col-span-full mt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200 hover:border-white/40"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-full bg-success-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-success-400"
                    >
                      {form.id ? "Save Changes" : "Create Item"}
                    </button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}

function WarehouseModal({
  open,
  onClose,
  initialWarehouse
}: {
  open: boolean;
  onClose: () => void;
  initialWarehouse?: WarehouseFormState;
}) {
  const { upsertWarehouse } = useAppData();
  const [form, setForm] = useState<WarehouseFormState>({
    name: "",
    description: "",
    location: ""
  });

  useEffect(() => {
    setForm(
      initialWarehouse ?? {
        name: "",
        description: "",
        location: ""
      }
    );
  }, [initialWarehouse, open]);

  return (
    <Transition appear show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-40">
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="opacity-0 translate-y-6"
              enterTo="opacity-100 translate-y-0"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 translate-y-0"
              leaveTo="opacity-0 translate-y-6"
            >
              <Dialog.Panel className="w-full max-w-xl rounded-3xl border border-white/10 bg-slate-900/95 p-6 shadow-2xl">
                <Dialog.Title className="font-heading text-2xl font-semibold text-white">
                  {form.id ? "Update Warehouse" : "Add Warehouse"}
                </Dialog.Title>
                <form
                  className="mt-6 flex flex-col gap-4"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    await upsertWarehouse(form as Warehouse);
                    onClose();
                  }}
                >
                  <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    Warehouse Name
                    <input
                      required
                      value={form.name ?? ""}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, name: event.target.value }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    Location
                    <input
                      value={form.location ?? ""}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, location: event.target.value }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    Description
                    <textarea
                      rows={3}
                      value={form.description ?? ""}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, description: event.target.value }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200 hover:border-white/40"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-full bg-primary-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-primary-400"
                    >
                      {form.id ? "Save Changes" : "Create Warehouse"}
                    </button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}

export function InventoryModule() {
  const {
    inventoryItems,
    inventoryStock,
    warehouses,
    deleteInventoryItem,
    deleteWarehouse,
    adjustStock
  } = useAppData();
  const { showToast } = useToast();
  const [isItemModalOpen, setItemModalOpen] = useState(false);
  const [isWarehouseModalOpen, setWarehouseModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ItemFormState | undefined>(undefined);
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseFormState | undefined>(
    undefined
  );
  const [activeView, setActiveView] = useState<"items" | "warehouses">("items");

  const itemInsights = useMemo(() => {
    return inventoryItems.map((item) => {
      const levels = inventoryStock.filter((stock) => stock.itemId === item.id);
      const quantity = levels.reduce((sum, stock) => sum + stock.quantity, 0);
      const warehousesInfo = levels.map((stock) => ({
        warehouseId: stock.warehouseId,
        quantity: stock.quantity
      }));
      const reorderAlert =
        typeof item.reorderPoint === "number" && quantity <= item.reorderPoint;
      return {
        item,
        quantity,
        valuation: quantity * (item.unitPrice ?? 0),
        warehousesInfo,
        reorderAlert
      };
    });
  }, [inventoryItems, inventoryStock]);

  const lowStockItems = itemInsights.filter((insight) => insight.reorderAlert);

  return (
    <div className="flex h-full flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-white">Inventory Control</h2>
          <p className="text-sm text-slate-300/70">
            Track warehouses, reorder levels, and stock positions in real time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedWarehouse(undefined);
              setWarehouseModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200 hover:border-primary-400/60 hover:text-primary-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/40"
          >
            <BuildingOfficeIcon className="h-4 w-4" aria-hidden />
            Add Warehouse
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedItem(undefined);
              setItemModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-primary-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-primary-400"
          >
            <PlusIcon className="h-4 w-4" aria-hidden />
            Add Item
          </button>
        </div>
      </header>

      {lowStockItems.length ? (
        <section className="rounded-3xl border border-yellow-400/40 bg-yellow-400/10 p-4 backdrop-blur">
          <div className="flex items-center gap-3 text-yellow-200">
            <ExclamationTriangleIcon className="h-6 w-6" aria-hidden />
            <div>
              <p className="text-sm font-semibold uppercase">
                Stock Alerts ({lowStockItems.length})
              </p>
              <div className="mt-2 grid gap-2 text-xs text-yellow-100 sm:grid-cols-2">
                {lowStockItems.map(({ item, quantity }) => (
                  <div key={item.id} className="flex justify-between">
                    <span>
                      {item.name} ({item.sku})
                    </span>
                    <span>
                      {quantity} / Reorder {item.reorderPoint ?? "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <div className="flex items-center gap-3 rounded-full border border-white/10 bg-white/10 p-1 text-xs font-semibold uppercase tracking-wide text-slate-300/80">
        <button
          type="button"
          className={`flex-1 rounded-full px-4 py-2 transition ${
            activeView === "items" ? "bg-primary-500 text-white" : "hover:text-white"
          }`}
          onClick={() => setActiveView("items")}
        >
          Items
        </button>
        <button
          type="button"
          className={`flex-1 rounded-full px-4 py-2 transition ${
            activeView === "warehouses" ? "bg-primary-500 text-white" : "hover:text-white"
          }`}
          onClick={() => setActiveView("warehouses")}
        >
          Warehouses
        </button>
      </div>

      {activeView === "items" ? (
        <section className="flex-1 overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-lg">
          <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-primary-200">
                Inventory Matrix
              </h3>
              <p className="text-xs text-slate-300/70">
                {itemInsights.length} SKUs across {warehouses.length} warehouse(s)
              </p>
            </div>
          </div>

          <div className="max-h-[420px] overflow-y-auto scrollbar-thin">
            <table className="min-w-full divide-y divide-white/10 text-sm text-slate-100">
              <thead className="sticky top-0 bg-slate-900/80 text-xs uppercase tracking-wide text-slate-300/60 backdrop-blur">
                <tr>
                  <th className="px-4 py-3 text-left">SKU</th>
                  <th className="px-4 py-3 text-left">Item</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                  <th className="px-4 py-3 text-right">Valuation</th>
                  <th className="px-4 py-3 text-left">Warehouses</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {itemInsights.map(({ item, quantity, valuation, warehousesInfo, reorderAlert }) => (
                  <tr key={item.id} className="hover:bg-white/5">
                    <td className="px-4 py-3 font-mono text-xs">{item.sku}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-white">{item.name}</span>
                        <span className="text-xs text-slate-400">{item.description ?? "—"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {quantity}
                      {reorderAlert ? (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-yellow-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-yellow-200">
                          <ExclamationTriangleIcon className="h-3 w-3" aria-hidden />
                          Low
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      ₹{valuation.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {warehousesInfo.length ? (
                          warehousesInfo.map((info) => {
                            const warehouse = warehouses.find((w) => w.id === info.warehouseId);
                            return (
                              <span
                                key={info.warehouseId}
                                className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-0.5"
                              >
                                <TruckIcon className="h-3 w-3" aria-hidden />
                                {warehouse?.name ?? "Warehouse"} · {info.quantity}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-slate-400">No stock allocations</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2 text-xs">
                        <button
                          type="button"
                          className="rounded-full border border-white/10 px-3 py-1 hover:border-primary-400/60 hover:text-primary-100"
                          onClick={() => {
                            setSelectedItem(item);
                            setItemModalOpen(true);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="rounded-full border border-white/10 px-3 py-1 hover:border-red-400/60 hover:text-red-200"
                          onClick={() => deleteInventoryItem(item.id)}
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 hover:border-success-400/60 hover:text-success-200"
                          onClick={() => {
                            const newQuantity = window.prompt(
                              `Set total stock for ${item.name}:`,
                              quantity.toString()
                            );
                            if (newQuantity === null) return;
                            const preferredWarehouse =
                              item.preferredWarehouseId ?? warehouses[0]?.id;
                            if (!preferredWarehouse) {
                              showToast({
                                title: "No warehouse configured",
                                description: "Add a warehouse before adjusting stock.",
                                variant: "error"
                              });
                              return;
                            }
                            const parsedQuantity = Number(newQuantity);
                            if (Number.isNaN(parsedQuantity)) {
                              showToast({
                                title: "Invalid quantity",
                                description: "Enter a numeric quantity value.",
                                variant: "error"
                              });
                              return;
                            }
                            adjustStock(item.id, preferredWarehouse, parsedQuantity);
                          }}
                        >
                          <ArrowPathIcon className="h-4 w-4" aria-hidden />
                          Adjust
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!itemInsights.length ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">
                      No inventory captured yet. Add your first SKU to start tracking stock.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="flex-1 overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-lg">
          <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-primary-200">
                Warehouses & Distribution
              </h3>
              <p className="text-xs text-slate-300/70">
                Manage storage hubs and associated stock positions.
              </p>
            </div>
          </div>

          <div className="max-h-[420px] overflow-y-auto scrollbar-thin">
            <table className="min-w-full divide-y divide-white/10 text-sm text-slate-100">
              <thead className="sticky top-0 bg-slate-900/80 text-xs uppercase tracking-wide text-slate-300/60 backdrop-blur">
                <tr>
                  <th className="px-4 py-3 text-left">Warehouse</th>
                  <th className="px-4 py-3 text-left">Location</th>
                  <th className="px-4 py-3 text-left">Description</th>
                  <th className="px-4 py-3 text-right">SKUs</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {warehouses.map((warehouse) => {
                  const stockForWarehouse = inventoryStock.filter(
                    (stock) => stock.warehouseId === warehouse.id
                  );
                  const skuCount = new Set(stockForWarehouse.map((stock) => stock.itemId)).size;
                  const totalQuantity = stockForWarehouse.reduce(
                    (sum, stock) => sum + stock.quantity,
                    0
                  );

                  return (
                    <tr key={warehouse.id} className="hover:bg-white/5">
                      <td className="px-4 py-3 font-medium text-white">
                        {warehouse.name}
                        {warehouse.isPrimary ? (
                          <span className="ml-2 rounded-full bg-success-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-success-100">
                            Primary
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-slate-300/80">
                        {warehouse.location ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {warehouse.description ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">{skuCount}</td>
                      <td className="px-4 py-3 text-right font-mono">{totalQuantity}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-2 text-xs">
                          <button
                            type="button"
                            className="rounded-full border border-white/10 px-3 py-1 hover:border-primary-400/60 hover:text-primary-100"
                            onClick={() => {
                              setSelectedWarehouse(warehouse);
                              setWarehouseModalOpen(true);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="rounded-full border border-white/10 px-3 py-1 hover:border-red-400/60 hover:text-red-200"
                            onClick={() => deleteWarehouse(warehouse.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!warehouses.length ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">
                      Create a warehouse to start allocating stock across locations.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <InventoryModal
        open={isItemModalOpen}
        onClose={() => setItemModalOpen(false)}
        initialItem={selectedItem}
      />
      <WarehouseModal
        open={isWarehouseModalOpen}
        onClose={() => setWarehouseModalOpen(false)}
        initialWarehouse={selectedWarehouse}
      />

    </div>
  );
}
