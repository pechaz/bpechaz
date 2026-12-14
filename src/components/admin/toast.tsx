"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";

import type { ActionResult } from "@/actions/types";
import { messageFor } from "@/lib/admin-messages";

import { Icon } from "./icons";

type ToastTone = "success" | "error";
type ToastItem = { id: number; tone: ToastTone; text: string };

type ToastApi = {
  success: (text: string) => void;
  error: (text: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const push = useCallback((tone: ToastTone, text: string) => {
    const id = nextId.current++;
    setItems((prev) => [...prev, { id, tone, text }]);
    setTimeout(() => setItems((prev) => prev.filter((i) => i.id !== id)), 4500);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: (text) => push("success", text),
      error: (text) => push("error", text),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 end-4 z-100 flex w-[min(92vw,360px)] flex-col gap-2"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className="glass animate-fade-up pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-(--foreground) shadow-(--shadow-md)"
          >
            <span
              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
              style={{
                background:
                  item.tone === "success"
                    ? "var(--success-bg)"
                    : "color-mix(in srgb, var(--danger-text) 16%, transparent)",
                color:
                  item.tone === "success"
                    ? "var(--success-text)"
                    : "var(--danger-text)",
              }}
            >
              <Icon name={item.tone === "success" ? "check" : "x"} size={12} />
            </span>
            <span>{item.text}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

/**
 * Runs a server action in a transition and reports the outcome as a toast.
 * Revalidation inside the action refreshes the page data.
 */
export function useRunAction() {
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const run = useCallback(
    <T,>(
      action: () => Promise<ActionResult<T>>,
      options?: { success?: string; onDone?: (result: ActionResult<T>) => void }
    ) => {
      startTransition(async () => {
        const result = await action();
        if (result.ok) {
          toast.success(options?.success ?? messageFor(result.message ?? "done"));
        } else {
          toast.error(messageFor(result.error));
        }
        options?.onDone?.(result);
      });
    },
    [toast]
  );

  return { run, pending };
}
