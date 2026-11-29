function EmptyState({ icon, title, message, actionLabel, onAction }) {
  return (
    <div className="mx-auto w-full max-w-md rounded-card bg-card px-6 py-12 text-center shadow-sm ring-1 ring-line">
      {icon && (
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-bg text-muted">
          {icon}
        </div>
      )}
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {message && <p className="mt-1 text-sm text-muted">{message}</p>}
      {actionLabel && (
        <button
          onClick={onAction}
          className="mt-6 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;