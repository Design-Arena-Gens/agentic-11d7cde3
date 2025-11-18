"use client";

import clsx from "clsx";
import { useState } from "react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "journal", label: "Journal" },
  { id: "parties", label: "Party Management" },
  { id: "inventory", label: "Inventory" },
  { id: "invoicing", label: "Invoicing" },
  { id: "reports", label: "Reports" },
  { id: "settings", label: "Settings" }
] as const;

export type NavSection = (typeof NAV_ITEMS)[number]["id"];

interface PrimaryNavProps {
  active: NavSection;
  onChange: (section: NavSection) => void;
}

export function PrimaryNav({ active, onChange }: PrimaryNavProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <nav className="glass-panel relative flex flex-wrap items-center justify-between gap-4 px-6 py-4">
      <div>
        <p className="font-heading text-xl font-semibold tracking-tight">
          YOUREKA <span className="text-primary-400">by QUAZENTA</span>
        </p>
        <p className="text-sm text-slate-300/70">
          Intelligent accounting cockpit inspired by Tally Prime
        </p>
      </div>

      <button
        type="button"
        className="inline-flex items-center rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-slate-100 transition hover:border-primary-400/50 hover:text-primary-100 lg:hidden"
        onClick={() => setIsMenuOpen((value) => !value)}
        aria-expanded={isMenuOpen}
        aria-controls="primary-navigation"
      >
        Menu
      </button>

      <div
        id="primary-navigation"
        className={clsx(
          "w-full basis-full space-y-2 lg:w-auto lg:basis-auto lg:space-y-0",
          isMenuOpen ? "block" : "hidden lg:block"
        )}
      >
        <div className="flex flex-wrap gap-2 lg:justify-end">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onChange(item.id);
                setIsMenuOpen(false);
              }}
              className={clsx(
                "rounded-full px-4 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900",
                active === item.id
                  ? "bg-primary-500 text-white shadow-lg shadow-primary-500/30"
                  : "bg-white/5 text-slate-200 hover:bg-white/10"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
