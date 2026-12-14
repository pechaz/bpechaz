interface FilterChipProps {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

export function FilterChip({ selected, onClick, children }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex items-center rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all duration-200 ${
        selected
          ? "border-transparent text-white shadow-[0_8px_22px_-8px_rgba(124,79,240,0.9)]"
          : "border-(--border) bg-(--tag-default-bg) text-(--tag-default-text) hover:border-(--border-hover) hover:bg-(--active-bg)"
      }`}
      style={selected ? { background: "var(--grad-btn)" } : undefined}
    >
      {children}
    </button>
  );
}
