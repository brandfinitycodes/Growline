import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

/**
 * Resizes an image file if needed and converts it to a base64 Data URL.
 * Constrains max dimension to 1200px to ensure fast load and compact size.
 * @param {File} file
 * @returns {Promise<string>}
 */
const compressImageToDataUrl = (file, maxWidth = 1200, maxHeight = 1200, quality = 0.85) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (e) => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Failed to parse image'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, quality);
        resolve(dataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
};

/**
 * Reads any file as a base64 Data URL.
 * @param {File} file
 * @returns {Promise<string>}
 */
const fileToDataUrl = (file) => {
  return new Promise((resolve, reject) => {
    if (file.type && file.type.startsWith('image/')) {
      compressImageToDataUrl(file).then(resolve).catch(reject);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file into Data URL'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
};

/**
 * Uploads a file directly to Cloudinary using an unsigned upload preset.
 * Supports images, PDFs, and raw documents via the `/auto/upload` endpoint.
 * @param {File} file
 * @param {string} folder
 * @returns {Promise<string>} Secure Cloudinary URL
 */
const uploadToCloudinary = async (file, folder = 'growline') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  if (folder) {
    formData.append('folder', folder);
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`,
    {
      method: 'POST',
      body: formData
    }
  );

  const data = await response.json();
  if (!response.ok || !data.secure_url) {
    throw new Error(data?.error?.message || 'Cloudinary upload failed');
  }

  return data.secure_url;
};

export const storageService = {
  fileToDataUrl,

  isCloudinaryConfigured: () => Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET),

  /**
   * Checks whether a URL/filename represents a PDF document.
   */
  isPdfFile: (url = '', fileName = '') => {
    const lowerUrl = (url || '').toLowerCase();
    const lowerName = (fileName || '').toLowerCase();
    return (
      lowerName.endsWith('.pdf') ||
      lowerUrl.includes('.pdf') ||
      lowerUrl.startsWith('data:application/pdf')
    );
  },

  /**
   * Generates a Cloudinary page-image URL for a PDF (for mobile-friendly in-app viewing).
   * Returns null if the URL is not a Cloudinary `/image/upload/` PDF URL.
   */
  getCloudinaryPdfPageUrl: (url = '', page = 1) => {
    if (!url || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
      return null;
    }
    const transformed = url.replace(
      '/image/upload/',
      `/image/upload/pg_${page},f_auto,q_auto,w_1200/`
    );
    return transformed.replace(/\.pdf(\?.*)?$/i, '.jpg$1');
  },

  /**
   * Upload a file using the best available storage provider:
   * 1. Cloudinary (if VITE_CLOUDINARY_CLOUD_NAME & VITE_CLOUDINARY_UPLOAD_PRESET are set)
   * 2. Firebase Cloud Storage
   * 3. Optimized local Data URL fallback (never blocks the user)
   * @param {File} file - The file to upload.
   * @param {string} folder - Destination folder, e.g. 'workspaces/.../feed', 'workspaces/.../lessons'.
   * @returns {Promise<string>} The public download URL or base64 Data URL.
   */
  uploadFile: async (file, folder = 'uploads') => {
    if (!file) throw new Error('No file provided for upload');

    // 1. Try Cloudinary first if configured
    if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET) {
      try {
        return await uploadToCloudinary(file, folder);
      } catch (cloudinaryError) {
        console.warn('Cloudinary upload failed, trying fallback:', cloudinaryError);
      }
    }

    // Check file size safety for fallback
    if (!file.type?.startsWith('image/') && file.size > 1.2 * 1024 * 1024) {
      console.warn('Document file size exceeds recommended limit for embedded documents (> 1.2MB).');
    }

    // 2. Try Firebase Storage
    try {
      const timestamp = Date.now();
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fullPath = `${folder}/${timestamp}_${sanitizedName}`;
      const storageRef = ref(storage, fullPath);

      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (storageError) {
      console.warn(
        'Cloud Storage not reachable or permission denied. Using local Data URL fallback.',
        storageError
      );
      // 3. Fallback to Data URL so user is never blocked
      return await fileToDataUrl(file);
    }
  }
};

export default storageService;
