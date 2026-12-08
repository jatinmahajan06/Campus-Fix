import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch
} from "firebase/firestore";
import { CAMPUS_ID } from "../constants/campus.js";
import { db, isFirebaseConfigured } from "./firebase.js";
import { uploadComplaintImage, uploadResolutionImage } from "./storageService.js";

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "have",
  "has",
  "not",
  "are",
  "was",
  "were",
  "been",
  "being",
  "there",
  "here",
  "near",
  "wing",
  "nmiet",
  "please",
  "issue",
  "problem",
  "complaint"
]);

export function extractSignalKeywords(title = "", description = "") {
  const words = `${title} ${description}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  return Array.from(new Set(words)).slice(0, 12);
}

export function formatTicketCodeFromId(complaintId = "", createdAt = null) {
  let year = new Date().getFullYear();
  if (createdAt) {
    const parsed =
      typeof createdAt?.toDate === "function"
        ? createdAt.toDate()
        : typeof createdAt?.seconds === "number"
        ? new Date(createdAt.seconds * 1000)
        : new Date(createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      year = parsed.getFullYear();
    }
  }
  const suffix = String(complaintId).slice(0, 6).toUpperCase();
  return `CF-${year}-${suffix}`;
}

export function summarizeLocationSignals({
  signals = [],
  locationId = "",
  title = "",
  description = "",
  category = ""
}) {
  const incomingTokens = new Set(extractSignalKeywords(title, description));
  const matches = [];
  let openAtLocationCount = 0;
  let totalAtFacilityCount = 0;
  const catCounts = new Map();

  for (const sig of signals) {
    totalAtFacilityCount += 1;
    if (sig.category) {
      catCounts.set(sig.category, (catCounts.get(sig.category) || 0) + 1);
    }
    if (sig.status === "Resolved") continue;

    if (sig.locationId === locationId) {
      openAtLocationCount += 1;
    }

    const sigTokens = Array.isArray(sig.keywords) ? sig.keywords : [];
    const overlap = sigTokens.filter((t) => incomingTokens.has(t));
    const sameLocation = sig.locationId === locationId;
    const sameCategory = category && sig.category === category;

    if (
      (sameLocation && overlap.length >= 2) ||
      (sameLocation && sameCategory) ||
      overlap.length >= 3
    ) {
      const refId = sig.complaintId || sig.id || "";
      matches.push({
        id: sig.id || refId,
        complaintId: refId,
        ticketCode: formatTicketCodeFromId(refId, sig.createdAt),
        category: sig.category,
        status: sig.status,
        wing: sig.wing,
        locationType: sig.locationType,
        matchedKeywords: overlap.slice(0, 4),
        createdAt: sig.createdAt
      });
    }
  }

  const recurringCategories = Array.from(catCounts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat)
    .slice(0, 3);

  return {
    duplicates: matches.slice(0, 5),
    historicalContext: {
      openAtLocationCount,
      similarOpenCount: matches.length,
      totalAtFacilityCount,
      recurringCategories
    }
  };
}

export async function analyzeFacilitySignals({
  wing,
  locationId,
  locationType,
  title,
  description,
  category
}) {
  if (!isFirebaseConfigured || !db || !wing || !locationType) {
    return { duplicates: [], historicalContext: null };
  }

  try {
    const q = query(
      collection(db, "issueSignals"),
      where("wing", "==", wing),
      where("locationType", "==", locationType)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return {
        duplicates: [],
        historicalContext: {
          openAtLocationCount: 0,
          similarOpenCount: 0,
          totalAtFacilityCount: 0,
          recurringCategories: []
        }
      };
    }

    const signals = snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data()
    }));
    return summarizeLocationSignals({
      signals,
      locationId,
      title,
      description,
      category
    });
  } catch {
    return { duplicates: [], historicalContext: null };
  }
}

export async function findPotentialDuplicates(params) {
  const { duplicates } = await analyzeFacilitySignals(params);
  return duplicates;
}

function generateTicketCode(complaintId) {
  return formatTicketCodeFromId(complaintId);
}

export async function createComplaint({
  user,
  profile,
  location,
  title,
  description,
  imageFile,
  aiAnalysis
}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  const complaintRef = doc(collection(db, "complaints"));
  const complaintId = complaintRef.id;
  const ticketCode = generateTicketCode(complaintId);

  let imageUrl = null;
  if (imageFile) {
    imageUrl = await uploadComplaintImage({
      file: imageFile,
      userId: user.uid,
      complaintId
    });
  }

  const cleanTitle = title.trim();
  const cleanDescription = description.trim();
  const cleanUserName =
    profile?.name || user.displayName || user.email?.split("@")[0] || "NMIET Student";

  const complaintPayload = {
    complaintId,
    ticketCode,
    userId: user.uid,
    userName: cleanUserName,
    userEmail: user.email || profile?.email || "",
    campusId: CAMPUS_ID,
    title: cleanTitle,
    description: cleanDescription,
    category: aiAnalysis.category,
    priority: aiAnalysis.priority,
    severity: aiAnalysis.severity,
    department: aiAnalysis.department,
    wing: location.wing,
    locationId: location.locationId,
    locationName: location.locationName,
    locationType: location.locationType,
    imageUrl,
    resolutionImageUrl: null,
    status: "Pending",
    assignedTo: null,
    resolutionNote: null,
    aiAnalysis: {
      ...aiAnalysis,
      overriddenByAdmin: false
    },
    isDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    resolvedAt: null
  };

  const batch = writeBatch(db);

  batch.set(complaintRef, complaintPayload);

  // Immutable initial status history audit record
  const historyRef = doc(collection(db, "statusHistory"));
  batch.set(historyRef, {
    complaintId,
    complaintOwnerId: user.uid,
    status: "Pending",
    updatedBy: user.uid,
    updatedByName: cleanUserName.slice(0, 120),
    updatedByRole: "student",
    note: `Complaint submitted at ${location.locationName}. Initial AI classification: ${aiAnalysis.category} (${aiAnalysis.priority} priority).`.slice(
      0,
      1000
    ),
    timestamp: serverTimestamp()
  });

  // Non-PII duplicate detection signal record
  batch.set(doc(db, "issueSignals", complaintId), {
    complaintId,
    campusId: CAMPUS_ID,
    wing: location.wing,
    locationId: location.locationId,
    locationType: location.locationType,
    category: aiAnalysis.category,
    keywords: extractSignalKeywords(cleanTitle, cleanDescription),
    status: "Pending",
    createdAt: serverTimestamp()
  });

  await batch.commit();

  return { complaintId, ticketCode };
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts?.toMillis === "function") return ts.toMillis();
  if (typeof ts?.seconds === "number") return ts.seconds * 1000;
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function subscribeStudentComplaints(userId, onData, onError) {
  if (!isFirebaseConfigured || !db || !userId) {
    onData([]);
    return () => {};
  }

  let activeUnsub = () => {};
  let cancelled = false;

  const indexedQuery = query(
    collection(db, "complaints"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );

  const fallbackQuery = query(
    collection(db, "complaints"),
    where("userId", "==", userId)
  );

  activeUnsub = onSnapshot(
    indexedQuery,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(rows);
    },
    (err) => {
      if (cancelled) return;
      if (err?.code === "failed-precondition") {
        // Composite index is still building; fall back to single-field index + client sort
        activeUnsub = onSnapshot(
          fallbackQuery,
          (snap) => {
            const rows = snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
            onData(rows);
          },
          (fallbackErr) => {
            if (onError) onError(fallbackErr);
          }
        );
        return;
      }
      if (onError) onError(err);
    }
  );

  return () => {
    cancelled = true;
    activeUnsub();
  };
}

export function subscribeAllComplaints(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  let activeUnsub = () => {};
  let cancelled = false;

  const indexedQuery = query(
    collection(db, "complaints"),
    orderBy("createdAt", "desc")
  );
  const fallbackQuery = query(collection(db, "complaints"));

  activeUnsub = onSnapshot(
    indexedQuery,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(rows);
    },
    (err) => {
      if (cancelled) return;
      if (err?.code === "failed-precondition") {
        activeUnsub = onSnapshot(
          fallbackQuery,
          (snap) => {
            const rows = snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
            onData(rows);
          },
          (fallbackErr) => {
            if (onError) onError(fallbackErr);
          }
        );
        return;
      }
      if (onError) onError(err);
    }
  );

  return () => {
    cancelled = true;
    activeUnsub();
  };
}

export function subscribeComplaintDetail(
  complaintId,
  viewer,
  onComplaint,
  onHistory,
  onError
) {
  if (!isFirebaseConfigured || !db || !complaintId) {
    return () => {};
  }

  let cancelled = false;
  let activeHistUnsub = () => {};

  const unsubDoc = onSnapshot(
    doc(db, "complaints", complaintId),
    (snap) => {
      onComplaint(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    },
    (err) => {
      if (onError) onError(err);
    }
  );

  const baseHistFilters = [where("complaintId", "==", complaintId)];
  if (!viewer?.isAdmin && viewer?.userId) {
    baseHistFilters.push(where("complaintOwnerId", "==", viewer.userId));
  }

  const indexedHistQuery = query(
    collection(db, "statusHistory"),
    ...baseHistFilters,
    orderBy("timestamp", "asc")
  );
  const fallbackHistQuery = query(
    collection(db, "statusHistory"),
    ...baseHistFilters
  );

  activeHistUnsub = onSnapshot(
    indexedHistQuery,
    (snap) => {
      onHistory(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      if (cancelled) return;
      if (err?.code === "failed-precondition") {
        activeHistUnsub = onSnapshot(
          fallbackHistQuery,
          (snap) => {
            const rows = snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => toMillis(a.timestamp) - toMillis(b.timestamp));
            onHistory(rows);
          },
          (fallbackErr) => {
            if (onError) onError(fallbackErr);
          }
        );
        return;
      }
      if (onError) onError(err);
    }
  );

  return () => {
    cancelled = true;
    unsubDoc();
    activeHistUnsub();
  };
}

export async function updateComplaintByAdmin({
  complaint,
  adminUser,
  adminProfile,
  updates,
  note,
  resolutionFile
}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }

  let resolutionImageUrl = complaint.resolutionImageUrl || null;
  if (resolutionFile) {
    resolutionImageUrl = await uploadResolutionImage({
      file: resolutionFile,
      complaintId: complaint.complaintId
    });
  }

  const nextStatus = updates.status || complaint.status;
  const isNowResolved = nextStatus === "Resolved";
  const wasResolved = complaint.status === "Resolved";

  const overridden =
    updates.category !== complaint.aiAnalysis?.category ||
    updates.priority !== complaint.aiAnalysis?.priority ||
    updates.department !== complaint.aiAnalysis?.department;

  const updatedPayload = {
    category: updates.category || complaint.category,
    priority: updates.priority || complaint.priority,
    severity: updates.severity || complaint.severity,
    department: updates.department || complaint.department,
    status: nextStatus,
    assignedTo:
      updates.assignedTo !== undefined
        ? updates.assignedTo?.trim().slice(0, 120) || null
        : complaint.assignedTo || null,
    resolutionNote:
      updates.resolutionNote !== undefined
        ? updates.resolutionNote?.trim().slice(0, 2000) || null
        : complaint.resolutionNote || null,
    resolutionImageUrl,
    aiAnalysis: {
      ...(complaint.aiAnalysis || {}),
      overriddenByAdmin:
        Boolean(complaint.aiAnalysis?.overriddenByAdmin) || overridden
    },
    updatedAt: serverTimestamp(),
    resolvedAt: isNowResolved
      ? wasResolved && complaint.resolvedAt
        ? complaint.resolvedAt
        : serverTimestamp()
      : null
  };

  const adminName = (
    adminProfile?.name ||
    adminUser.displayName ||
    adminUser.email ||
    "Administrator"
  )
    .trim()
    .slice(0, 120) || "Administrator";

  const defaultNoteParts = [];
  if (nextStatus !== complaint.status) {
    defaultNoteParts.push(`Status changed to ${nextStatus}.`);
  }
  if (updatedPayload.assignedTo && updatedPayload.assignedTo !== complaint.assignedTo) {
    defaultNoteParts.push(`Assigned to ${updatedPayload.assignedTo}.`);
  }
  if (overridden) {
    defaultNoteParts.push("Classification/routing updated by administrator.");
  }
  const cleanNote =
    note?.trim() ||
    updatedPayload.resolutionNote ||
    defaultNoteParts.join(" ") ||
    "Complaint updated by administrator.";

  const batch = writeBatch(db);
  batch.update(doc(db, "complaints", complaint.complaintId), updatedPayload);
  batch.set(doc(collection(db, "statusHistory")), {
    complaintId: complaint.complaintId,
    complaintOwnerId: complaint.userId,
    status: nextStatus,
    updatedBy: adminUser.uid,
    updatedByName: adminName,
    updatedByRole: "admin",
    note: cleanNote.slice(0, 1000),
    timestamp: serverTimestamp()
  });
  await batch.commit();

  // Sync non-PII issue signal status best-effort
  try {
    await updateDoc(doc(db, "issueSignals", complaint.complaintId), {
      status: nextStatus,
      category: updatedPayload.category
    });
  } catch {
    // Signal doc might not exist on legacy test records
  }
}
