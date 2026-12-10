import React, {useMemo, useState} from 'react';
import {RotateCcw, Search, SlidersHorizontal} from 'lucide-react';
import {INDIAN_CITIES} from '../constants/marketplace';
import type {AppRoute, CategoryItem, Listing} from '../types/marketplace';
import {ProductCard} from '../components/ProductCard';

interface SearchPageProps {
  listings: Listing[];
  categories: CategoryItem[];
  favoriteIds: Set<string>;
  initialQuery?: string;
  initialCategory?: string;
  selectedCity: string;
  onCityChange: (city: string) => void;
  onNavigate: (route: AppRoute) => void;
  onToggleFavorite: (listing: Listing) => void;
}

type SortOption = 'newest' | 'price_asc' | 'price_desc';

export const SearchPage: React.FC<SearchPageProps> = ({
  listings,
  categories,
  favoriteIds,
  initialQuery = '',
  initialCategory = '',
  selectedCity,
  onCityChange,
  onNavigate,
  onToggleFavorite,
}) => {
  const [queryText, setQueryText] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory || 'All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showFilters, setShowFilters] = useState(false);

  const filteredListings = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const min = minPrice ? Number(minPrice) : 0;
    const max = maxPrice ? Number(maxPrice) : Infinity;

    const list = listings.filter((item) => {
      if (selectedCity !== 'All India' && item.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      if (category !== 'All' && item.category !== category) {
        return false;
      }
      if (item.price < min || item.price > max) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.description} ${item.category} ${item.city} ${item.locality}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    }
    return list;
  }, [listings, queryText, category, selectedCity, minPrice, maxPrice, sortBy]);

  const resetFilters = () => {
    setQueryText('');
    setCategory('All');
    onCityChange('All India');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('newest');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 pb-24 md:pb-14">
      {/* Search & Sort Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search by product title, brand, locality, or keyword..."
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label="Sort listings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
              showFilters
                ? 'border-[#0F1E3C] bg-[#0F1E3C] text-white'
                : 'border-slate-200 bg-white text-[#0F1E3C] hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>
      </div>

      {/* Expandable Filter Bar */}
      {showFilters && (
        <div className="mt-4 rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F1E3C]"
            >
              <option value="All">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">City</label>
            <select
              value={selectedCity}
              onChange={(e) => onCityChange(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F1E3C]"
            >
              {INDIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Min Price (₹)</label>
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="0"
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-price text-[#0F1E3C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Max Price (₹)</label>
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Any"
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-price text-[#0F1E3C]"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      )}

      {/* Results Header */}
      <div className="mt-6 mb-4 flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <strong className="text-[#0F1E3C] tabular-nums">{filteredListings.length}</strong>{' '}
          {filteredListings.length === 1 ? 'listing' : 'listings'}
          {category !== 'All' ? ` · ${category}` : ''}
          {selectedCity !== 'All India' ? ` · ${selectedCity}` : ''}
        </span>
      </div>

      {filteredListings.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <p className="text-base font-bold text-[#0F1E3C]">No matching products found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing price limits, switching city to All India, or searching another keyword.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#192F59]"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filteredListings.map((listing) => (
            <ProductCard
              key={listing.id}
              listing={listing}
              isFavorite={favoriteIds.has(listing.id)}
              onSelect={(id) => onNavigate({name: 'product', listingId: id})}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
};
