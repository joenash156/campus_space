"use client";

import { useSyncExternalStore } from "react";
import { AlertCircleIcon, CheckCircle2Icon, XIcon } from "./icons";

export type ToastVariant = "success" | "error" | "info";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

type Listener = () => void;

const EMPTY_TOASTS: ToastItem[] = [];
let toasts: ToastItem[] = EMPTY_TOASTS;
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return toasts;
}

function getServerSnapshot() {
  return EMPTY_TOASTS;
}

function pushToast(variant: ToastVariant, title: string, description?: string) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  toasts = [...toasts, { id, title, description, variant }];
  emit();
  setTimeout(() => {
    dismissToast(id);
  }, 4200);
}

export function dismissToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (title: string, description?: string) => pushToast("success", title, description),
  error: (title: string, description?: string) => pushToast("error", title, description),
  info: (title: string, description?: string) => pushToast("info", title, description),
};

export function Toaster() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={`flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-lg transition-all ${
            item.variant === "success"
              ? "border-emerald-200 text-slate-900"
              : item.variant === "error"
              ? "border-rose-200 text-slate-900"
              : "border-slate-200 text-slate-900"
          }`}
        >
          <div className="mt-0.5 shrink-0">
            {item.variant === "success" ? (
              <CheckCircle2Icon className="h-4 w-4 text-emerald-600" />
            ) : item.variant === "error" ? (
              <AlertCircleIcon className="h-4 w-4 text-rose-600" />
            ) : (
              <CheckCircle2Icon className="h-4 w-4 text-blue-600" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight text-slate-900">{item.title}</p>
            {item.description ? (
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(item.id)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <XIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
