export function formatCurrency(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: import.meta.env.VITE_CURRENCY || 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr, includeTime = false) {
  if (!dateStr) return '—';
  const opts = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  };
  return new Date(dateStr).toLocaleDateString('en-IN', opts);
}

export const ORDER_STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  processing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  shipped: 'bg-violet-50 text-violet-800 border-violet-200',
  delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
  refunded: 'bg-stone-100 text-stone-700 border-stone-300',
};

export const PAYMENT_STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  created: 'bg-amber-50 text-amber-800 border-amber-200',
  authorized: 'bg-sky-50 text-sky-800 border-sky-200',
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  captured: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  failed: 'bg-rose-50 text-rose-800 border-rose-200',
  refunded: 'bg-stone-100 text-stone-700 border-stone-300',
};
