import { useCallback, useEffect, useState } from 'react';
import { Star, Trash2, Eye, EyeOff } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';

export default function AdminReviewsPage() {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/admin/reviews');
      setReviews(res.data?.data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleApproval = async (rev) => {
    try {
      await api.patch(`/admin/reviews/${rev.id}/approval`, { isApproved: !rev.isApproved });
      toast.success('Review visibility updated');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await api.delete(`/admin/reviews/${id}`);
      toast.info('Review deleted');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-ink">Customer Reviews</h2>
        <p className="text-sm text-muted">Moderate verified purchaser reviews across the catalog.</p>
      </div>

      <div className="space-y-4">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="bg-white rounded-2xl border border-line p-5 flex flex-col sm:flex-row justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-ink">{rev.product?.name}</span>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
              {rev.title && <p className="text-sm font-semibold text-ink">{rev.title}</p>}
              <p className="text-xs text-muted leading-relaxed">{rev.comment}</p>
              <p className="text-[11px] text-muted">
                By {rev.user?.name} ({rev.user?.email}) • {formatDate(rev.createdAt)}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => toggleApproval(rev)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  rev.isApproved
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {rev.isApproved ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {rev.isApproved ? 'Published' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(rev.id)}
                className="p-2 rounded-lg border border-line text-rose-600 hover:border-rose-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
