"use client";

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative h-6 w-11 shrink-0 rounded-full border border-(--border) transition-colors disabled:opacity-50"
      style={{ background: checked ? "var(--grad-btn)" : "var(--tag-default-bg)" }}
    >
      <span
        className="absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all"
        style={{ insetInlineStart: checked ? "calc(100% - 1.375rem)" : "0.125rem" }}
      />
    </button>
  );
}
