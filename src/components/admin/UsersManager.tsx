"use client";

import { useState } from "react";

import {
  createUser,
  resetUserPassword,
  setUserDisabled,
  updateUserRole,
} from "@/actions/admin/users";
import { Button } from "@/components/atomic/atoms/Button";
import { USER_ROLES, type UserRole } from "@/db/schema";
import { messageFor } from "@/lib/admin-messages";
import { ROLE_DESCRIPTIONS } from "@/lib/auth/permissions";

import { Icon } from "./icons";
import { useRunAction } from "./toast";
import { Avatar, Badge, Field, inputClass } from "./ui";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  disabled: boolean;
  mustChangePassword: boolean;
  lastLogin: string;
};

const ROLE_TONE = { owner: "violet", admin: "primary", viewer: "neutral" } as const;

function generatePassword() {
  const alphabet = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(14));
  return `${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")}7`;
}

function UserItem({ user, isSelf }: { user: UserRow; isSelf: boolean }) {
  const { run, pending } = useRunAction();
  const [resetting, setResetting] = useState(false);
  const [password, setPassword] = useState("");

  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.name} size={40} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-(--foreground)">
            {user.name}
            {isSelf && <Badge tone="cyan">You</Badge>}
            {user.disabled && <Badge tone="danger">Disabled</Badge>}
            {user.mustChangePassword && <Badge tone="warning">Temp password</Badge>}
          </p>
          <p className="truncate text-xs text-(--foreground-muted)">{user.email}</p>
          <p className="font-mono-x mt-0.5 text-[10px] text-(--foreground-subtle)">
            Last sign-in: {user.lastLogin}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSelf ? (
            <Badge tone={ROLE_TONE[user.role]}>{user.role}</Badge>
          ) : (
            <select
              aria-label={`Role for ${user.name}`}
              value={user.role}
              disabled={pending}
              onChange={(e) =>
                run(() => updateUserRole(user.id, e.target.value), {
                  success: "Role updated. The user was signed out",
                })
              }
              className={`${inputClass} w-auto py-2`}
            >
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          )}
          {!isSelf && (
            <>
              <Button
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() => {
                  setPassword(generatePassword());
                  setResetting((v) => !v);
                }}
              >
                <Icon name="key" size={15} /> Reset password
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={pending}
                className={user.disabled ? "" : "text-(--danger-text)"}
                onClick={() =>
                  run(() => setUserDisabled(user.id, !user.disabled), {
                    success: user.disabled ? "User enabled" : "User disabled and signed out",
                  })
                }
              >
                {user.disabled ? "Enable" : "Disable"}
              </Button>
            </>
          )}
        </div>
      </div>

      {resetting && (
        <div className="mt-4 flex flex-wrap items-end gap-3 rounded-xl border border-(--border) bg-(--tag-default-bg) p-4">
          <Field label="New temporary password" className="min-w-64 flex-1" hint="Share it securely. The user must change it at next sign-in.">
            <input
              className={`${inputClass} font-mono-x`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
            />
          </Field>
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              run(() => resetUserPassword(user.id, password), {
                onDone: (r) => r.ok && setResetting(false),
              })
            }
          >
            Set password
          </Button>
        </div>
      )}
    </li>
  );
}

export function UsersList({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  return (
    <ul className="divide-y divide-(--border)">
      {users.map((u) => (
        <UserItem key={u.id} user={u} isSelf={u.id === currentUserId} />
      ))}
    </ul>
  );
}

export function CreateUserForm() {
  const { run, pending } = useRunAction();
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "admin" as UserRole,
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  return (
    <form
      className="grid gap-4 p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createUser(form), {
          onDone: (r) => {
            if (r.ok) {
              setForm({ name: "", email: "", role: "admin", password: "" });
              setErrors({});
            } else {
              setErrors(r.fieldErrors ?? {});
            }
          },
        });
      }}
    >
      <Field label="Full name" htmlFor="u-name" error={errors.name && messageFor(errors.name)}>
        <input id="u-name" required className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </Field>
      <Field label="Email" htmlFor="u-email" error={errors.email && messageFor(errors.email)}>
        <input id="u-email" type="email" required className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </Field>
      <Field label="Role" htmlFor="u-role" hint={ROLE_DESCRIPTIONS[form.role]}>
        <select id="u-role" className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
          {USER_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Temporary password" htmlFor="u-pass" error={errors.password && messageFor(errors.password)} hint="10+ characters with letters and numbers. They must change it at first sign-in.">
        <div className="flex gap-2">
          <input id="u-pass" required className={`${inputClass} font-mono-x`} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="off" />
          <Button type="button" variant="secondary" size="sm" onClick={() => setForm({ ...form, password: generatePassword() })}>
            Generate
          </Button>
        </div>
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>
          <Icon name="plus" size={15} /> Create user
        </Button>
      </div>
    </form>
  );
}
