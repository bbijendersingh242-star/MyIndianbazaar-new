import React, {useEffect, useState} from 'react';
import {Camera, Check, Eye, Loader2, MapPin, Trash2, X} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {
  INDIAN_CITIES,
  LISTING_CONDITIONS,
  formatINR,
} from '../constants/marketplace';
import {uploadProductImage} from '../services/storageService';
import {
  createListing,
  deleteListing,
  fetchListingById,
  updateListing,
} from '../services/marketplaceService';
import type {AppRoute, CategoryItem, ListingCondition} from '../types/marketplace';
import {VALIDATION_LIMITS} from '../types/marketplace';

interface ListingFormPageProps {
  mode: 'create' | 'edit';
  listingId?: string;
  categories: CategoryItem[];
  onNavigate: (route: AppRoute) => void;
  onSaved: () => Promise<void>;
}

export const ListingFormPage: React.FC<ListingFormPageProps> = ({
  mode,
  listingId,
  categories,
  onNavigate,
  onSaved,
}) => {
  const {user, profile} = useAuth();
  const {showToast, confirmAction} = useToast();

  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [category, setCategory] = useState(categories[0]?.name || 'Mobiles');
  const [condition, setCondition] = useState<ListingCondition>('Like New');
  const [city, setCity] = useState(profile?.city || 'Mumbai');
  const [locality, setLocality] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [status, setStatus] = useState<'active' | 'sold'>('active');

  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(mode === 'edit');
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    if (mode !== 'edit' || !listingId) return;
    let active = true;
    setLoadingExisting(true);
    void (async () => {
      try {
        const existing = await fetchListingById(listingId);
        if (!active || !existing) return;
        if (existing.sellerId !== user?.uid) {
          showToast('You can only edit your own listings.', 'error');
          onNavigate({name: 'home'});
          return;
        }
        setTitle(existing.title);
        setPrice(String(existing.price));
        setNegotiable(existing.negotiable);
        setCategory(existing.category);
        setCondition(existing.condition);
        setCity(existing.city);
        setLocality(existing.locality);
        setDescription(existing.description);
        setImages(existing.images || []);
        setStatus(existing.status === 'sold' ? 'sold' : 'active');
      } finally {
        if (active) setLoadingExisting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, listingId, user?.uid, showToast, onNavigate]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-[#0F1E3C]">Sign in to Post an Ad</h2>
        <p className="mt-2 text-sm text-slate-500">
          Create a free account or sign in with Google to sell on Indian Bazaar.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({name: 'login'})}
          className="mt-6 min-h-[44px] rounded-xl bg-[#D92B2B] px-6 py-2.5 text-sm font-semibold text-white"
        >
          Sign In / Sign Up
        </button>
      </div>
    );
  }

  if (profile?.isBlocked) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-[#D92B2B]">Account Restricted</h2>
        <p className="mt-2 text-sm text-slate-600">
          Your account has been suspended by an administrator and cannot publish or edit listings.
        </p>
      </div>
    );
  }

  if (loadingExisting) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0F1E3C]" />
      </div>
    );
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (images.length + files.length > VALIDATION_LIMITS.MAX_IMAGES) {
      showToast(`Maximum ${VALIDATION_LIMITS.MAX_IMAGES} photos allowed per advertisement.`, 'error');
      return;
    }

    setUploadingPhotos(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await uploadProductImage(file, user.uid);
        uploaded.push(url);
      }
      setImages((prev) => [...prev, ...uploaded].slice(0, VALIDATION_LIMITS.MAX_IMAGES));
      showToast(`${uploaded.length} photo(s) added.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to upload photo', 'error');
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const validateForm = (): boolean => {
    if (images.length === 0) {
      showToast('Please upload at least 1 product photo.', 'error');
      return false;
    }
    if (title.trim().length < VALIDATION_LIMITS.TITLE_MIN) {
      showToast('Ad title must be at least 3 characters.', 'error');
      return false;
    }
    if (description.trim().length < VALIDATION_LIMITS.DESC_MIN) {
      showToast('Please add at least 10 characters in the description.', 'error');
      return false;
    }
    if (!price || Number(price) < 0 || Number.isNaN(Number(price))) {
      showToast('Please enter a valid price in ₹.', 'error');
      return false;
    }
    if (locality.trim().length < 2) {
      showToast('Please enter your neighbourhood / locality.', 'error');
      return false;
    }
    return true;
  };

  const handlePublish = async () => {
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      if (mode === 'edit' && listingId) {
        await updateListing(listingId, {
          title,
          description,
          price: Number(price),
          negotiable,
          category,
          condition,
          city,
          locality,
          images,
          status,
        });
        await onSaved();
        showToast('Advertisement updated!', 'success');
        onNavigate({name: 'product', listingId});
      } else {
        const newId = await createListing({
          sellerId: user.uid,
          sellerName: profile?.displayName || user.displayName || 'Seller',
          sellerPhoto: profile?.photoURL || user.photoURL || undefined,
          title,
          description,
          price: Number(price),
          negotiable,
          category,
          condition,
          city,
          locality,
          images,
        });
        await onSaved();
        showToast('Your advertisement is now live!', 'success');
        onNavigate({name: 'product', listingId: newId});
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save listing', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!listingId) return;
    const confirmed = await confirmAction({
      title: 'Delete Advertisement?',
      message: 'This will permanently remove your listing from Indian Bazaar.',
      confirmLabel: 'Delete Listing',
      destructive: true,
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await deleteListing(listingId);
      await onSaved();
      showToast('Advertisement deleted.', 'success');
      onNavigate({name: 'my-listings'});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 pb-28 md:pb-14">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F1E3C]">
            {mode === 'edit' ? 'Edit Advertisement' : 'Post Your Advertisement'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {previewMode
              ? 'Review how buyers will see your advertisement before publishing'
              : 'Add clear photos and accurate details to sell faster'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!previewMode && !validateForm()) return;
            setPreviewMode((p) => !p);
          }}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-[#0F1E3C] hover:bg-slate-50 whitespace-nowrap"
        >
          <Eye className="h-4 w-4" />
          {previewMode ? 'Back to Edit' : 'Preview Ad'}
        </button>
      </div>

      {previewMode ? (
        <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 space-y-5">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-100">
            <img
              src={images[0]}
              alt={title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-16 w-20 rounded-lg object-cover border border-slate-200"
                />
              ))}
            </div>
          )}
          <div>
            <p className="font-price text-2xl font-extrabold text-[#0F1E3C]">
              {formatINR(Number(price || 0))}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {negotiable ? 'Price negotiable' : 'Fixed price'} · {condition} · {category}
            </p>
            <h2 className="mt-3 font-display text-xl font-bold text-slate-900">{title}</h2>
            <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-[#D92B2B]" />
              {locality}, {city}
            </p>
            <p className="mt-4 whitespace-pre-line text-sm text-slate-700 leading-relaxed">
              {description}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700"
            >
              Edit Details
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handlePublish()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D92B2B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#B82020] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {mode === 'edit' ? 'Save Changes' : 'Publish Now'}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 space-y-5">
          {/* Photos */}
          <div>
            <label className="block text-xs font-bold text-[#0F1E3C] mb-2">
              Product Photos ({images.length}/{VALIDATION_LIMITS.MAX_IMAGES})
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {images.map((url, idx) => (
                <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img src={url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove photo"
                    className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {images.length < VALIDATION_LIMITS.MAX_IMAGES && (
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 hover:border-[#0F1E3C] hover:text-[#0F1E3C] transition-colors">
                  {uploadingPhotos ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <Camera className="h-6 w-6" />
                      <span className="mt-1 text-[11px] font-semibold">Add Photo</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploadingPhotos}
                    onChange={(e) => void handlePhotoUpload(e)}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Accepted formats: JPG, PNG, WebP (up to 5 MB each). First photo is used as the cover.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ad Title
              </label>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Samsung Galaxy S24 Ultra 256GB — Mint Condition"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F1E3C]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ListingCondition)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F1E3C]"
              >
                {LISTING_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Price (INR ₹)</label>
              <input
                type="number"
                min={0}
                max={VALIDATION_LIMITS.MAX_PRICE}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g., 25000"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 font-price text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
              />
            </div>

            <div className="flex items-end pb-1">
              <label className="flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-700">
                <span>Price is Negotiable</span>
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={(e) => setNegotiable(e.target.checked)}
                  className="h-4 w-4 accent-[#D92B2B]"
                />
              </label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Locality / Area</label>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.LOCALITY_MAX}
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g., Indiranagar, Sector 18, Andheri West"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
              />
            </div>

            {mode === 'edit' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Listing Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['active', 'sold'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className={`min-h-[42px] rounded-xl border text-xs font-semibold uppercase tracking-wide ${
                        status === st
                          ? 'border-[#0F1E3C] bg-[#0F1E3C] text-white'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {st === 'active' ? 'Active (For Sale)' : 'Mark as Sold'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Description
              </label>
              <textarea
                rows={4}
                maxLength={VALIDATION_LIMITS.DESC_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe condition, purchase date, bill/warranty availability, and reason for selling..."
                className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            {mode === 'edit' ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDelete()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-[#D92B2B] hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                Delete Ad
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (validateForm()) setPreviewMode(true);
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#0F1E3C] hover:bg-slate-50"
              >
                Preview
              </button>
              <button
                type="button"
                disabled={submitting || uploadingPhotos}
                onClick={() => void handlePublish()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D92B2B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#B82020] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'edit' ? 'Update Listing' : 'Publish Advertisement'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
