import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {AnimatePresence} from 'motion/react';
import {AuthProvider, useAuth} from './contexts/AuthContext';
import {ToastProvider, useToast} from './contexts/ToastContext';
import {ErrorBoundary} from './components/ErrorBoundary';
import {Navbar, OfflineIndicator} from './components/Navbar';
import {SplashScreen} from './components/SplashScreen';
import {DEFAULT_CATEGORIES, STARTER_SHOWCASE_LISTINGS} from './constants/marketplace';
import {initCapacitorPlugins} from './lib/capacitor';
import {
  fetchActiveListings,
  fetchCategories,
  subscribeFavorites,
  subscribeNotifications,
  subscribeUserChats,
  toggleFavorite,
} from './services/marketplaceService';
import type {
  AppNotification,
  AppRoute,
  CategoryItem,
  ChatThread,
  FavoriteItem,
  Listing,
} from './types/marketplace';
import {HomePage} from './pages/HomePage';
import {AuthPage} from './pages/AuthPage';
import {CategoriesPage} from './pages/CategoriesPage';
import {SearchPage} from './pages/SearchPage';
import {ProductDetailsPage} from './pages/ProductDetailsPage';
import {ListingFormPage} from './pages/ListingFormPage';
import {MyListingsPage} from './pages/MyListingsPage';
import {FavoritesPage} from './pages/FavoritesPage';
import {ProfilePage} from './pages/ProfilePage';
import {EditProfilePage} from './pages/EditProfilePage';
import {ChatInboxPage} from './pages/ChatInboxPage';
import {PrivateChatPage} from './pages/PrivateChatPage';
import {NotificationsPage} from './pages/NotificationsPage';
import {SettingsPage} from './pages/SettingsPage';
import {ReportListingPage} from './pages/ReportListingPage';
import {AdminDashboardPage} from './pages/AdminDashboardPage';

function MarketplaceAppShell() {
  const {user, authReady, language} = useAuth();
  const {showToast} = useToast();

  const [showSplash, setShowSplash] = useState(true);
  const [routeStack, setRouteStack] = useState<AppRoute[]>([{name: 'home'}]);
  const [selectedCity, setSelectedCity] = useState<string>('All India');
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [liveListings, setLiveListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);

  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('ib_recent_ids');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const currentRoute = routeStack[routeStack.length - 1] || {name: 'home'};

  const navigate = useCallback((next: AppRoute) => {
    setRouteStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && JSON.stringify(top) === JSON.stringify(next)) return prev;
      if (next.name === 'home') return [{name: 'home'}];
      return [...prev.slice(-14), next];
    });
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const goBack = useCallback(() => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{name: 'home'}]));
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 950);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cleanup = () => {};
    void initCapacitorPlugins(() => {
      if (routeStack.length > 1) {
        goBack();
        return true;
      }
      return false;
    }).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup();
  }, [routeStack.length, goBack]);

  const refreshListingsAndCategories = useCallback(async () => {
    setLoadingListings(true);
    try {
      const [fetchedListings, fetchedCats] = await Promise.all([
        fetchActiveListings(60),
        fetchCategories(),
      ]);
      setLiveListings(fetchedListings);
      setCategories(fetchedCats);
    } catch (err) {
      console.error('Failed to load marketplace:', err);
    } finally {
      setLoadingListings(false);
    }
  }, []);

  useEffect(() => {
    void refreshListingsAndCategories();
  }, [refreshListingsAndCategories]);

  useEffect(() => {
    if (!authReady || !user) {
      setFavorites([]);
      setChats([]);
      setNotifications([]);
      return;
    }
    const unsubFav = subscribeFavorites(user.uid, setFavorites);
    const unsubChats = subscribeUserChats(user.uid, setChats);
    const unsubNotifs = subscribeNotifications(user.uid, setNotifications);
    return () => {
      unsubFav();
      unsubChats();
      unsubNotifs();
    };
  }, [authReady, user]);

  // Combine live Firestore listings with starter showcase items if Firestore has < 1 item
  const allListings = useMemo(() => {
    if (liveListings.length > 0) return liveListings;
    return STARTER_SHOWCASE_LISTINGS;
  }, [liveListings]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((f) => f.listingId)),
    [favorites],
  );

  const unreadChats = useMemo(() => {
    if (!user) return 0;
    return chats.reduce((acc, chat) => {
      const count = chat.buyerId === user.uid ? chat.unreadByBuyer : chat.unreadBySeller;
      return acc + (count || 0);
    }, 0);
  }, [chats, user]);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const handleToggleFavorite = useCallback(
    async (listing: Listing) => {
      if (!user) {
        showToast('Sign in to save items to your favorites.', 'info');
        navigate({name: 'login'});
        return;
      }
      const currentlySaved = favoriteIds.has(listing.id);
      try {
        const saved = await toggleFavorite(user.uid, listing, currentlySaved);
        showToast(saved ? 'Added to favorites.' : 'Removed from favorites.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to update favorite', 'error');
      }
    },
    [user, favoriteIds, showToast, navigate],
  );

  const handleMarkViewed = useCallback((listingId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [listingId, ...prev.filter((id) => id !== listingId)].slice(0, 8);
      localStorage.setItem('ib_recent_ids', JSON.stringify(next));
      return next;
    });
  }, []);

  const renderPage = () => {
    switch (currentRoute.name) {
      case 'home':
        return (
          <HomePage
            listings={allListings}
            categories={categories}
            favoriteIds={favoriteIds}
            recentlyViewedIds={recentlyViewedIds}
            selectedCity={selectedCity}
            language={language}
            loading={loadingListings}
            onCityChange={setSelectedCity}
            onNavigate={navigate}
            onToggleFavorite={(l) => void handleToggleFavorite(l)}
          />
        );
      case 'login':
      case 'signup':
      case 'forgot-password':
        return (
          <AuthPage
            mode={currentRoute.name}
            onNavigate={navigate}
            onSuccess={() => navigate({name: 'home'})}
          />
        );
      case 'categories':
        return (
          <CategoriesPage
            categories={categories}
            listings={allListings}
            language={language}
            onNavigate={navigate}
          />
        );
      case 'search':
        return (
          <SearchPage
            listings={allListings}
            categories={categories}
            favoriteIds={favoriteIds}
            initialQuery={currentRoute.query}
            initialCategory={currentRoute.category}
            selectedCity={selectedCity}
            onCityChange={setSelectedCity}
            onNavigate={navigate}
            onToggleFavorite={(l) => void handleToggleFavorite(l)}
          />
        );
      case 'product':
        return (
          <ProductDetailsPage
            listingId={currentRoute.listingId}
            allListings={allListings}
            favoriteIds={favoriteIds}
            onNavigate={navigate}
            onToggleFavorite={(l) => void handleToggleFavorite(l)}
            onMarkViewed={handleMarkViewed}
          />
        );
      case 'post':
        return (
          <ListingFormPage
            mode="create"
            categories={categories}
            onNavigate={navigate}
            onSaved={refreshListingsAndCategories}
          />
        );
      case 'edit':
        return (
          <ListingFormPage
            mode="edit"
            listingId={currentRoute.listingId}
            categories={categories}
            onNavigate={navigate}
            onSaved={refreshListingsAndCategories}
          />
        );
      case 'my-listings':
        return (
          <MyListingsPage
            onNavigate={navigate}
            onRefreshGlobal={refreshListingsAndCategories}
          />
        );
      case 'favorites':
        return (
          <FavoritesPage
            favorites={favorites}
            onNavigate={navigate}
            onRemoveFavorite={(l) => void handleToggleFavorite(l)}
          />
        );
      case 'profile':
        return (
          <ProfilePage
            targetUserId={currentRoute.userId}
            favoriteIds={favoriteIds}
            onNavigate={navigate}
            onToggleFavorite={(l) => void handleToggleFavorite(l)}
          />
        );
      case 'edit-profile':
        return <EditProfilePage onNavigate={navigate} />;
      case 'chats':
        return <ChatInboxPage chats={chats} onNavigate={navigate} />;
      case 'chat':
        return (
          <PrivateChatPage
            chatId={currentRoute.chatId}
            chats={chats}
            onNavigate={navigate}
          />
        );
      case 'notifications':
        return <NotificationsPage notifications={notifications} onNavigate={navigate} />;
      case 'settings':
        return <SettingsPage onNavigate={navigate} />;
      case 'report':
        return (
          <ReportListingPage
            listingId={currentRoute.listingId}
            onNavigate={navigate}
          />
        );
      case 'admin':
        return (
          <AdminDashboardPage
            onNavigate={navigate}
            onRefreshGlobal={refreshListingsAndCategories}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#0F1E3C]">
      <AnimatePresence>
        {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      </AnimatePresence>

      <OfflineIndicator />

      <Navbar
        currentRoute={currentRoute}
        unreadChats={unreadChats}
        unreadNotifications={unreadNotifications}
        language={language}
        canGoBack={routeStack.length > 1}
        onNavigate={navigate}
        onGoBack={goBack}
      />

      <main className="flex-1">{renderPage()}</main>

      {currentRoute.name !== 'chat' && (
        <footer className="hidden md:block border-t border-slate-200 bg-white py-6 mt-auto">
          <div className="mx-auto max-w-7xl px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} Indian Bazaar · India&apos;s Apna Buy & Sell Market</p>
            <div className="flex items-center gap-5">
              <button type="button" onClick={() => navigate({name: 'categories'})} className="hover:text-[#0F1E3C]">
                Categories
              </button>
              <button type="button" onClick={() => navigate({name: 'post'})} className="hover:text-[#0F1E3C]">
                Sell Item
              </button>
              <button type="button" onClick={() => navigate({name: 'settings'})} className="hover:text-[#0F1E3C]">
                Android & Setup Guide
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <MarketplaceAppShell />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
