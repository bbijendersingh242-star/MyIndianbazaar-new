import React from 'react';
import {ChevronRight} from 'lucide-react';
import type {AppRoute, CategoryItem, Listing} from '../types/marketplace';
import {CategoryIcon} from '../components/CategoryIcon';

interface CategoriesPageProps {
  categories: CategoryItem[];
  listings: Listing[];
  language: 'en' | 'hi';
  onNavigate: (route: AppRoute) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({
  categories,
  listings,
  language,
  onNavigate,
}) => {
  const isHi = language === 'hi';

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[#0F1E3C]">
          {isHi ? 'सभी श्रेणियाँ' : 'Marketplace Categories'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isHi
            ? 'खरीदने या बेचने के लिए अपनी श्रेणी चुनें'
            : 'Choose a category to explore local listings near you'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {categories.map((cat) => {
          const count = listings.filter((l) => l.category === cat.name).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate({name: 'search', category: cat.name})}
              className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl bg-white p-4 border border-slate-200/80 text-left hover:border-[#0F1E3C]/40 hover:shadow-xs transition-all"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F1E3C]">
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F1E3C] truncate">
                    {isHi ? cat.nameHi : cat.name}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {isHi ? cat.name : cat.nameHi} · {count} {count === 1 ? 'ad' : 'ads'}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
