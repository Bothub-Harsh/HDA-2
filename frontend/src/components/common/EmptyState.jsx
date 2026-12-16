import { PackageOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function EmptyState({
  icon: Icon = PackageOpen,
  title = 'Nothing here yet',
  description = 'Try adjusting your filters or explore our curated collection.',
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="bg-white border border-line rounded-2xl p-10 text-center max-w-lg mx-auto my-8">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-canvas flex items-center justify-center text-ink mb-4">
        <Icon className="w-6 h-6 text-accent" />
      </div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="text-sm text-muted mt-1.5 leading-relaxed">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center justify-center mt-5 px-5 py-2.5 rounded-xl bg-ink text-white text-sm font-medium hover:bg-accent transition-colors"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center mt-5 px-5 py-2.5 rounded-xl bg-ink text-white text-sm font-medium hover:bg-accent transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
