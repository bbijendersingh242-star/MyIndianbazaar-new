import React, {useState} from 'react';
import {Camera, Loader2, Save} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {INDIAN_CITIES} from '../constants/marketplace';
import {uploadAvatarImage} from '../services/storageService';
import {updateUserProfileData} from '../services/marketplaceService';
import type {AppRoute} from '../types/marketplace';
import {VALIDATION_LIMITS} from '../types/marketplace';

interface EditProfilePageProps {
  onNavigate: (route: AppRoute) => void;
}

export const EditProfilePage: React.FC<EditProfilePageProps> = ({onNavigate}) => {
  const {user, profile, privateInfo, refreshProfile} = useAuth();
  const {showToast} = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [city, setCity] = useState(profile?.city || 'Mumbai');
  const [bio, setBio] = useState(profile?.bio || '');
  const [phone, setPhone] = useState(privateInfo?.phone || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <button
          type="button"
          onClick={() => onNavigate({name: 'login'})}
          className="min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadAvatarImage(file, user.uid);
      setPhotoURL(url);
      showToast('Profile photo updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      showToast('Name must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfileData(user.uid, {
        displayName,
        city,
        bio,
        photoURL,
        phone,
      });
      await refreshProfile();
      showToast('Profile saved.', 'success');
      onNavigate({name: 'profile'});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <h1 className="font-display text-2xl font-bold text-[#0F1E3C] mb-6">Edit Profile</h1>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl bg-white p-6 border border-slate-200 space-y-5"
      >
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 rounded-full overflow-hidden bg-[#0F1E3C] text-white flex items-center justify-center text-2xl font-bold border border-slate-200">
            {photoURL ? (
              <img src={photoURL} alt="Profile" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
            ) : (
              (displayName || 'U').slice(0, 1).toUpperCase()
            )}
          </div>
          <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-[#0F1E3C] hover:bg-slate-50">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            Change Photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => void handleAvatarChange(e)}
              className="sr-only"
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={VALIDATION_LIMITS.NAME_MAX}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-[#0F1E3C]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">City</label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F1E3C]"
          >
            {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Phone Number (Private)
          </label>
          <input
            type="tel"
            maxLength={24}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-[#0F1E3C]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Short Bio</label>
          <textarea
            rows={3}
            maxLength={VALIDATION_LIMITS.BIO_MAX}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell buyers or sellers a little about yourself..."
            className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-[#0F1E3C]"
          />
        </div>

        <div className="pt-3 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate({name: 'profile'})}
            className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#192F59] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
};
