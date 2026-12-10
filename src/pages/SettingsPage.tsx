import React, {useState} from 'react';
import {Bell, Globe, KeyRound, LogOut, ShieldCheck, Smartphone} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {updateUserProfileData} from '../services/marketplaceService';
import {PWAInstallButton} from '../components/Navbar';
import type {AppRoute} from '../types/marketplace';

interface SettingsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({onNavigate}) => {
  const {user, profile, privateInfo, language, setLanguage, resetPassword, logout, refreshProfile} =
    useAuth();
  const {showToast, confirmAction} = useToast();
  const [notifEnabled, setNotifEnabled] = useState(privateInfo?.notificationsEnabled ?? true);

  const handleToggleNotifications = async (checked: boolean) => {
    setNotifEnabled(checked);
    if (!user || !profile) return;
    try {
      await updateUserProfileData(user.uid, {
        displayName: profile.displayName,
        city: profile.city,
        bio: profile.bio || '',
        notificationsEnabled: checked,
      });
      await refreshProfile();
      showToast('Notification preference updated.', 'success');
    } catch {
      showToast('Could not update notification preference.', 'error');
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) {
      showToast('Password reset applies to email-based accounts.', 'info');
      return;
    }
    try {
      await resetPassword(user.email);
      showToast(`Password reset email sent to ${user.email}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send reset email', 'error');
    }
  };

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'Sign out?',
      message: 'You will need to sign in again to post ads or view chats.',
      confirmLabel: 'Sign Out',
    });
    if (!ok) return;
    await logout();
    onNavigate({name: 'home'});
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 pb-24 md:pb-14 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F1E3C]">Settings & Setup</h1>
        <p className="mt-1 text-sm text-slate-500">
          Language preferences, Android PWA install, and build documentation
        </p>
      </div>

      {/* Preferences */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="h-5 w-5 text-[#0F1E3C]" />
            <div>
              <p className="text-sm font-bold text-[#0F1E3C]">App Language</p>
              <p className="text-xs text-slate-500">Switch between English and हिन्दी labels</p>
            </div>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => void setLanguage('en')}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                language === 'en' ? 'bg-white text-[#0F1E3C] shadow-xs' : 'text-slate-600'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => void setLanguage('hi')}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                language === 'hi' ? 'bg-white text-[#0F1E3C] shadow-xs' : 'text-slate-600'
              }`}
            >
              हिन्दी
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-[#0F1E3C]" />
            <div>
              <p className="text-sm font-bold text-[#0F1E3C]">Chat & Listing Alerts</p>
              <p className="text-xs text-slate-500">Receive in-app notifications for buyer replies</p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={notifEnabled}
            onChange={(e) => void handleToggleNotifications(e.target.checked)}
            className="h-5 w-5 accent-[#D92B2B]"
            aria-label="Enable notifications"
          />
        </div>

        <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 text-[#0F1E3C]" />
            <div>
              <p className="text-sm font-bold text-[#0F1E3C]">Install Android / Desktop App (PWA)</p>
              <p className="text-xs text-slate-500">Add Indian Bazaar directly to your home screen</p>
            </div>
          </div>
          <PWAInstallButton compact />
        </div>
      </div>

      {/* Security & Account */}
      {user && (
        <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0F1E3C]">Account & Security</h2>
          <p className="text-xs text-slate-500">
            Signed in as <strong className="text-[#0F1E3C]">{user.email || user.phoneNumber}</strong>
          </p>

          <div className="flex flex-wrap gap-3">
            {user.email && (
              <button
                type="button"
                onClick={() => void handlePasswordReset()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-[#0F1E3C] hover:bg-slate-50"
              >
                <KeyRound className="h-4 w-4" />
                Send Password Reset Email
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-red-200 px-4 text-xs font-semibold text-[#D92B2B] hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Capacitor Android & Firebase Free Tier Guide */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-amber-500" />
          <h2 className="font-display text-base font-bold text-[#0F1E3C]">
            Android APK / AAB & Free-Tier Setup
          </h2>
        </div>
        <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
          <p>
            <strong>Android Package ID:</strong>{' '}
            <code className="font-mono text-[#0F1E3C]">com.indianbazaar.marketplace</code>
          </p>
          <p>
            <strong>1. Build Signed APK:</strong> Run{' '}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
              npm run build && npx cap sync android
            </code>{' '}
            then open <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">android/</code> in
            Android Studio and choose{' '}
            <em>Build → Generate Signed Bundle / APK → APK</em> (or run{' '}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">./gradlew assembleRelease</code>).
          </p>
          <p>
            <strong>2. Generate Play Store AAB:</strong> Choose <em>Android App Bundle</em> in Android
            Studio or run{' '}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">./gradlew bundleRelease</code>.
          </p>
          <p>
            <strong>3. Permanent Cloud Media & Free-Tier Services:</strong> Cloud Firestore,
            Email/Google Auth, and PWA hosting run on Firebase Spark (Free Tier). Product and
            profile photos are uploaded securely through the Node/Express backend to{' '}
            <strong>Cloudinary</strong> with automatic{' '}
            <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">quality: "auto"</code> and{' '}
            <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">fetch_format: "auto"</code>{' '}
            optimization, storing permanent HTTPS CDN URLs in Firestore across server restarts.
          </p>
        </div>
      </div>
    </div>
  );
};
