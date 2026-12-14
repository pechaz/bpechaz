interface TagProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "primary" | "secondary";
}

export function Tag({
  children,
  className = "",
  variant = "default",
}: TagProps) {
  const baseStyles =
    "inline-flex items-center rounded-full border px-3 py-1 text-[13px] font-medium leading-5 transition-colors";

  const variants = {
    default:
      "border-(--border) bg-(--tag-default-bg) text-(--tag-default-text) hover:border-(--border-hover)",
    primary:
      "border-[color-mix(in_srgb,var(--accent-primary)_28%,transparent)] bg-(--tag-primary-bg) text-(--tag-primary-text) hover:border-(--accent-primary)",
    secondary:
      "border-[color-mix(in_srgb,var(--accent-secondary)_28%,transparent)] bg-(--tag-secondary-bg) text-(--tag-secondary-text) hover:border-(--accent-secondary)",
  };

  return (
    <span className={`${baseStyles} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
