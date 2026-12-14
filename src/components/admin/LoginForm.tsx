"use client";

import { useActionState } from "react";

import { loginAction, type LoginState } from "@/actions/auth";
import { Button } from "@/components/atomic/atoms/Button";
import { messageFor } from "@/lib/admin-messages";

import { Icon } from "./icons";
import { Field, inputClass } from "./ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    loginAction,
    undefined
  );

  return (
    <form action={action} className="space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}

      <Field label="Email" htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          className={inputClass}
          placeholder="you@example.com"
        />
      </Field>
      <Field label="Password" htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
          placeholder="••••••••••"
        />
      </Field>

      {state?.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-(--danger-text)/30 bg-(--danger-text)/10 px-3.5 py-3 text-sm text-(--danger-text)"
        >
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
          {messageFor(state.error)}
        </div>
      )}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
        {!pending && <Icon name="arrowRight" size={16} />}
      </Button>
    </form>
  );
}
