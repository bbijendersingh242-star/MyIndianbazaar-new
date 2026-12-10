import {Capacitor} from '@capacitor/core';
import {auth} from '../lib/firebase';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 5 * 1024 * 1024; // 5 MB raw upload limit

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return `Unsupported file type (${file.type || 'unknown'}). Please upload JPG, PNG, or WebP images.`;
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    return `Image "${file.name}" exceeds 5 MB limit. Please select a smaller photo.`;
  }
  return null;
}

function getApiBaseUrl(): string {
  // When running inside a native Capacitor APK, API calls target the hosted backend URL if configured,
  // otherwise relative `/api/...` on the same origin.
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (configured?.trim()) {
    return configured.trim().replace(/\/$/, '');
  }
  if (Capacitor.isNativePlatform()) {
    return '';
  }
  return '';
}

async function uploadToCloudinaryBackend(
  file: File,
  kind: 'listing' | 'avatar',
): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in before uploading photos.');
  }

  const idToken = await currentUser.getIdToken();
  const formData = new FormData();
  formData.append('file', file);
  formData.append('kind', kind);

  const endpoint = `${getApiBaseUrl()}/api/upload-image`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    body: formData,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    secureUrl?: string;
    error?: string;
  };

  if (!response.ok || !payload.secureUrl) {
    throw new Error(
      payload.error || `Photo upload failed (HTTP ${response.status}). Please try again.`,
    );
  }

  return payload.secureUrl;
}

export async function uploadProductImage(file: File, _userId: string): Promise<string> {
  return uploadToCloudinaryBackend(file, 'listing');
}

export async function uploadAvatarImage(file: File, _userId: string): Promise<string> {
  return uploadToCloudinaryBackend(file, 'avatar');
}
