import React, {useEffect, useState} from 'react';
import {Flag, Loader2, ShieldAlert} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {REPORT_REASONS} from '../constants/marketplace';
import {fetchListingById, submitReport} from '../services/marketplaceService';
import type {AppRoute, Listing, ReportReason} from '../types/marketplace';

interface ReportListingPageProps {
  listingId: string;
  onNavigate: (route: AppRoute) => void;
}

export const ReportListingPage: React.FC<ReportListingPageProps> = ({
  listingId,
  onNavigate,
}) => {
  const {user, profile} = useAuth();
  const {showToast} = useToast();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState<ReportReason>('Fraud / Scam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetchListingById(listingId);
        if (active) setListing(res);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [listingId]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-base font-bold text-[#0F1E3C]">Please sign in to report a listing</p>
        <button
          type="button"
          onClick={() => onNavigate({name: 'login'})}
          className="mt-4 min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0F1E3C]" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-base font-bold text-[#0F1E3C]">Listing not found</p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitReport({
        listing,
        reporterId: user.uid,
        reporterName: profile?.displayName || user.displayName || 'User',
        reason,
        details,
      });
      showToast('Report submitted to Indian Bazaar Trust & Safety.', 'success');
      onNavigate({name: 'product', listingId: listing.id});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit report', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="flex items-center gap-3 mb-5">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#D92B2B]">
          <ShieldAlert className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold text-[#0F1E3C]">Report Advertisement</h1>
          <p className="text-xs text-slate-500 truncate max-w-sm">{listing.title}</p>
        </div>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl bg-white p-6 border border-slate-200 space-y-4"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">Select Reason</label>
          <div className="space-y-2">
            {REPORT_REASONS.map((r) => (
              <label
                key={r}
                className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-sm transition-colors ${
                  reason === r
                    ? 'border-[#D92B2B] bg-red-50/40 font-semibold text-[#0F1E3C]'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="accent-[#D92B2B]"
                />
                {r}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Additional Details (Optional)
          </label>
          <textarea
            rows={4}
            maxLength={1000}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Share why this listing appears suspicious or violates marketplace rules..."
            className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-[#0F1E3C]"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate({name: 'product', listingId: listing.id})}
            className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D92B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B82020] disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
            Submit Report
          </button>
        </div>
      </form>
    </div>
  );
};
