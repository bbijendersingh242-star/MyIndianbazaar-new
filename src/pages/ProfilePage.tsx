import React, {useEffect, useState} from 'react';
import {
  Bell,
  Calendar,
  ChevronRight,
  Edit3,
  Heart,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Settings,
  Shield,
  Star,
  User as UserIcon,
} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {STARTER_SHOWCASE_LISTINGS} from '../constants/marketplace';
import {fetchPublicUser, fetchSellerListings} from '../services/marketplaceService';
import {ProductCard} from '../components/ProductCard';
import type {AppRoute, Listing, UserPublicProfile} from '../types/marketplace';

interface ProfilePageProps {
  targetUserId?: string;
  favoriteIds: Set<string>;
  onNavigate: (route: AppRoute) => void;
  onToggleFavorite: (listing: Listing) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  targetUserId,
  favoriteIds,
  onNavigate,
  onToggleFavorite,
}) => {
  const {user, profile, isAdmin, logout} = useAuth();
  const {showToast, confirmAction} = useToast();

  const isOwnProfile = !targetUserId || targetUserId === user?.uid;
  const effectiveUid = isOwnProfile ? user?.uid : targetUserId;

  const [publicProfile, setPublicProfile] = useState<UserPublicProfile | null>(null);
  const [sellerListings, setSellerListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!effectiveUid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    void (async () => {
      try {
        if (effectiveUid.startsWith('showcase_seller_')) {
          const p = await fetchPublicUser(effectiveUid);
          const ads = STARTER_SHOWCASE_LISTINGS.filter((s) => s.sellerId === effectiveUid);
          if (active) {
            setPublicProfile(p);
            setSellerListings(ads);
          }
          return;
        }

        const [p, ads] = await Promise.all([
          isOwnProfile && profile ? Promise.resolve(profile) : fetchPublicUser(effectiveUid),
          fetchSellerListings(effectiveUid),
        ]);
        if (active) {
          setPublicProfile(p);
          setSellerListings(ads.filter((a) => isOwnProfile || a.status === 'active'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [effectiveUid, isOwnProfile, profile]);

  if (isOwnProfile && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-[#0F1E3C]">
          <UserIcon className="h-8 w-8" />
        </div>
        <h2 className="mt-4 font-display text-xl font-bold text-[#0F1E3C]">
          Your Indian Bazaar Profile
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Sign in to post ads, chat with buyers and sellers, and manage your account.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => onNavigate({name: 'login'})}
            className="min-h-[44px] rounded-xl bg-[#D92B2B] px-6 py-2.5 text-sm font-semibold text-white"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate({name: 'signup'})}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-[#0F1E3C]"
          >
            Create Account
          </button>
        </div>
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

  const displayProfile = isOwnProfile ? profile || publicProfile : publicProfile;
  const memberYear = (() => {
    const ts = displayProfile?.createdAt;
    if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as {toDate: () => Date}).toDate === 'function') {
      return (ts as {toDate: () => Date}).toDate().toLocaleDateString('en-IN', {
        month: 'short',
        year: 'numeric',
      });
    }
    return '2026';
  })();

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'Sign out of Indian Bazaar?',
      message: 'You can sign back in anytime with your email, mobile, or Google account.',
      confirmLabel: 'Sign Out',
    });
    if (!ok) return;
    await logout();
    showToast('Signed out.', 'info');
    onNavigate({name: 'home'});
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 pb-24 md:pb-14 space-y-6">
      {/* Header Card */}
      <div className="rounded-2xl bg-white p-6 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          {displayProfile?.photoURL ? (
            <img
              src={displayProfile.photoURL}
              alt={displayProfile.displayName}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0F1E3C] text-white text-xl font-bold">
              {(displayProfile?.displayName || 'U').slice(0, 1).toUpperCase()}
            </span>
          )}
          <div>
            <h1 className="font-display text-xl font-bold text-[#0F1E3C]">
              {displayProfile?.displayName || user?.displayName || 'Marketplace Member'}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#D92B2B]" />
                {displayProfile?.city || 'India'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Member since {memberYear}
              </span>
              {displayProfile?.rating !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {displayProfile.rating.toFixed(1)}
                  </span>
                </>
              )}
            </div>
            {displayProfile?.bio && (
              <p className="mt-2 text-sm text-slate-600 max-w-xl">{displayProfile.bio}</p>
            )}
          </div>
        </div>

        {isOwnProfile && (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({name: 'edit-profile'})}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-[#0F1E3C] hover:bg-slate-50"
            >
              <Edit3 className="h-4 w-4" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-red-200 px-4 text-xs font-semibold text-[#D92B2B] hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        )}
      </div>

      {/* Own Account Menu */}
      {isOwnProfile && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            {
              label: 'My Advertisements',
              desc: `${sellerListings.length} posted`,
              icon: Package,
              route: {name: 'my-listings'} as AppRoute,
            },
            {
              label: 'Saved Favorites',
              desc: `${favoriteIds.size} bookmarked`,
              icon: Heart,
              route: {name: 'favorites'} as AppRoute,
            },
            {
              label: 'My Chats',
              desc: 'Buyer & seller conversations',
              icon: MessageCircle,
              route: {name: 'chats'} as AppRoute,
            },
            {
              label: 'Notifications',
              desc: 'Alerts & message updates',
              icon: Bell,
              route: {name: 'notifications'} as AppRoute,
            },
            {
              label: 'Account Settings & APK Guide',
              desc: 'Language, PWA install & setup',
              icon: Settings,
              route: {name: 'settings'} as AppRoute,
            },
            ...(isAdmin
              ? [
                  {
                    label: 'Admin Dashboard',
                    desc: 'Moderation, users & reports',
                    icon: Shield,
                    route: {name: 'admin'} as AppRoute,
                  },
                ]
              : []),
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.route)}
                className="flex min-h-[68px] items-center justify-between gap-3 rounded-2xl bg-white p-4 border border-slate-200 text-left hover:border-[#0F1E3C]/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F1E3C]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F1E3C] truncate">{item.label}</p>
                    <p className="text-xs text-slate-500 truncate">{item.desc}</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            );
          })}
        </div>
      )}

      {/* Seller's Public Listings */}
      <section>
        <h2 className="font-display text-lg font-bold text-[#0F1E3C] mb-4">
          {isOwnProfile ? 'Your Recent Listings' : `Listings by ${displayProfile?.displayName || 'Seller'}`}
        </h2>
        {sellerListings.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
            No active advertisements posted yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {sellerListings.map((item) => (
              <ProductCard
                key={item.id}
                listing={item}
                isFavorite={favoriteIds.has(item.id)}
                onSelect={(id) => onNavigate({name: 'product', listingId: id})}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
