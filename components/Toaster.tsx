"use client";

import { useToast } from "@/context/ToastContext";
import { Transition } from "@headlessui/react";
import { Fragment, useEffect } from "react";

const VARIANT_STYLES: Record<string, string> = {
  success: "bg-success-500/90 text-white border border-success-300/40",
  error: "bg-danger/90 text-white border border-danger/30",
  info: "bg-primary-600/90 text-white border border-primary-300/40"
};

export function Toaster() {
  const { toasts, dismissToast } = useToast();

  useEffect(() => {
    const timers = toasts.map((toast) => {
      const duration = toast.duration ?? 4000;
      return window.setTimeout(() => {
        dismissToast(toast.id);
      }, duration);
    });

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [dismissToast, toasts]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] flex items-start justify-end px-4 py-6 sm:p-6">
      <div className="flex w-full flex-col gap-3 sm:max-w-md">
        {toasts.map((toast) => (
          <Transition
            show
            key={toast.id}
            as={Fragment}
            enter="transform transition duration-200"
            enterFrom="translate-y-2 opacity-0 scale-95"
            enterTo="translate-y-0 opacity-100 scale-100"
            leave="transition duration-100 ease-in"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div
              className={`pointer-events-auto rounded-xl p-4 shadow-lg backdrop-blur-md ${VARIANT_STYLES[toast.variant ?? "info"]}`}
            >
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <p className="font-semibold">{toast.title}</p>
                  {toast.description ? (
                    <p className="mt-1 text-sm text-slate-100/80">
                      {toast.description}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="rounded-full bg-white/10 p-1 text-white hover:bg-white/20 focus:outline-none focus-visible:ring focus-visible:ring-white/30"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                >
                  <span aria-hidden>&times;</span>
                </button>
              </div>
            </div>
          </Transition>
        ))}
      </div>
    </div>
  );
}
