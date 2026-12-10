import React, {useState} from 'react';
import {ArrowRight, MapPin, Plus, Search} from 'lucide-react';
import {HERO_BANNER_IMAGE, INDIAN_CITIES} from '../constants/marketplace';
import type {AppRoute, CategoryItem, Listing} from '../types/marketplace';
import {CategoryIcon} from '../components/CategoryIcon';
import {ProductCard} from '../components/ProductCard';
import {PWAInstallButton} from '../components/Navbar';

interface HomePageProps {
  listings: Listing[];
  categories: CategoryItem[];
  favoriteIds: Set<string>;
  recentlyViewedIds: string[];
  selectedCity: string;
  language: 'en' | 'hi';
  loading: boolean;
  onCityChange: (city: string) => void;
  onNavigate: (route: AppRoute) => void;
  onToggleFavorite: (listing: Listing) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  listings,
  categories,
  favoriteIds,
  recentlyViewedIds,
  selectedCity,
  language,
  loading,
  onCityChange,
  onNavigate,
  onToggleFavorite,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const isHi = language === 'hi';

  const cityFiltered =
    selectedCity === 'All India'
      ? listings
      : listings.filter((item) => item.city.toLowerCase() === selectedCity.toLowerCase());

  const featuredListings = cityFiltered.filter((l) => l.featured).slice(0, 4);
  const latestListings = cityFiltered.slice(0, 8);
  const recommendedListings = [...cityFiltered]
    .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
    .slice(0, 4);

  const recentlyViewedListings = recentlyViewedIds
    .map((id) => listings.find((l) => l.id === id))
    .filter((item): item is Listing => Boolean(item))
    .slice(0, 4);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({name: 'search', query: searchInput.trim()});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pb-24 md:pb-14">
      {/* Search & Location Toolbar */}
      <section className="pt-4 pb-5">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative sm:w-52 shrink-0">
            <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#D92B2B]" />
            <select
              aria-label="Select City"
              value={selectedCity}
              onChange={(e) => onCityChange(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm font-semibold text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
            >
              {INDIAN_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                isHi
                  ? 'मोबाइल, बाइक, फ़र्नीचर या प्रॉपर्टी खोजें...'
                  : 'Search phones, bikes, cars, furniture, flats...'
              }
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-24 text-sm text-[#0F1E3C] placeholder:text-slate-400 focus:border-[#0F1E3C] focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 min-h-[36px] rounded-lg bg-[#0F1E3C] px-4 text-xs font-semibold text-white hover:bg-[#192F59] transition-colors"
            >
              {isHi ? 'खोजें' : 'Search'}
            </button>
          </div>

          <PWAInstallButton compact />
        </form>
      </section>

      {/* Storefront Hero Banner */}
      <section className="overflow-hidden rounded-2xl bg-[#0F1E3C] text-white border border-slate-200/40">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center p-6 sm:p-10">
            <p className="text-xs font-semibold text-amber-400 tracking-wide">
              {selectedCity === 'All India'
                ? "India's Apna Buy & Sell Market"
                : `${selectedCity} Local Marketplace`}
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance leading-tight">
              {isHi
                ? 'अपने शहर में भरोसेमंद खरीद-बिक्री शुरू करें'
                : 'Buy & Sell Directly Across Your Neighbourhood'}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              {isHi
                ? 'मोबाइल, गाड़ियाँ, फ़र्नीचर और प्रॉपर्टी सीधे मालिक से खरीदें — बिना किसी कमीशन के।'
                : 'Zero middlemen. Chat directly with verified local sellers in rupees across 14 everyday categories.'}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate({name: 'post'})}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D92B2B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#BC2020] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                {isHi ? 'मुफ़्त विज्ञापन डालें' : 'Post Free Ad'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate({name: 'search'})}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
              >
                {isHi ? 'सभी विज्ञापन देखें' : 'Browse All Ads'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[210px] lg:min-h-[300px] bg-slate-800">
            <img
              src={HERO_BANNER_IMAGE}
              alt="Curated pre-owned items on a sunlit teak wood table in India"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F1E3C]/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0F1E3C]/60 lg:via-transparent lg:to-transparent" />
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F1E3C]">
            {isHi ? 'लोकप्रिय श्रेणियाँ' : 'Browse Categories'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate({name: 'categories'})}
            className="text-xs font-semibold text-[#D92B2B] hover:underline whitespace-nowrap"
          >
            {isHi ? 'सभी देखें' : 'View all 14'}
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 md:grid md:grid-cols-7 md:overflow-visible">
          {categories.slice(0, 7).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate({name: 'search', category: cat.name})}
              className="group flex min-w-[96px] md:min-w-0 flex-col items-center justify-center rounded-2xl bg-white p-3.5 border border-slate-200/80 text-center hover:border-[#0F1E3C]/40 hover:shadow-xs transition-all"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-[#0F1E3C] group-hover:bg-[#0F1E3C] group-hover:text-white transition-colors">
                <CategoryIcon name={cat.icon} className="h-5 w-5" />
              </span>
              <span className="mt-2 text-xs font-semibold text-slate-800 line-clamp-1">
                {isHi ? cat.nameHi : cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Featured & Latest Listings */}
      <section className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F1E3C]">
              {featuredListings.length > 0
                ? isHi
                  ? 'फ़ीचर्ड और ताज़ा विज्ञापन'
                  : 'Fresh Recommendations'
                : isHi
                  ? 'ताज़ा विज्ञापन'
                  : 'Latest Advertisements'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedCity === 'All India'
                ? 'Verified local listings across India'
                : `Showing listings in ${selectedCity}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({name: 'search'})}
            className="text-xs font-semibold text-[#0F1E3C] hover:text-[#D92B2B] whitespace-nowrap"
          >
            {isHi ? 'और देखें →' : 'See all →'}
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl bg-white border border-slate-200/70 animate-pulse"
              />
            ))}
          </div>
        ) : latestListings.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center">
            <p className="text-sm font-semibold text-[#0F1E3C]">
              No active listings found in {selectedCity} yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Switch to All India or post the very first ad in {selectedCity}.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => onCityChange('All India')}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-[#0F1E3C] hover:bg-slate-50"
              >
                Show All India
              </button>
              <button
                type="button"
                onClick={() => onNavigate({name: 'post'})}
                className="min-h-[42px] rounded-xl bg-[#D92B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B82020]"
              >
                Post Free Ad
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {latestListings.map((listing) => (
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
      </section>

      {/* Recently Viewed (shown only when user has viewed items) */}
      {recentlyViewedListings.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#0F1E3C]">
              {isHi ? 'हाल ही में देखे गए' : 'Recently Viewed'}
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {recentlyViewedListings.map((listing) => (
              <ProductCard
                key={listing.id}
                listing={listing}
                isFavorite={favoriteIds.has(listing.id)}
                onSelect={(id) => onNavigate({name: 'product', listingId: id})}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        </section>
      )}

      {/* Popular Picks */}
      {recommendedListings.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#0F1E3C]">
              {isHi ? 'लोकप्रिय उत्पाद' : 'Popular Across Indian Bazaar'}
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {recommendedListings.map((listing) => (
              <ProductCard
                key={`rec_${listing.id}`}
                listing={listing}
                isFavorite={favoriteIds.has(listing.id)}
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
