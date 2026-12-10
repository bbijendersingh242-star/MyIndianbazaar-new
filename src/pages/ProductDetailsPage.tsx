import React, {useEffect, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Flag,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  Star,
  User as UserIcon,
} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {formatINR, formatRelativeDate} from '../constants/marketplace';
import {
  fetchListingById,
  fetchPublicUser,
  getOrCreateChatThread,
} from '../services/marketplaceService';
import type {AppRoute, Listing, UserPublicProfile} from '../types/marketplace';
import {ProductCard} from '../components/ProductCard';

interface ProductDetailsPageProps {
  listingId: string;
  allListings: Listing[];
  favoriteIds: Set<string>;
  onNavigate: (route: AppRoute) => void;
  onToggleFavorite: (listing: Listing) => void;
  onMarkViewed: (listingId: string) => void;
}

export const ProductDetailsPage: React.FC<ProductDetailsPageProps> = ({
  listingId,
  allListings,
  favoriteIds,
  onNavigate,
  onToggleFavorite,
  onMarkViewed,
}) => {
  const {user, profile} = useAuth();
  const {showToast} = useToast();

  const [listing, setListing] = useState<Listing | null>(null);
  const [seller, setSeller] = useState<UserPublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);
  const [startingChat, setStartingChat] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActivePhoto(0);
    onMarkViewed(listingId);

    void (async () => {
      try {
        const fetched = await fetchListingById(listingId);
        if (!active) return;
        setListing(fetched);
        if (fetched) {
          const sellerProfile = await fetchPublicUser(fetched.sellerId);
          if (active) setSeller(sellerProfile);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [listingId, onMarkViewed]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0F1E3C]" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-[#0F1E3C]">Listing not found</h2>
        <p className="mt-2 text-sm text-slate-500">This advertisement may have been removed or sold.</p>
        <button
          type="button"
          onClick={() => onNavigate({name: 'home'})}
          className="mt-6 min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const isOwner = user?.uid === listing.sellerId;
  const isSaved = favoriteIds.has(listing.id);
  const photos = listing.images?.length ? listing.images : [];
  const related = allListings
    .filter((item) => item.id !== listing.id && item.category === listing.category)
    .slice(0, 4);

  const handleStartChat = async () => {
    if (!user) {
      showToast('Please sign in to chat with the seller.', 'info');
      onNavigate({name: 'login'});
      return;
    }
    if (isOwner) {
      onNavigate({name: 'edit', listingId: listing.id});
      return;
    }
    setStartingChat(true);
    try {
      const chatId = await getOrCreateChatThread({
        listing,
        buyerId: user.uid,
        buyerName: profile?.displayName || user.displayName || 'Buyer',
        buyerPhoto: profile?.photoURL || user.photoURL || undefined,
      });
      onNavigate({name: 'chat', chatId});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start chat', 'error');
    } finally {
      setStartingChat(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 pb-28 md:pb-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Photo Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100 border border-slate-200">
            {photos[activePhoto] ? (
              <img
                src={photos[activePhoto]}
                alt={`${listing.title} photo ${activePhoto + 1}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain bg-slate-950/5"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-slate-400">
                <Package className="h-12 w-12" />
              </div>
            )}

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActivePhoto((p) => (p - 1 + photos.length) % photos.length)}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0F1E3C] shadow-sm hover:bg-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActivePhoto((p) => (p + 1) % photos.length)}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0F1E3C] shadow-sm hover:bg-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
              {photos.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhoto(idx)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                    activePhoto === idx ? 'border-[#D92B2B]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Description Card */}
          <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200">
            <h2 className="font-display text-base font-bold text-[#0F1E3C]">Product Description</h2>
            <p className="mt-3 whitespace-pre-line text-sm text-slate-700 leading-relaxed">
              {listing.description}
            </p>
          </div>
        </div>

        {/* Right: Contiguous Purchase & Seller Module */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-price text-2xl sm:text-3xl font-extrabold text-[#0F1E3C]">
                  {formatINR(listing.price)}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {listing.negotiable ? 'Price negotiable' : 'Fixed price'} · {listing.condition}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleFavorite(listing)}
                aria-label="Toggle favorite"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50"
              >
                <Heart
                  className={`h-5 w-5 ${isSaved ? 'fill-[#D92B2B] text-[#D92B2B]' : 'text-slate-600'}`}
                />
              </button>
            </div>

            <h1 className="mt-3 font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {listing.title}
            </h1>

            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                <MapPin className="h-3.5 w-3.5 text-[#D92B2B]" />
                {listing.locality}, {listing.city}
              </span>
              <span aria-hidden="true">·</span>
              <span>{listing.category}</span>
              <span aria-hidden="true">·</span>
              <span>Posted {formatRelativeDate(listing.createdAt)}</span>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => onNavigate({name: 'edit', listingId: listing.id})}
                  className="flex-1 flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#192F59]"
                >
                  <Edit3 className="h-4 w-4" />
                  Edit Advertisement
                </button>
              ) : (
                <button
                  type="button"
                  disabled={startingChat}
                  onClick={() => void handleStartChat()}
                  className="flex-1 flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#D92B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B82020] disabled:opacity-60"
                >
                  {startingChat ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <MessageCircle className="h-4 w-4" />
                      Chat with Seller
                    </>
                  )}
                </button>
              )}

              {!isOwner && (
                <button
                  type="button"
                  onClick={() =>
                    user ? onNavigate({name: 'report', listingId: listing.id}) : onNavigate({name: 'login'})
                  }
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Flag className="h-4 w-4" />
                  Report
                </button>
              )}
            </div>
          </div>

          {/* Seller Card */}
          <div className="rounded-2xl bg-white p-5 border border-slate-200">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {seller?.photoURL || listing.sellerPhoto ? (
                  <img
                    src={seller?.photoURL || listing.sellerPhoto}
                    alt={listing.sellerName}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0F1E3C] text-white">
                    <UserIcon className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F1E3C] truncate">
                    {seller?.displayName || listing.sellerName}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                    <span>{seller?.city || listing.city}</span>
                    {seller?.rating !== undefined && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {seller.rating.toFixed(1)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate({name: 'profile', userId: listing.sellerId})}
                className="min-h-[40px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-[#0F1E3C] hover:bg-slate-50 whitespace-nowrap"
              >
                View Profile
              </button>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
              <span>Meet in a safe public place & inspect the item before paying.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-lg font-bold text-[#0F1E3C] mb-4">
            Related in {listing.category}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                listing={item}
                isFavorite={favoriteIds.has(item.id)}
                onSelect={(id) => onNavigate({name: 'product', listingId: id})}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
