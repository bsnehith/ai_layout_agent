export default function GlassPanel({
  children,
  className = '',
  title,
  icon: Icon,
  loading = false,
  flush = true,
  compact = false,
}) {
  const bodyClass = [
    'card__body',
    'flex min-h-0 flex-1 flex-col',
    flush ? 'card__body--flush' : '',
    compact ? 'card__body--compact' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={`card animate-in ${loading ? 'card--loading' : ''} ${className}`}>
      {title && (
        <header className="card__header">
          <h2 className="card__header-title">
            {Icon && (
              <span className="card__header-icon">
                <Icon size={16} strokeWidth={2} />
              </span>
            )}
            {title}
          </h2>
        </header>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}
