import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc
} from "firebase/firestore";
import {
  CAMPUS_ID,
  DEFAULT_NMIET_LOCATIONS,
  WINGS,
  isValidLocationForWing
} from "../constants/campus.js";
import { db, isFirebaseConfigured } from "./firebase.js";

function slugifyLocationId(wing, locationType, locationName) {
  return `${wing}-${locationType}-${locationName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export async function fetchCampusLocations() {
  if (!isFirebaseConfigured || !db) {
    return DEFAULT_NMIET_LOCATIONS;
  }

  try {
    const snap = await getDocs(collection(db, "locations"));
    if (snap.empty) {
      return DEFAULT_NMIET_LOCATIONS;
    }

    const list = snap.docs
      .map((d) => ({ locationId: d.id, ...d.data() }))
      .filter((loc) => WINGS.includes(loc.wing) && isValidLocationForWing(loc.wing, loc.locationType));

    return list.length ? list : DEFAULT_NMIET_LOCATIONS;
  } catch {
    return DEFAULT_NMIET_LOCATIONS;
  }
}

export async function seedDefaultLocations() {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const existingSnap = await getDocs(collection(db, "locations"));
  const existingIds = new Set(existingSnap.docs.map((d) => d.id));

  const tasks = DEFAULT_NMIET_LOCATIONS.map((loc) => {
    const ref = doc(db, "locations", loc.locationId);
    if (existingIds.has(loc.locationId)) {
      return updateDoc(ref, {
        wing: loc.wing,
        locationType: loc.locationType,
        locationName: loc.locationName,
        isActive: loc.isActive,
        updatedAt: serverTimestamp()
      });
    }
    return setDoc(ref, {
      ...loc,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  });

  await Promise.all(tasks);
  return DEFAULT_NMIET_LOCATIONS.length;
}

export async function createLocation({ wing, locationType, locationName }) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const cleanName = locationName.trim();
  if (!WINGS.includes(wing)) {
    throw new Error("Please select a valid NMIET wing (A Wing, B Wing, or C Wing).");
  }
  if (!isValidLocationForWing(wing, locationType)) {
    throw new Error(`${locationType} is not valid under ${wing}.`);
  }
  if (cleanName.length < 2 || cleanName.length > 120) {
    throw new Error("Location name must be between 2 and 120 characters.");
  }

  const locationId = slugifyLocationId(wing, locationType, cleanName);
  const locRef = doc(db, "locations", locationId);
  const existing = await getDoc(locRef);
  if (existing.exists()) {
    throw new Error(
      `A location named "${cleanName}" is already configured under ${wing} · ${locationType}.`
    );
  }

  const payload = {
    locationId,
    campusId: CAMPUS_ID,
    wing,
    locationType,
    locationName: cleanName,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  await setDoc(locRef, payload);
  return payload;
}

export async function toggleLocationActive({ locationId, isActive }) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
  await updateDoc(doc(db, "locations", locationId), {
    isActive: Boolean(isActive),
    updatedAt: serverTimestamp()
  });
}

export function resolveQrLocationParams({ searchParams, locations }) {
  const locationIdParam = searchParams.get("locationId");
  const wingParam = searchParams.get("wing");
  const typeParam = searchParams.get("type");

  if (locationIdParam) {
    const matched = locations.find(
      (loc) => loc.locationId === locationIdParam && loc.isActive !== false
    );
    if (matched) {
      return {
        valid: true,
        wing: matched.wing,
        locationType: matched.locationType,
        locationId: matched.locationId,
        locationName: matched.locationName,
        source: "locationId"
      };
    }
    return {
      valid: false,
      error: "The scanned QR location ID was not found or is inactive in the campus directory."
    };
  }

  if (wingParam || typeParam) {
    if (!WINGS.includes(wingParam)) {
      return {
        valid: false,
        error: "Invalid NMIET wing specified in QR link."
      };
    }
    if (typeParam && !isValidLocationForWing(wingParam, typeParam)) {
      return {
        valid: false,
        error: `${typeParam} is not available under ${wingParam}.`
      };
    }

    const matched = locations.find(
      (loc) =>
        loc.wing === wingParam &&
        (!typeParam || loc.locationType === typeParam) &&
        loc.isActive !== false
    );

    return {
      valid: true,
      wing: wingParam,
      locationType: typeParam || matched?.locationType || "",
      locationId: matched?.locationId || "",
      locationName: matched?.locationName || "",
      source: "wing-type"
    };
  }

  return { valid: false, empty: true };
}
