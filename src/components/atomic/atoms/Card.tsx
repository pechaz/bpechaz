interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export function Card({ children, className = "", hover = false }: CardProps) {
  const hoverStyles = hover
    ? "transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-(--border-hover) hover:shadow-(--shadow-md)"
    : "";

  return (
    <div
      className={`spot glass rounded-2xl p-6 shadow-(--shadow-sm) ${hoverStyles} ${className}`}
    >
      {children}
    </div>
  );
}
