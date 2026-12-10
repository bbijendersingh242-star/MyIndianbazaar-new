import React, {useState} from 'react';
import {
  ArrowLeft,
  Bell,
  Download,
  Home,
  LayoutGrid,
  MessageCircle,
  Plus,
  Search,
  User as UserIcon,
  WifiOff,
} from 'lucide-react';
import {BrandLogo} from './BrandLogo';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import type {AppRoute} from '../types/marketplace';

interface NavbarProps {
  currentRoute: AppRoute;
  unreadChats: number;
  unreadNotifications: number;
  language: 'en' | 'hi';
  canGoBack: boolean;
  onNavigate: (route: AppRoute) => void;
  onGoBack: () => void;
}

export const PWAInstallButton: React.FC<{compact?: boolean}> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F1E3C] text-white font-semibold hover:bg-[#192F59] transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="h-4 w-4" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0F1E3C] hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          Install on iPhone
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
              <h3 className="text-base font-bold text-[#0F1E3C]">Install Indian Bazaar</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari.<br />
                2. Scroll down and select <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F1E3C] py-2.5 text-sm font-semibold text-white"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline Mode — Showing cached marketplace data</span>
    </div>
  );
};

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  unreadChats,
  unreadNotifications,
  language,
  canGoBack,
  onNavigate,
  onGoBack,
}) => {
  const isHi = language === 'hi';

  const navLinkClass = (active: boolean) =>
    `text-sm font-semibold transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      active
        ? 'text-[#D92B2B] border-[#D92B2B]'
        : 'text-slate-600 border-transparent hover:text-[#0F1E3C]'
    }`;

  const getMobileTitle = (): string => {
    switch (currentRoute.name) {
      case 'categories':
        return isHi ? 'श्रेणियाँ' : 'Categories';
      case 'search':
        return isHi ? 'खोज परिणाम' : 'Search Results';
      case 'product':
        return isHi ? 'विवरण' : 'Product Details';
      case 'post':
        return isHi ? 'विज्ञापन डालें' : 'Post Ad';
      case 'edit':
        return isHi ? 'विज्ञापन बदलें' : 'Edit Ad';
      case 'my-listings':
        return isHi ? 'मेरे विज्ञापन' : 'My Ads';
      case 'favorites':
        return isHi ? 'पसंदीदा' : 'Favorites';
      case 'profile':
        return isHi ? 'प्रोफ़ाइल' : 'Profile';
      case 'edit-profile':
        return isHi ? 'प्रोफ़ाइल संपादित करें' : 'Edit Profile';
      case 'chats':
        return isHi ? 'चैट इनबॉक्स' : 'Chats';
      case 'chat':
        return isHi ? 'बातचीत' : 'Chat';
      case 'notifications':
        return isHi ? 'सूचनाएँ' : 'Notifications';
      case 'settings':
        return isHi ? 'सेटिंग्स' : 'Settings';
      case 'report':
        return isHi ? 'रिपोर्ट करें' : 'Report Ad';
      case 'admin':
        return 'Admin Console';
      case 'login':
        return 'Login';
      case 'signup':
        return 'Sign Up';
      case 'forgot-password':
        return 'Reset Password';
      default:
        return 'Indian Bazaar';
    }
  };

  const hideBottomBar =
    currentRoute.name === 'chat' ||
    currentRoute.name === 'login' ||
    currentRoute.name === 'signup' ||
    currentRoute.name === 'forgot-password';

  return (
    <>
      {/* Desktop Top Bar — Strictly 3 Zones separated by gap-8 */}
      <header className="hidden md:block sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => onNavigate({name: 'home'})}
            className="text-left focus-visible:outline-none whitespace-nowrap shrink-0"
          >
            <BrandLogo size="md" />
          </button>

          <nav className="flex items-center gap-6" aria-label="Primary Navigation">
            <button
              type="button"
              onClick={() => onNavigate({name: 'home'})}
              className={navLinkClass(currentRoute.name === 'home')}
            >
              {isHi ? 'होम' : 'Home'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({name: 'categories'})}
              className={navLinkClass(currentRoute.name === 'categories')}
            >
              {isHi ? 'श्रेणियाँ' : 'Categories'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({name: 'chats'})}
              className={navLinkClass(currentRoute.name === 'chats' || currentRoute.name === 'chat')}
            >
              {isHi ? 'चैट' : 'Chats'}
              {unreadChats > 0 ? ` (${unreadChats})` : ''}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({name: 'favorites'})}
              className={navLinkClass(currentRoute.name === 'favorites')}
            >
              {isHi ? 'पसंदीदा' : 'Favorites'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({name: 'profile'})}
              className={navLinkClass(currentRoute.name === 'profile' || currentRoute.name === 'settings')}
            >
              {isHi ? 'प्रोफ़ाइल' : 'Profile'}
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({name: 'post'})}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D92B2B] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#BC2020] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              {isHi ? 'सामान बेचें' : 'Sell Item'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Header (< 48px) */}
      <header className="md:hidden sticky top-0 z-40 h-12 bg-white/95 backdrop-blur-md border-b border-slate-200/80 pt-safe">
        <div className="flex h-12 items-center justify-between px-3">
          {currentRoute.name === 'home' ? (
            <button
              type="button"
              onClick={() => onNavigate({name: 'home'})}
              className="flex items-center"
            >
              <BrandLogo size="sm" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoBack}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#0F1E3C] hover:bg-slate-100"
              aria-label="Go back"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}

          {currentRoute.name !== 'home' && (
            <h1 className="text-sm font-bold text-[#0F1E3C] truncate max-w-[55%]">
              {getMobileTitle()}
            </h1>
          )}

          <div className="flex items-center gap-1">
            {currentRoute.name === 'home' ? (
              <button
                type="button"
                onClick={() => onNavigate({name: 'notifications'})}
                className="relative flex h-11 w-11 items-center justify-center rounded-xl text-[#0F1E3C] hover:bg-slate-100"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-2 right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D92B2B] px-1 text-[10px] font-bold text-white">
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate({name: 'search'})}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#0F1E3C] hover:bg-slate-100"
                aria-label="Search"
              >
                <Search className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation (Home, Categories, Sell, Chats, Profile) */}
      {!hideBottomBar && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        >
          <div className="grid grid-cols-5 items-center h-15 px-1">
            <button
              type="button"
              onClick={() => onNavigate({name: 'home'})}
              className={`flex flex-col items-center justify-center min-h-[44px] ${
                currentRoute.name === 'home' ? 'text-[#D92B2B]' : 'text-slate-500'
              }`}
            >
              <Home className="h-5 w-5" />
              <span className="mt-0.5 text-[10px] font-semibold">
                {isHi ? 'होम' : 'Home'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate({name: 'categories'})}
              className={`flex flex-col items-center justify-center min-h-[44px] ${
                currentRoute.name === 'categories' ? 'text-[#D92B2B]' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="h-5 w-5" />
              <span className="mt-0.5 text-[10px] font-semibold">
                {isHi ? 'श्रेणी' : 'Categories'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate({name: 'post'})}
              className="flex flex-col items-center justify-center -mt-3"
              aria-label="Post Advertisement"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D92B2B] text-white shadow-md">
                <Plus className="h-6 w-6" />
              </span>
              <span className="mt-0.5 text-[10px] font-bold text-[#0F1E3C]">
                {isHi ? 'बेचें' : 'Sell'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate({name: 'chats'})}
              className={`relative flex flex-col items-center justify-center min-h-[44px] ${
                currentRoute.name === 'chats' ? 'text-[#D92B2B]' : 'text-slate-500'
              }`}
            >
              <MessageCircle className="h-5 w-5" />
              {unreadChats > 0 && (
                <span className="absolute top-1 right-4 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D92B2B] px-1 text-[10px] font-bold text-white">
                  {unreadChats > 9 ? '9+' : unreadChats}
                </span>
              )}
              <span className="mt-0.5 text-[10px] font-semibold">
                {isHi ? 'चैट' : 'Chats'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate({name: 'profile'})}
              className={`flex flex-col items-center justify-center min-h-[44px] ${
                currentRoute.name === 'profile' ? 'text-[#D92B2B]' : 'text-slate-500'
              }`}
            >
              <UserIcon className="h-5 w-5" />
              <span className="mt-0.5 text-[10px] font-semibold">
                {isHi ? 'प्रोफ़ाइल' : 'Profile'}
              </span>
            </button>
          </div>
        </nav>
      )}
    </>
  );
};
