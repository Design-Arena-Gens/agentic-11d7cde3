import "@/app/globals.css";
import { AppDataProvider } from "@/context/AppDataContext";
import { ToastProvider } from "@/context/ToastContext";
import { Toaster } from "@/components/Toaster";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "YOUREKA by QUAZENTA",
  description:
    "Responsive accounting suite with journal, invoicing, inventory, and reporting powered by IndexedDB."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <ToastProvider>
          <AppDataProvider>
            <div className="min-h-screen">{children}</div>
            <Toaster />
          </AppDataProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
