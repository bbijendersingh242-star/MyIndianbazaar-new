import React, {useCallback, useEffect, useState} from 'react';
import {
  Ban,
  CheckCircle2,
  Database,
  Loader2,
  Plus,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {formatINR} from '../constants/marketplace';
import {
  adminFetchDashboardData,
  adminResolveReport,
  adminSeedMarketplace,
  adminToggleUserBlock,
  adminUpdateListingStatus,
  adminUpsertCategory,
} from '../services/marketplaceService';
import type {
  AppRoute,
  CategoryItem,
  Listing,
  ReportItem,
  UserPublicProfile,
} from '../types/marketplace';

interface AdminDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onRefreshGlobal: () => Promise<void>;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  onNavigate,
  onRefreshGlobal,
}) => {
  const {user, profile, isAdmin} = useAuth();
  const {showToast, confirmAction} = useToast();

  const [tab, setTab] = useState<'overview' | 'reports' | 'listings' | 'users' | 'categories'>('overview');
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState<Listing[]>([]);
  const [users, setUsers] = useState<UserPublicProfile[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [seeding, setSeeding] = useState(false);

  const [newCatName, setNewCatName] = useState('');
  const [newCatHi, setNewCatHi] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminFetchDashboardData();
      setListings(data.listings);
      setUsers(data.users);
      setReports(data.reports);
      setCategories(data.categories);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin data', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (isAdmin) {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadData]);

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Shield className="mx-auto h-12 w-12 text-[#D92B2B]" />
        <h2 className="mt-4 font-display text-xl font-bold text-[#0F1E3C]">
          Restricted Admin Console
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Administrator privileges are strictly enforced by Firestore Security Rules. Normal user
          accounts cannot access moderation controls.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({name: 'home'})}
          className="mt-6 min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Marketplace
        </button>
      </div>
    );
  }

  const openReports = reports.filter((r) => r.status === 'open').length;
  const activeAds = listings.filter((l) => l.status === 'active').length;
  const blockedUsers = users.filter((u) => u.isBlocked).length;

  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      await adminSeedMarketplace(user.uid, profile?.displayName || 'Indian Bazaar Official');
      await loadData();
      await onRefreshGlobal();
      showToast('Starter categories & listings published to Firestore.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seeding failed', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleRemoveListing = async (listingId: string) => {
    const ok = await confirmAction({
      title: 'Remove this advertisement?',
      message: 'This marks the listing as removed and hides it from all marketplace feeds.',
      confirmLabel: 'Remove Listing',
      destructive: true,
    });
    if (!ok) return;
    await adminUpdateListingStatus(listingId, 'removed');
    setListings((prev) => prev.map((l) => (l.id === listingId ? {...l, status: 'removed'} : l)));
    await onRefreshGlobal();
    showToast('Listing removed.', 'success');
  };

  const handleToggleFeatured = async (listing: Listing) => {
    const nextFeatured = !listing.featured;
    await adminUpdateListingStatus(listing.id, listing.status, nextFeatured);
    setListings((prev) =>
      prev.map((l) => (l.id === listing.id ? {...l, featured: nextFeatured} : l)),
    );
    await onRefreshGlobal();
    showToast(nextFeatured ? 'Listing featured on Home.' : 'Removed from featured.', 'success');
  };

  const handleToggleBlockUser = async (target: UserPublicProfile) => {
    if (target.uid === user.uid) {
      showToast('You cannot block your own admin account.', 'error');
      return;
    }
    const nextBlocked = !target.isBlocked;
    await adminToggleUserBlock(target.uid, nextBlocked);
    setUsers((prev) => prev.map((u) => (u.uid === target.uid ? {...u, isBlocked: nextBlocked} : u)));
    showToast(nextBlocked ? `${target.displayName} blocked.` : `${target.displayName} unblocked.`, 'success');
  };

  const handleResolveReport = async (report: ReportItem, action: 'action_taken' | 'dismissed') => {
    if (action === 'action_taken') {
      await adminUpdateListingStatus(report.listingId, 'removed');
    }
    await adminResolveReport(
      report.id,
      action,
      action === 'action_taken' ? 'Listing removed by admin.' : 'Reviewed and dismissed.',
    );
    await loadData();
    await onRefreshGlobal();
    showToast('Report updated.', 'success');
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const id = newCatName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 40);
    await adminUpsertCategory({
      id,
      name: newCatName.trim(),
      nameHi: newCatHi.trim() || newCatName.trim(),
      icon: 'Package',
      order: categories.length + 1,
      isActive: true,
    });
    setNewCatName('');
    setNewCatHi('');
    await loadData();
    await onRefreshGlobal();
    showToast('Category added.', 'success');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 pb-24 md:pb-14 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F1E3C]">Admin Moderation Console</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage listings, review fraud reports, block abusive accounts, and configure categories
          </p>
        </div>

        <button
          type="button"
          disabled={seeding}
          onClick={() => void handleSeedStarter()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0F1E3C] px-4 text-xs font-semibold text-white hover:bg-[#192F59] disabled:opacity-60"
        >
          {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
          Publish Starter Categories & Ads
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 border border-slate-200">
          <p className="text-xs font-medium text-slate-500">Active Advertisements</p>
          <p className="mt-1 font-price text-2xl font-bold text-[#0F1E3C]">{activeAds}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-slate-200">
          <p className="text-xs font-medium text-slate-500">Registered Users</p>
          <p className="mt-1 font-price text-2xl font-bold text-[#0F1E3C]">{users.length}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-slate-200">
          <p className="text-xs font-medium text-slate-500">Open Fraud Reports</p>
          <p className="mt-1 font-price text-2xl font-bold text-[#D92B2B]">{openReports}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-slate-200">
          <p className="text-xs font-medium text-slate-500">Blocked Accounts</p>
          <p className="mt-1 font-price text-2xl font-bold text-[#0F1E3C]">{blockedUsers}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar rounded-xl bg-slate-100 p-1">
        {(['overview', 'reports', 'listings', 'users', 'categories'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`min-h-[38px] shrink-0 rounded-lg px-4 text-xs font-semibold capitalize transition-colors ${
              tab === t ? 'bg-white text-[#0F1E3C] shadow-xs' : 'text-slate-600'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#0F1E3C]" />
        </div>
      ) : (
        <>
          {(tab === 'overview' || tab === 'reports') && (
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0F1E3C]">
                  Reported Advertisements ({reports.length})
                </h2>
              </div>
              {reports.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">No reports submitted yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F1E3C]">
                          {rep.listingTitle} · <span className="text-[#D92B2B]">{rep.reason}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Reported by {rep.reporterName} · Status:{' '}
                          <strong className="uppercase">{rep.status}</strong>
                        </p>
                        {rep.details && (
                          <p className="mt-1 text-xs text-slate-600">{rep.details}</p>
                        )}
                      </div>

                      {rep.status === 'open' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleResolveReport(rep, 'action_taken')}
                            className="min-h-[38px] rounded-xl bg-[#D92B2B] px-3.5 text-xs font-semibold text-white hover:bg-[#B82020]"
                          >
                            Remove Ad
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleResolveReport(rep, 'dismissed')}
                            className="min-h-[38px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(tab === 'overview' || tab === 'listings') && (
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="font-display text-base font-bold text-[#0F1E3C]">
                  Manage Listings ({listings.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {listings.slice(0, 25).map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.images?.[0]}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-14 w-16 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F1E3C] truncate">{item.title}</p>
                        <p className="text-xs text-slate-500">
                          <span className="font-price font-semibold text-[#0F1E3C]">
                            {formatINR(item.price)}
                          </span>
                          {' · '}
                          {item.sellerName}
                          {' · '}
                          {item.city}
                          {' · '}
                          <span className="uppercase font-semibold">{item.status}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleFeatured(item)}
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-3 text-xs font-semibold ${
                          item.featured
                            ? 'border-amber-300 bg-amber-50 text-amber-800'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {item.featured ? 'Featured' : 'Feature'}
                      </button>
                      {item.status !== 'removed' && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveListing(item.id)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-red-200 px-3 text-xs font-semibold text-[#D92B2B] hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="font-display text-base font-bold text-[#0F1E3C]">
                  Manage Accounts ({users.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {users.map((u) => (
                  <div
                    key={u.uid}
                    className="p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F1E3C]">{u.displayName}</p>
                      <p className="text-xs text-slate-500">
                        {u.city} · {u.isBlocked ? 'Blocked' : 'Active'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleBlockUser(u)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold ${
                        u.isBlocked
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-red-50 text-[#D92B2B] border border-red-200'
                      }`}
                    >
                      {u.isBlocked ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Unblock
                        </>
                      ) : (
                        <>
                          <Ban className="h-3.5 w-3.5" />
                          Block Account
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="rounded-2xl bg-white p-5 border border-slate-200 space-y-5">
              <h2 className="font-display text-base font-bold text-[#0F1E3C]">
                Marketplace Categories ({categories.length})
              </h2>

              <form onSubmit={(e) => void handleAddCategory(e)} className="flex flex-wrap gap-2.5">
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="English Name (e.g., Musical Instruments)"
                  className="flex-1 min-w-[200px] min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-sm"
                />
                <input
                  type="text"
                  value={newCatHi}
                  onChange={(e) => setNewCatHi(e.target.value)}
                  placeholder="Hindi Name (optional)"
                  className="flex-1 min-w-[180px] min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0F1E3C] px-4 text-xs font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Add Category
                </button>
              </form>

              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {categories.map((cat) => (
                  <div key={cat.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#0F1E3C]">{cat.name}</p>
                      <p className="text-xs text-slate-500">{cat.nameHi}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpsertCategory({...cat, isActive: !cat.isActive});
                        await loadData();
                        await onRefreshGlobal();
                      }}
                      className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold border ${
                        cat.isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
