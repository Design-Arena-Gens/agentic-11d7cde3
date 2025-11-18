"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { format } from "date-fns";
import {
  MagnifyingGlassIcon,
  PlusIcon,
  PencilSquareIcon,
  TrashIcon
} from "@heroicons/react/24/outline";

import { useAppData } from "@/context/AppDataContext";
import type { Party, PartyType } from "@/lib/db";
import { useToast } from "@/context/ToastContext";

const PARTY_FIELDS = [
  { name: "name", label: "Party Name", required: true },
  { name: "contactPerson", label: "Contact Person" },
  { name: "email", label: "Email" },
  { name: "phone", label: "Phone" },
  { name: "gstin", label: "GSTIN" },
  { name: "paymentTerms", label: "Credit Terms" },
  { name: "addressLine1", label: "Address Line 1" },
  { name: "addressLine2", label: "Address Line 2" },
  { name: "city", label: "City" },
  { name: "state", label: "State" },
  { name: "postalCode", label: "Postal Code" },
  { name: "country", label: "Country" },
  { name: "notes", label: "Notes" }
] as const;

interface PartyFormState extends Partial<Party> {
  type: PartyType;
}

const INITIAL_FORM: PartyFormState = {
  type: "customer",
  name: ""
};

function PartyFormModal({
  open,
  onClose,
  initialData
}: {
  open: boolean;
  onClose: () => void;
  initialData?: PartyFormState;
}) {
  const { upsertParty } = useAppData();
  const { showToast } = useToast();
  const [form, setForm] = useState<PartyFormState>(initialData ?? INITIAL_FORM);

  useEffect(() => {
    setForm(initialData ?? INITIAL_FORM);
  }, [initialData]);

  return (
    <Transition appear show={open} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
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
              <Dialog.Panel className="w-full max-w-3xl rounded-3xl border border-white/10 bg-slate-900/95 p-6 shadow-2xl">
                <Dialog.Title className="font-heading text-2xl font-semibold text-white">
                  {form.id ? "Update Party" : "Create Party"}
                </Dialog.Title>
                <p className="mt-1 text-sm text-slate-300/75">
                  Maintain rich debtor and creditor profiles with statutory identifiers.
                </p>

                <form
                  className="mt-6 grid max-h-[60vh] gap-4 overflow-y-auto pr-2 scrollbar-thin sm:grid-cols-2"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!form.name) {
                      showToast({
                        title: "Name is required",
                        variant: "error"
                      });
                      return;
                    }

                    await upsertParty(form as Party);
                    onClose();
                  }}
                >
                  <label className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60">
                    Party Type
                    <select
                      value={form.type}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          type: event.target.value as PartyType
                        }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    >
                      <option value="customer">Customer (Sundry Debtor)</option>
                      <option value="vendor">Vendor (Sundry Creditor)</option>
                    </select>
                  </label>

                  {PARTY_FIELDS.map((field) => (
                    <label
                      key={field.name}
                      className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60"
                    >
                      {field.label}
                      {field.name === "notes" ? (
                        <textarea
                          rows={3}
                          value={(form[field.name as keyof PartyFormState] as string) ?? ""}
                          onChange={(event) =>
                            setForm((prev) => ({
                              ...prev,
                              [field.name]: event.target.value
                            }))
                          }
                          className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40 sm:col-span-2"
                        />
                      ) : (
                        <input
                          type="text"
                          required={"required" in field ? field.required : undefined}
                          value={(form[field.name as keyof PartyFormState] as string) ?? ""}
                          onChange={(event) =>
                            setForm((prev) => ({
                              ...prev,
                              [field.name]: event.target.value
                            }))
                          }
                          className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                        />
                      )}
                    </label>
                  ))}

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
                      className="rounded-full bg-primary-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-primary-400"
                    >
                      {form.id ? "Save Changes" : "Create Party"}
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

export function PartyModule() {
  const { parties, deleteParty } = useAppData();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<PartyType>("customer");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedParty, setSelectedParty] = useState<PartyFormState | undefined>(undefined);

  const filteredParties = useMemo(() => {
    return parties
      .filter((party) => party.type === typeFilter)
      .filter((party) => {
        if (!search) return true;
        const query = search.toLowerCase();
        return (
          party.name.toLowerCase().includes(query) ||
          (party.gstin ?? "").toLowerCase().includes(query) ||
          (party.email ?? "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [parties, search, typeFilter]);

  const activeLabel =
    typeFilter === "customer" ? "Customers • Sundry Debtors" : "Vendors • Sundry Creditors";

  return (
    <div className="flex h-full flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-white">Party Management</h2>
          <p className="text-sm text-slate-300/70">
            Maintain GST-ready master data for debtors and creditors with smart filtering.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-2 text-sm text-slate-100">
            <MagnifyingGlassIcon className="h-4 w-4" aria-hidden />
            <input
              type="search"
              placeholder="Search parties"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as PartyType)}
            className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200 hover:border-primary-400/60 focus:border-primary-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/40"
          >
            <option value="customer">Customers</option>
            <option value="vendor">Vendors</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSelectedParty({ ...INITIAL_FORM, type: typeFilter });
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-primary-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-primary-400"
          >
            <PlusIcon className="h-4 w-4" aria-hidden />
            New {typeFilter === "customer" ? "Customer" : "Vendor"}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-lg">
        <header className="flex items-center justify-between border-b border-white/5 px-6 py-4">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-primary-200">
              {activeLabel}
            </h3>
            <p className="text-xs text-slate-300/70">
              {filteredParties.length} master records
            </p>
          </div>
        </header>

        <div className="max-h-[480px] overflow-y-auto scrollbar-thin">
          <table className="min-w-full divide-y divide-white/10 text-sm text-slate-100">
            <thead className="sticky top-0 bg-slate-900/80 text-xs uppercase tracking-wide text-slate-300/60 backdrop-blur">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">GSTIN</th>
                <th className="px-4 py-3 text-left">Contact</th>
                <th className="px-4 py-3 text-left">Credit Terms</th>
                <th className="px-4 py-3 text-left">City</th>
                <th className="px-4 py-3 text-left">Created</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredParties.map((party) => (
                <tr key={party.id} className="hover:bg-white/5">
                  <td className="px-4 py-3 font-medium text-white">{party.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {party.gstin ?? <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span>{party.contactPerson ?? "—"}</span>
                      <span className="text-xs text-slate-400">{party.email ?? ""}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">{party.paymentTerms ?? "Immediate"}</td>
                  <td className="px-4 py-3">{party.city ?? "—"}</td>
                  <td className="px-4 py-3 text-xs text-slate-400">
                    {party.createdAt ? format(new Date(party.createdAt), "dd MMM yyyy") : "—"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedParty(party);
                          setIsModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-slate-200 transition hover:border-primary-400/60 hover:text-primary-100"
                      >
                        <PencilSquareIcon className="h-4 w-4" aria-hidden />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteParty(party.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-slate-200 transition hover:border-red-500/60 hover:text-red-200"
                      >
                        <TrashIcon className="h-4 w-4" aria-hidden />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!filteredParties.length ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-slate-400"
                  >
                    No parties captured yet. Add your first{" "}
                    {typeFilter === "customer" ? "customer" : "vendor"} to begin ledgering.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <PartyFormModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={selectedParty}
      />
    </div>
  );
}
