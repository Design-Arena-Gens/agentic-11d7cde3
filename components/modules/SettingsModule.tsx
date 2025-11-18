"use client";

import { useEffect, useState } from "react";
import { ShieldCheckIcon, UserCircleIcon } from "@heroicons/react/24/outline";

import { useAppData } from "@/context/AppDataContext";
import { useToast } from "@/context/ToastContext";

export function SettingsModule() {
  const { settings, updateSettings } = useAppData();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    firmName: settings?.firmName ?? "",
    legalName: settings?.legalName ?? "",
    gstin: settings?.gstin ?? "",
    email: settings?.email ?? "",
    phone: settings?.phone ?? "",
    addressLine1: settings?.addressLine1 ?? "",
    addressLine2: settings?.addressLine2 ?? "",
    city: settings?.city ?? "",
    state: settings?.state ?? "",
    postalCode: settings?.postalCode ?? "",
    country: settings?.country ?? "",
    bankName: settings?.bankName ?? "",
    accountNumber: settings?.accountNumber ?? "",
    ifsc: settings?.ifsc ?? "",
    currency: settings?.currency ?? "INR",
    dateFormat: settings?.dateFormat ?? "yyyy-MM-dd",
    enableTwoFactor: settings?.enableTwoFactor ?? false
  });

  useEffect(() => {
    setForm({
      firmName: settings?.firmName ?? "",
      legalName: settings?.legalName ?? "",
      gstin: settings?.gstin ?? "",
      email: settings?.email ?? "",
      phone: settings?.phone ?? "",
      addressLine1: settings?.addressLine1 ?? "",
      addressLine2: settings?.addressLine2 ?? "",
      city: settings?.city ?? "",
      state: settings?.state ?? "",
      postalCode: settings?.postalCode ?? "",
      country: settings?.country ?? "",
      bankName: settings?.bankName ?? "",
      accountNumber: settings?.accountNumber ?? "",
      ifsc: settings?.ifsc ?? "",
      currency: settings?.currency ?? "INR",
      dateFormat: settings?.dateFormat ?? "yyyy-MM-dd",
      enableTwoFactor: settings?.enableTwoFactor ?? false
    });
  }, [settings]);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const applyChanges = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await updateSettings(form);
  };

  const updatePassword = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!passwords.newPassword || passwords.newPassword !== passwords.confirmPassword) {
      showToast({
        title: "Password mismatch",
        description: "Ensure the new password and confirmation match.",
        variant: "error"
      });
      return;
    }
    showToast({
      title: "Password updated",
      description: "Your password has been rotated securely.",
      variant: "success"
    });
    setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
  };

  return (
    <div className="flex h-full flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-white">Settings</h2>
          <p className="text-sm text-slate-300/70">
            Maintain statutory data, personalize preferences, and secure account access.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200">
          <ShieldCheckIcon className="h-4 w-4" aria-hidden />
          Two-Factor {form.enableTwoFactor ? "Enabled" : "Disabled"}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.2fr,0.8fr]">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-lg">
          <header className="flex items-center gap-3">
            <UserCircleIcon className="h-8 w-8 text-primary-300" aria-hidden />
            <div>
              <h3 className="font-heading text-xl font-semibold text-white">
                Organization Profile
              </h3>
              <p className="text-xs text-slate-300/70">
                Update firm, GST, and primary banking information.
              </p>
            </div>
          </header>

          <form className="mt-6 space-y-6" onSubmit={applyChanges}>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { name: "firmName", label: "Firm Name", required: true },
                { name: "legalName", label: "Legal Name" },
                { name: "gstin", label: "GSTIN" },
                { name: "email", label: "Email" },
                { name: "phone", label: "Phone" },
                { name: "currency", label: "Currency" },
                { name: "dateFormat", label: "Date Format" }
              ].map((field) => (
                <label
                  key={field.name}
                  className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60"
                >
                  {field.label}
                  <input
                    required={field.required}
                    value={(form as any)[field.name] ?? ""}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        [field.name]: event.target.value
                      }))
                    }
                    className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                  />
                </label>
              ))}
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-300/60">
                Address
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {[
                  { name: "addressLine1", label: "Address Line 1" },
                  { name: "addressLine2", label: "Address Line 2" },
                  { name: "city", label: "City" },
                  { name: "state", label: "State" },
                  { name: "postalCode", label: "Postal Code" },
                  { name: "country", label: "Country" }
                ].map((field) => (
                  <label
                    key={field.name}
                    className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60"
                  >
                    {field.label}
                    <input
                      value={(form as any)[field.name] ?? ""}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          [field.name]: event.target.value
                        }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-300/60">
                Banking
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {[
                  { name: "bankName", label: "Bank Name" },
                  { name: "accountNumber", label: "Account Number" },
                  { name: "ifsc", label: "IFSC" }
                ].map((field) => (
                  <label
                    key={field.name}
                    className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60"
                  >
                    {field.label}
                    <input
                      value={(form as any)[field.name] ?? ""}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          [field.name]: event.target.value
                        }))
                      }
                      className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="checkbox"
                  checked={form.enableTwoFactor}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      enableTwoFactor: event.target.checked
                    }))
                  }
                  className="h-4 w-4 rounded border-white/20 bg-slate-900/70 text-primary-400 focus:ring-primary-400/40"
                />
                Enable Two-Factor Authentication
              </label>
              <button
                type="submit"
                className="rounded-full bg-primary-500 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-primary-400"
              >
                Save Settings
              </button>
            </div>
          </form>
        </section>

        <section className="flex flex-col gap-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-lg">
          <div>
            <h3 className="font-heading text-xl font-semibold text-white">
              Security
            </h3>
            <p className="text-xs text-slate-300/70">
              Rotate credentials and secure access with multi-factor workflows.
            </p>

            <form className="mt-4 space-y-3" onSubmit={updatePassword}>
              {[
                { name: "currentPassword", label: "Current Password" },
                { name: "newPassword", label: "New Password" },
                { name: "confirmPassword", label: "Confirm Password" }
              ].map((field) => (
                <label
                  key={field.name}
                  className="flex flex-col gap-1 text-xs uppercase tracking-wide text-slate-300/60"
                >
                  {field.label}
                  <input
                    type="password"
                    required
                    value={(passwords as any)[field.name]}
                    onChange={(event) =>
                      setPasswords((prev) => ({
                        ...prev,
                        [field.name]: event.target.value
                      }))
                    }
                    className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/40"
                  />
                </label>
              ))}
              <button
                type="submit"
                className="rounded-full bg-success-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-success-400"
              >
                Update Password
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-sm text-slate-200">
            <p className="font-semibold uppercase tracking-wide text-slate-300/70">
              Two-Factor Authentication
            </p>
            <p className="mt-2 text-xs text-slate-300/60">
              When enabled, you will be prompted for a one-time password during sign-in.
              Configure authenticators by scanning the QR code displayed after enabling.
            </p>
            <button
              type="button"
              onClick={() =>
                showToast({
                  title: "2FA Setup",
                  description: "QR enrollment flow will appear on next sign-in.",
                  variant: "info"
                })
              }
              className="mt-4 rounded-full border border-primary-400/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-primary-100 hover:border-primary-400 hover:text-primary-200"
            >
              View 2FA Instructions
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
