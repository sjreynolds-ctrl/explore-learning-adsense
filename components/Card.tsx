// A white panel with an optional title, used for every section.
export function Card({
  title,
  subtitle,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(33,49,60,0.04)] sm:p-6 ${className}`}>
      {title && <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>}
      {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      <div className={title || subtitle ? "mt-4" : ""}>{children}</div>
    </section>
  );
}
