import { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquarePlus, Star, ThumbsUp, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';

const STAR_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent!',
};

function getBarColor(star) {
  if (star >= 4) return '#059669';
  if (star === 3) return '#D97706';
  return '#DC2626';
}

export function ProductReviews({ productId, fallbackRating = 4.5, onOpenAuth }) {
  const { token, user, activeFestival, t, showToast, updateProductRating } = useStore();
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    totalReviews: 0,
    averageRating: fallbackRating,
    ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [helpfulPending, setHelpfulPending] = useState({});
  const [helpfulVoted, setHelpfulVoted] = useState({});

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await api.getReviews(productId);
        if (!active) return;
        const data = res?.data;
        if (data) {
          setReviews(data.reviews || []);
          setSummary(
            data.summary?.totalReviews > 0
              ? data.summary
              : {
                  totalReviews: 0,
                  averageRating: fallbackRating,
                  ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
                }
          );
        }
      } catch {
        // Keep clean fallback state if unreachable
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [productId, fallbackRating]);

  const userReview = user
    ? reviews.find((r) => String(r.userId) === String(user.id))
    : null;

  function openReviewForm() {
    if (!user) {
      showToast(t('signInToReview'), 'info');
      onOpenAuth?.();
      return;
    }
    if (userReview) {
      setRating(userReview.rating);
      setTitle(userReview.title || '');
      setComment(userReview.comment || '');
    } else {
      setRating(5);
      setTitle('');
      setComment('');
    }
    setFormError('');
    setFormOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (comment.trim().length < 5) {
      setFormError('Please write at least 5 characters in your review.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitReview(token, productId, {
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });
      const data = res?.data;
      if (data) {
        setReviews(data.reviews || []);
        setSummary(data.summary);
        if (data.summary?.averageRating > 0) {
          updateProductRating(productId, data.summary.averageRating);
        }
      }
      setFormOpen(false);
      showToast(userReview ? 'Your review was updated!' : 'Thank you! Review published.');
    } catch (err) {
      setFormError(err.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleHelpful(reviewId) {
    if (helpfulPending[reviewId] || helpfulVoted[reviewId]) return;

    // Optimistic UI: capture current count before updating and roll back on failure
    const previousCount = reviews.find((r) => r._id === reviewId)?.helpfulCount || 0;
    setReviews((prev) =>
      prev.map((r) =>
        r._id === reviewId ? { ...r, helpfulCount: previousCount + 1 } : r
      )
    );
    setHelpfulPending((prev) => ({ ...prev, [reviewId]: true }));
    setHelpfulVoted((prev) => ({ ...prev, [reviewId]: true }));

    try {
      const res = await api.markReviewHelpful(reviewId);
      const updated = res?.data;
      if (updated) {
        setReviews((prev) =>
          prev.map((r) =>
            r._id === reviewId ? { ...r, helpfulCount: updated.helpfulCount } : r
          )
        );
      }
      showToast('Marked review as helpful', 'info');
    } catch {
      // Roll back optimistic increment
      setReviews((prev) =>
        prev.map((r) =>
          r._id === reviewId ? { ...r, helpfulCount: previousCount } : r
        )
      );
      setHelpfulVoted((prev) => {
        const next = { ...prev };
        delete next[reviewId];
        return next;
      });
      showToast('Could not update helpful vote — reverted', 'info');
    } finally {
      setHelpfulPending((prev) => {
        const next = { ...prev };
        delete next[reviewId];
        return next;
      });
    }
  }

  async function handleDelete(reviewId) {
    try {
      const res = await api.deleteReview(token, reviewId);
      const data = res?.data;
      if (data) {
        setReviews(data.reviews || []);
        setSummary(
          data.summary?.totalReviews > 0
            ? data.summary
            : {
                totalReviews: 0,
                averageRating: fallbackRating,
                ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
              }
        );
        if (data.summary?.averageRating > 0) {
          updateProductRating(productId, data.summary.averageRating);
        }
      }
      showToast('Your review was deleted', 'info');
    } catch (err) {
      showToast(err.message || 'Could not delete review', 'info');
    }
  }

  const displayAvg =
    summary.totalReviews > 0 ? summary.averageRating : fallbackRating;

  return (
    <section
      aria-label={t('reviewsHeading')}
      className="bg-white/95 rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-xs space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900">
            {t('reviewsHeading')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {summary.totalReviews > 0
              ? `Based on ${summary.totalReviews} verified customer ${summary.totalReviews === 1 ? 'review' : 'reviews'}`
              : 'Verified shoppers & authentic product feedback'}
          </p>
        </div>

        <button
          type="button"
          onClick={openReviewForm}
          style={{ backgroundColor: activeFestival.primary }}
          className="h-10 px-4 rounded-xl hover:brightness-95 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-xs transition-all"
        >
          <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
          <span>{userReview ? t('updateReview') : t('writeReview')}</span>
        </button>
      </div>

      {/* Summary & Distribution Bars */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 rounded-2xl bg-slate-50 border border-slate-200/80 p-5 text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="font-display font-extrabold text-4xl text-slate-900">
              {Number(displayAvg || 0).toFixed(1)}
            </span>
            <Star className="w-7 h-7 text-[#059669] fill-[#059669]" aria-hidden="true" />
          </div>
          <p className="text-xs font-bold text-slate-600 mt-1">
            {summary.totalReviews > 0
              ? `${summary.totalReviews} ${summary.totalReviews === 1 ? 'Review' : 'Reviews'}`
              : 'Catalog Score'}
          </p>
          <div className="flex items-center justify-center gap-1 mt-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 ${
                  s <= Math.round(displayAvg)
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-slate-300'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>

        <div className="md:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = summary.ratingBreakdown?.[star] || 0;
            const pct =
              summary.totalReviews > 0
                ? Math.round((count / summary.totalReviews) * 100)
                : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs font-bold text-slate-700">
                <span className="w-8 inline-flex items-center gap-0.5 shrink-0">
                  {star}
                  <Star className="w-3 h-3 fill-slate-700" aria-hidden="true" />
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: getBarColor(star),
                    }}
                  />
                </div>
                <span className="w-8 text-right text-slate-500">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Write / Edit Review Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          style={{ borderColor: 'var(--theme-border-tint)', backgroundColor: 'var(--theme-surface-tint)' }}
          className="rounded-2xl border p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900">
              {userReview ? t('updateReview') : t('writeReview')}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
              {formError}
            </div>
          )}

          <div>
            <span className="block text-xs font-bold text-slate-700 mb-1.5">Your Rating</span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        active ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-xs font-bold text-slate-700">
                {STAR_LABELS[hoverRating || rating]}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="review-title" className="block text-xs font-bold text-slate-700 mb-1">
              Headline (optional)
            </label>
            <input
              id="review-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your experience (e.g., Super crisp camera & battery!)"
              className="w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-sm focus:border-[var(--theme-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="review-comment" className="block text-xs font-bold text-slate-700 mb-1">
              Detailed Review
            </label>
            <textarea
              id="review-comment"
              rows={3}
              required
              minLength={5}
              maxLength={1500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you like or dislike? How is the quality and value?"
              className="w-full p-3 rounded-xl bg-white border border-slate-300 text-sm focus:border-[var(--theme-primary)] focus:outline-none resize-y"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: activeFestival.ctaBg }}
            className="h-10 px-5 rounded-xl hover:brightness-110 disabled:opacity-60 text-white text-sm font-bold transition-all"
          >
            {submitting ? 'Publishing...' : t('submitReview')}
          </button>
        </form>
      )}

      {/* Review List */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
          <p className="text-sm font-semibold text-slate-600">{t('noReviewsYet')}</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {reviews.map((rev) => {
            const isOwner = user && String(rev.userId) === String(user.id);
            const dateLabel = rev.createdAt
              ? new Date(rev.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '';

            return (
              <article key={rev._id} className="py-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span
                      style={{ backgroundColor: getBarColor(rev.rating) }}
                      className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-white text-xs font-extrabold"
                    >
                      {rev.rating}
                      <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                    </span>
                    {rev.title && (
                      <h3 className="font-display font-bold text-sm text-slate-900">
                        {rev.title}
                      </h3>
                    )}
                  </div>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => handleDelete(rev._id)}
                      aria-label="Delete your review"
                      className="text-xs font-bold text-red-600 hover:bg-red-50 px-2 py-1 rounded-lg inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-500">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center justify-center">
                      {(rev.userName || 'U').charAt(0).toUpperCase()}
                    </span>
                    <span className="font-bold text-slate-700">{rev.userName}</span>
                    {rev.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-[#059669] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('verifiedPurchase')}
                      </span>
                    )}
                    {dateLabel && <span>· {dateLabel}</span>}
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(helpfulPending[rev._id] || helpfulVoted[rev._id])}
                    onClick={() => handleHelpful(rev._id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                      helpfulVoted[rev._id]
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {t('helpful')} ({rev.helpfulCount || 0})
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
