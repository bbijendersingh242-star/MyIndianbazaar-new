import React, {useEffect, useState} from 'react';
import {Edit3, Loader2, Plus, Trash2} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {formatINR, formatRelativeDate} from '../constants/marketplace';
import {deleteListing, fetchSellerListings} from '../services/marketplaceService';
import type {AppRoute, Listing} from '../types/marketplace';

interface MyListingsPageProps {
  onNavigate: (route: AppRoute) => void;
  onRefreshGlobal: () => Promise<void>;
}

export const MyListingsPage: React.FC<MyListingsPageProps> = ({
  onNavigate,
  onRefreshGlobal,
}) => {
  const {user} = useAuth();
  const {showToast, confirmAction} = useToast();

  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'active' | 'sold'>('all');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    void (async () => {
      try {
        const res = await fetchSellerListings(user.uid);
        if (active) setItems(res);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-[#0F1E3C]">Sign in to view your ads</h2>
        <button
          type="button"
          onClick={() => onNavigate({name: 'login'})}
          className="mt-5 min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </button>
      </div>
    );
  }

  const filtered = items.filter((i) => (tab === 'all' ? true : i.status === tab));

  const handleDelete = async (id: string) => {
    const ok = await confirmAction({
      title: 'Delete this listing?',
      message: 'This action cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await deleteListing(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    await onRefreshGlobal();
    showToast('Listing removed.', 'success');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F1E3C]">My Advertisements</h1>
          <p className="mt-1 text-sm text-slate-500">Manage your active, sold, and removed listings</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({name: 'post'})}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D92B2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B82020]"
        >
          <Plus className="h-4 w-4" />
          Post New Ad
        </button>
      </div>

      <div className="inline-flex rounded-xl bg-slate-100 p-1 mb-6">
        {(['all', 'active', 'sold'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold capitalize transition-colors ${
              tab === t ? 'bg-white text-[#0F1E3C] shadow-xs' : 'text-slate-600'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#0F1E3C]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <p className="text-base font-bold text-[#0F1E3C]">No advertisements here yet</p>
          <p className="mt-1 text-sm text-slate-500">Post an item you no longer need and reach local buyers.</p>
          <button
            type="button"
            onClick={() => onNavigate({name: 'post'})}
            className="mt-5 min-h-[44px] rounded-xl bg-[#D92B2B] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Post Your First Ad
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white p-4 border border-slate-200"
            >
              <button
                type="button"
                onClick={() => onNavigate({name: 'product', listingId: item.id})}
                className="flex items-center gap-4 text-left min-w-0 flex-1"
              >
                <img
                  src={item.images?.[0]}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-20 w-24 shrink-0 rounded-xl object-cover bg-slate-100"
                />
                <div className="min-w-0">
                  <p className="font-price text-base font-bold text-[#0F1E3C]">
                    {formatINR(item.price)}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    <span className="capitalize font-semibold text-[#0F1E3C]">{item.status}</span>
                    {' · '}
                    {item.city}
                    {' · '}
                    {formatRelativeDate(item.createdAt)}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate({name: 'edit', listingId: item.id})}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-[#0F1E3C] hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3.5 text-xs font-semibold text-[#D92B2B] hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
