import React, {useState} from 'react';
import {Heart, MapPin, Package} from 'lucide-react';
import type {Listing} from '../types/marketplace';
import {formatINR, formatRelativeDate} from '../constants/marketplace';

interface ProductCardProps {
  listing: Listing;
  isFavorite: boolean;
  onSelect: (listingId: string) => void;
  onToggleFavorite: (listing: Listing) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  listing,
  isFavorite,
  onSelect,
  onToggleFavorite,
}) => {
  const [imgError, setImgError] = useState(false);
  const coverImage = listing.images?.[0];

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-white border border-slate-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <button
          type="button"
          onClick={() => onSelect(listing.id)}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F1E3C]"
          aria-label={`View ${listing.title}`}
        >
          {coverImage && !imgError ? (
            <img
              src={coverImage}
              alt={listing.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-4 text-slate-400">
              <Package className="h-8 w-8 stroke-[1.5]" />
              <span className="mt-1.5 text-xs font-medium text-slate-500 line-clamp-1">
                {listing.category}
              </span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(listing);
          }}
          aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          className="absolute top-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-sm backdrop-blur-xs transition-colors hover:bg-white"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              isFavorite ? 'fill-[#D92B2B] text-[#D92B2B]' : 'text-slate-600'
            }`}
          />
        </button>

        {listing.status === 'sold' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0F1E3C]/65">
            <span className="rounded-lg bg-white px-3 py-1 text-xs font-bold tracking-wide text-[#0F1E3C]">
              SOLD
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onSelect(listing.id)}
        className="flex flex-1 flex-col justify-between p-3.5 text-left"
      >
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-price text-base font-bold text-[#0F1E3C]">
              {formatINR(listing.price)}
            </p>
            {listing.featured && (
              <span className="text-[11px] font-semibold text-amber-700 shrink-0">Featured</span>
            )}
          </div>

          <h3 className="mt-1 text-sm font-semibold text-slate-900 line-clamp-2 leading-snug">
            {listing.title}
          </h3>
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {listing.locality}, {listing.city}
            </span>
          </span>
          <span className="shrink-0 tabular-nums">{formatRelativeDate(listing.createdAt)}</span>
        </div>
      </button>
    </article>
  );
};
