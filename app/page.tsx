"use client";

import { useState } from "react";

import { DashboardModule } from "@/components/modules/DashboardModule";
import { InventoryModule } from "@/components/modules/InventoryModule";
import { InvoicingModule } from "@/components/modules/InvoicingModule";
import { JournalModule } from "@/components/modules/JournalModule";
import { PartyModule } from "@/components/modules/PartyModule";
import { ReportsModule } from "@/components/modules/ReportsModule";
import { SettingsModule } from "@/components/modules/SettingsModule";
import {
  NavSection,
  PrimaryNav
} from "@/components/navigation/PrimaryNav";
import { useAppData } from "@/context/AppDataContext";

const SECTION_COMPONENTS: Record<NavSection, React.JSXElementConstructor<any>> = {
  dashboard: DashboardModule,
  journal: JournalModule,
  parties: PartyModule,
  inventory: InventoryModule,
  invoicing: InvoicingModule,
  reports: ReportsModule,
  settings: SettingsModule
};

export default function HomePage() {
  const [activeSection, setActiveSection] = useState<NavSection>("dashboard");
  const { isReady } = useAppData();
  const ActiveComponent = SECTION_COMPONENTS[activeSection];

  return (
    <main className="mx-auto flex min-h-screen max-w-[1400px] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-10">
      <PrimaryNav active={activeSection} onChange={setActiveSection} />
      <section className="glass-panel flex-1 overflow-hidden rounded-3xl p-6 shadow-2xl shadow-primary-950/40">
        {!isReady ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
            <div className="h-16 w-16 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
            <div>
              <p className="font-heading text-lg font-semibold tracking-tight">
                Initializing workspace…
              </p>
              <p className="text-sm text-slate-300/80">
                Loading ledgers, inventory, invoices, and configuration.
              </p>
            </div>
          </div>
        ) : (
          <ActiveComponent />
        )}
      </section>
    </main>
  );
}
