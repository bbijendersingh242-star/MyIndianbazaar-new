import React from 'react';
import {Heart, MapPin, Package, Trash2} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {formatINR} from '../constants/marketplace';
import type {AppRoute, FavoriteItem, Listing} from '../types/marketplace';

interface FavoritesPageProps {
  favorites: FavoriteItem[];
  onNavigate: (route: AppRoute) => void;
  onRemoveFavorite: (listing: Listing) => void;
}

export const FavoritesPage: React.FC<FavoritesPageProps> = ({
  favorites,
  onNavigate,
  onRemoveFavorite,
}) => {
  const {user} = useAuth();

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Heart className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-[#0F1E3C]">Save Your Favorite Deals</h2>
        <p className="mt-1 text-sm text-slate-500">Sign in to bookmark listings and view them across devices.</p>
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

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[#0F1E3C]">Saved Favorites</h1>
        <p className="mt-1 text-sm text-slate-500">Items you bookmarked for later comparison</p>
      </div>

      {favorites.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <Heart className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-bold text-[#0F1E3C]">No favorites saved yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Tap the heart icon on any product to save it here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({name: 'home'})}
            className="mt-5 min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Explore Listings
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favorites.map((fav) => (
            <div
              key={fav.listingId}
              className="flex flex-col overflow-hidden rounded-2xl bg-white border border-slate-200"
            >
              <button
                type="button"
                onClick={() => onNavigate({name: 'product', listingId: fav.listingId})}
                className="aspect-[4/3] w-full bg-slate-100 overflow-hidden"
              >
                {fav.image ? (
                  <img
                    src={fav.image}
                    alt={fav.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-400">
                    <Package className="h-8 w-8" />
                  </div>
                )}
              </button>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <button
                  type="button"
                  onClick={() => onNavigate({name: 'product', listingId: fav.listingId})}
                  className="text-left"
                >
                  <p className="font-price text-base font-bold text-[#0F1E3C]">
                    {formatINR(fav.price)}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 line-clamp-2">
                    {fav.title}
                  </h3>
                  <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {fav.city}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onRemoveFavorite({
                      id: fav.listingId,
                      title: fav.title,
                      price: fav.price,
                      city: fav.city,
                      images: fav.image ? [fav.image] : [],
                      sellerId: '',
                      sellerName: '',
                      description: '',
                      negotiable: false,
                      category: '',
                      condition: 'Used',
                      locality: '',
                      status: 'active',
                      featured: false,
                      createdAt: fav.createdAt,
                      updatedAt: fav.createdAt,
                    })
                  }
                  className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-[#D92B2B] hover:border-red-200 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
