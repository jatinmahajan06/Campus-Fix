import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { isFirebaseConfigured, storage } from "./firebase.js";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file) {
  if (!file) return { valid: true };
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: "Only JPG, PNG, or WEBP image files are permitted."
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: "Image file size must be 5 MB or less."
    };
  }
  return { valid: true };
}

function sanitizeFileName(name = "upload.jpg") {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
}

export async function uploadComplaintImage({ file, userId, complaintId }) {
  if (!file) return null;
  if (!isFirebaseConfigured || !storage) {
    throw new Error("Firebase Storage is not configured.");
  }

  const check = validateImageFile(file);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const storageRef = ref(
    storage,
    `complaints/${userId}/${complaintId}-${sanitizeFileName(file.name)}`
  );
  try {
    const snapshot = await uploadBytes(storageRef, file, {
      contentType: file.type
    });
    return getDownloadURL(snapshot.ref);
  } catch (err) {
    throw new Error(
      "Photo upload failed because Firebase Storage is not initialized yet on this project. Remove the photo to submit immediately, or click 'Get Started' in Firebase Storage Console."
    );
  }
}

export async function uploadResolutionImage({ file, complaintId }) {
  if (!file) return null;
  if (!isFirebaseConfigured || !storage) {
    throw new Error("Firebase Storage is not configured.");
  }

  const check = validateImageFile(file);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const storageRef = ref(
    storage,
    `resolutions/${complaintId}/${Date.now()}-${sanitizeFileName(file.name)}`
  );
  try {
    const snapshot = await uploadBytes(storageRef, file, {
      contentType: file.type
    });
    return getDownloadURL(snapshot.ref);
  } catch (err) {
    throw new Error(
      "Resolution photo upload failed because Firebase Storage is not initialized yet on this project. Save without a photo or enable Storage in Firebase Console."
    );
  }
}
