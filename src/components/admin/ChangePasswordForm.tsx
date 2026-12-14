"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { changePasswordAction } from "@/actions/auth";
import { Button } from "@/components/atomic/atoms/Button";
import { messageFor } from "@/lib/admin-messages";

import { useRunAction } from "./toast";
import { Field, inputClass } from "./ui";

export function ChangePasswordForm({ forced }: { forced: boolean }) {
  const router = useRouter();
  const { run, pending } = useRunAction();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  return (
    <form
      className="max-w-md space-y-5 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => changePasswordAction({ current, next }), {
          onDone: (r) => {
            if (r.ok) {
              setCurrent("");
              setNext("");
              setErrors({});
              // The forced-change gate lifts on the next navigation.
              if (forced) router.replace("/admin");
            } else {
              setErrors(r.fieldErrors ?? {});
            }
          },
        });
      }}
    >
      <Field label="Current password" htmlFor="pw-current" error={errors.current && messageFor(errors.current)}>
        <input id="pw-current" type="password" required autoComplete="current-password" className={inputClass} value={current} onChange={(e) => setCurrent(e.target.value)} />
      </Field>
      <Field label="New password" htmlFor="pw-next" error={errors.next && messageFor(errors.next)} hint="At least 10 characters, with letters and numbers.">
        <input id="pw-next" type="password" required autoComplete="new-password" className={inputClass} value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <Button type="submit" size="sm" disabled={pending || !current || !next}>
        {pending ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}
