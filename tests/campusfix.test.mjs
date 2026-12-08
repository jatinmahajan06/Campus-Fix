import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORIES,
  DEFAULT_NMIET_LOCATIONS,
  LOCATION_TYPES_BY_WING,
  PRIORITIES,
  WINGS,
  isValidLocationForWing
} from "../src/constants/campus.js";
import {
  classifyComplaintRuleBased,
  validateAiPayload
} from "../src/services/classifierFallback.js";
import { resolveQrLocationParams } from "../src/services/locationService.js";
import {
  extractSignalKeywords,
  formatTicketCodeFromId,
  summarizeLocationSignals
} from "../src/services/complaintService.js";
import {
  SLA_THRESHOLD_HOURS,
  buildRecurringPreventiveInsights,
  computeLocationHotspots,
  evaluateComplaintSla
} from "../src/utils/analytics.js";
import { escapeCsvCell } from "../src/utils/csvExport.js";
import {
  calculateResolutionHours,
  formatDurationHours,
  getInitials,
  isPendingStatus,
  toJsDate
} from "../src/utils/formatters.js";
import { normalizeEnvValue } from "../src/services/firebase.js";
import {
  getFirebaseConfigErrors,
  isValidFirebaseConfig
} from "../src/utils/env.js";
import {
  evaluateAdminPortalAccess,
  evaluateRouteAccess,
  sanitizeRedirectPath
} from "../src/utils/authHelpers.js";
import { paginateItems } from "../src/utils/pagination.js";
import { mapAuthErrorMessage } from "../src/services/authService.js";
import { validateImageFile } from "../src/services/storageService.js";
import classifyHandler from "../api/classify.js";

test("NMIET location hierarchy enforces 3 wings, Computer Labs in all wings, and Library only in C Wing", () => {
  assert.deepEqual(WINGS, ["A Wing", "B Wing", "C Wing"]);
  for (const wing of WINGS) {
    assert.ok(
      LOCATION_TYPES_BY_WING[wing].includes("Computer Laboratories"),
      `${wing} must include Computer Laboratories`
    );
  }
  assert.equal(isValidLocationForWing("C Wing", "Library"), true);
  assert.equal(isValidLocationForWing("A Wing", "Library"), false);
  assert.equal(isValidLocationForWing("B Wing", "Library"), false);
});

test("QR location resolution validates verified locationIds and rejects invalid wings/types", () => {
  const libParams = new URLSearchParams(
    "locationId=c-wing-library&wing=C%20Wing&type=Library"
  );
  const libResult = resolveQrLocationParams({
    searchParams: libParams,
    locations: DEFAULT_NMIET_LOCATIONS
  });
  assert.equal(libResult.valid, true);
  assert.equal(libResult.wing, "C Wing");
  assert.equal(libResult.locationType, "Library");

  const invalidParams = new URLSearchParams("wing=A%20Wing&type=Library");
  const invalidResult = resolveQrLocationParams({
    searchParams: invalidParams,
    locations: DEFAULT_NMIET_LOCATIONS
  });
  assert.equal(invalidResult.valid, false);
});

test("Rule-based fallback classifies Computer Lab, Library, Electrical, and Sanitation issues accurately", () => {
  const labIssue = classifyComplaintRuleBased({
    title: "Workstation computer not starting",
    description: "Desktop PC monitor shows no power and refuses to boot.",
    wing: "A Wing",
    locationType: "Computer Laboratories",
    locationName: "Computer Laboratory — A Wing"
  });
  assert.equal(labIssue.category, "Computer Laboratory Equipment");
  assert.equal(labIssue.priority, "High");
  assert.equal(labIssue.source, "fallback");

  const sparkIssue = classifyComplaintRuleBased({
    title: "Electrical socket sparks",
    description: "Burning smell and live sparks near the switchboard.",
    wing: "B Wing",
    locationType: "Classrooms",
    locationName: "Classrooms — B Wing"
  });
  assert.equal(sparkIssue.category, "Electrical");
  assert.equal(sparkIssue.priority, "Critical");

  const wifiLibIssue = classifyComplaintRuleBased({
    title: "Library Wi-Fi down",
    description: "No internet connectivity on campus Wi-Fi inside the library.",
    wing: "C Wing",
    locationType: "Library",
    locationName: "Library — C Wing"
  });
  assert.equal(wifiLibIssue.category, "Information Technology");
  assert.equal(wifiLibIssue.priority, "High");
});

test("validateAiPayload rejects invalid categories/priorities and preserves schema invariants", () => {
  assert.equal(
    validateAiPayload({ category: "NonExistent", priority: "High", severity: "High" }),
    null
  );

  const valid = validateAiPayload(
    {
      category: "Plumbing",
      priority: "High",
      severity: "Medium",
      department: "Plumbing & Water Supply",
      summary: "Water leakage detected near washbasin valve.",
      recommended_action: "Shut valve and repair pipe joint.",
      confidence: 0.91
    },
    { wing: "B Wing", locationName: "Other Areas — B Wing" }
  );
  assert.ok(CATEGORIES.includes(valid.category));
  assert.ok(PRIORITIES.includes(valid.priority));
  assert.equal(valid.confidence, 0.91);
});

test("extractSignalKeywords produces bounded non-PII tokens", () => {
  const tokens = extractSignalKeywords(
    "Projector lamp flickering in classroom",
    "The projector displays dim colours and HDMI cable flickers repeatedly during lecture."
  );
  assert.ok(tokens.length > 0 && tokens.length <= 12);
  assert.ok(tokens.includes("projector"));
});

test("/api/classify handler validates inputs and returns valid fallback JSON when GEMINI_API_KEY is unset", async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  const prevFirebaseKey = process.env.VITE_FIREBASE_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.VITE_FIREBASE_API_KEY;

  const mockRes = () => {
    const out = { statusCode: 200, body: null };
    return {
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
      end() {
        return this;
      },
      out
    };
  };

  // Invalid Library under A Wing must be rejected with 400
  const badRes = mockRes();
  await classifyHandler(
    {
      method: "POST",
      headers: {},
      body: {
        title: "Book rack broken",
        description: "Shelf hinge broken in A Wing library area.",
        wing: "A Wing",
        locationType: "Library",
        locationName: "Library — A Wing"
      }
    },
    badRes
  );
  assert.equal(badRes.out.statusCode, 400);

  // Valid C Wing Library request succeeds with structured fallback JSON
  const okRes = mockRes();
  await classifyHandler(
    {
      method: "POST",
      headers: {},
      body: {
        title: "Library AC malfunction",
        description: "Air conditioner unit in the reading hall is not cooling.",
        wing: "C Wing",
        locationType: "Library",
        locationName: "Library — C Wing"
      }
    },
    okRes
  );
  assert.equal(okRes.out.statusCode, 200);
  assert.ok(CATEGORIES.includes(okRes.out.body.category));
  assert.ok(PRIORITIES.includes(okRes.out.body.priority));
  assert.equal(okRes.out.body.source, "fallback");

  if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  if (prevFirebaseKey !== undefined) process.env.VITE_FIREBASE_API_KEY = prevFirebaseKey;
});

test("escapeCsvCell neutralizes spreadsheet formula injection and escapes delimiters", () => {
  assert.equal(escapeCsvCell("=cmd|' /C calc'!A0"), "'=cmd|' /C calc'!A0");
  assert.equal(escapeCsvCell("+1+2"), "'+1+2");
  assert.equal(escapeCsvCell("-2+3"), "'-2+3");
  assert.equal(escapeCsvCell("@SUM(1,2)"), "\"'@SUM(1,2)\"");
  assert.equal(escapeCsvCell("  =HYPERLINK(\"http://x\")"), "\"'  =HYPERLINK(\"\"http://x\"\")\"");
  assert.equal(escapeCsvCell("Computer Laboratory — A Wing"), "Computer Laboratory — A Wing");
  assert.equal(escapeCsvCell(null), "");
});

test("formatters compute durations, dates, initials, and status predicates accurately", () => {
  const t1 = { toDate: () => new Date("2026-01-01T10:00:00Z") };
  const t2 = { seconds: Math.floor(new Date("2026-01-01T12:30:00Z").getTime() / 1000) };
  assert.equal(toJsDate(t1)?.toISOString(), "2026-01-01T10:00:00.000Z");
  assert.equal(toJsDate("not-a-date"), null);

  assert.equal(calculateResolutionHours(t1, t2), 2.5);
  assert.equal(calculateResolutionHours(t2, t1), null);
  assert.equal(formatDurationHours(0.5), "30m");
  assert.equal(formatDurationHours(2.5), "2.5h");
  assert.equal(formatDurationHours(27), "1d 3h");
  assert.equal(getInitials("Jatin Mahajan"), "JM");
  assert.equal(isPendingStatus("Pending"), true);
  assert.equal(isPendingStatus("Under Review"), true);
  assert.equal(isPendingStatus("Resolved"), false);
});

test("/api/classify enforces HTTP methods, input length bounds, and fail-closed Firebase auth verification", async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  const prevFirebaseKey = process.env.VITE_FIREBASE_API_KEY;
  const origFetch = globalThis.fetch;

  const mockRes = () => {
    const out = { statusCode: 200, body: null };
    return {
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
      end() {
        return this;
      },
      out
    };
  };

  try {
    delete process.env.GEMINI_API_KEY;
    delete process.env.VITE_FIREBASE_API_KEY;

    // Method checks
    const getRes = mockRes();
    await classifyHandler({ method: "GET", headers: {} }, getRes);
    assert.equal(getRes.out.statusCode, 405);

    const optRes = mockRes();
    await classifyHandler({ method: "OPTIONS", headers: {} }, optRes);
    assert.equal(optRes.out.statusCode, 204);

    // Input length bounds
    const shortTitleRes = mockRes();
    await classifyHandler(
      {
        method: "POST",
        headers: {},
        body: {
          title: "PC",
          description: "Desktop PC refuses to turn on in laboratory.",
          wing: "A Wing",
          locationType: "Computer Laboratories"
        }
      },
      shortTitleRes
    );
    assert.equal(shortTitleRes.out.statusCode, 400);

    // Fail-closed auth checks when Firebase Web API Key is configured
    process.env.VITE_FIREBASE_API_KEY = "dummy-firebase-key";
    const missingAuthRes = mockRes();
    await classifyHandler(
      {
        method: "POST",
        headers: {},
        body: {
          title: "Valid issue title",
          description: "Valid issue description over ten chars.",
          wing: "C Wing",
          locationType: "Library"
        }
      },
      missingAuthRes
    );
    assert.equal(missingAuthRes.out.statusCode, 401);

    globalThis.fetch = async () => {
      throw new Error("Simulated network outage");
    };
    const unavailableRes = mockRes();
    await classifyHandler(
      {
        method: "POST",
        headers: { authorization: "Bearer fake-token" },
        body: {
          title: "Valid issue title",
          description: "Valid issue description over ten chars.",
          wing: "C Wing",
          locationType: "Library"
        }
      },
      unavailableRes
    );
    assert.equal(unavailableRes.out.statusCode, 503);

    globalThis.fetch = async () => ({ ok: false, status: 400 });
    const invalidTokenRes = mockRes();
    await classifyHandler(
      {
        method: "POST",
        headers: { authorization: "Bearer bad-token" },
        body: {
          title: "Valid issue title",
          description: "Valid issue description over ten chars.",
          wing: "C Wing",
          locationType: "Library"
        }
      },
      invalidTokenRes
    );
    assert.equal(invalidTokenRes.out.statusCode, 401);
  } finally {
    globalThis.fetch = origFetch;
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
    if (prevFirebaseKey !== undefined) {
      process.env.VITE_FIREBASE_API_KEY = prevFirebaseKey;
    } else {
      delete process.env.VITE_FIREBASE_API_KEY;
    }
  }
});

test("Explainable AI reason and historical context priority escalation work deterministically", async () => {
  const baseline = classifyComplaintRuleBased({
    title: "Desk latch loose",
    description: "Classroom desk hinge feels loose during lecture.",
    wing: "A Wing",
    locationType: "Classrooms",
    locationName: "Classrooms — A Wing"
  });
  assert.ok(baseline.reason.includes("Classroom Equipment") || baseline.reason.includes("Infrastructure"));

  const escalated = classifyComplaintRuleBased({
    title: "Classroom desk latch loose",
    description: "Classroom bench frame wobbling during lectures again.",
    wing: "A Wing",
    locationType: "Classrooms",
    locationName: "Classrooms — A Wing",
    historicalContext: {
      openAtLocationCount: 2,
      similarOpenCount: 1,
      totalAtFacilityCount: 3,
      recurringCategories: ["Classroom Equipment"]
    }
  });
  assert.equal(escalated.priority, "High");
  assert.ok(escalated.reason.includes("recurring unresolved reports"));

  const payload = validateAiPayload(
    {
      category: "Library Equipment",
      priority: "Medium",
      severity: "Medium",
      department: "Library Facilities & Support",
      summary: "OPAC search terminal freezes intermittently in C Wing Library.",
      recommended_action: "Restart OPAC terminal and verify network cable seating.",
      reason: "Matched library OPAC equipment keywords; Medium priority reflects partial disruption.",
      confidence: 0.88
    },
    { wing: "C Wing", locationName: "Library — C Wing" }
  );
  assert.equal(
    payload.reason,
    "Matched library OPAC equipment keywords; Medium priority reflects partial disruption."
  );

  // /api/classify returns structured reason when given historicalContext
  const prevKey = process.env.GEMINI_API_KEY;
  const prevFirebaseKey = process.env.VITE_FIREBASE_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.VITE_FIREBASE_API_KEY;
  const out = { statusCode: 200, body: null };
  const res = {
    status(c) {
      out.statusCode = c;
      return this;
    },
    json(b) {
      out.body = b;
      return this;
    },
    end() {
      return this;
    }
  };
  await classifyHandler(
    {
      method: "POST",
      headers: {},
      body: {
        title: "Library terminal screen flicker",
        description: "The OPAC terminal monitor flickers continuously in reading hall.",
        wing: "C Wing",
        locationType: "Library",
        locationName: "Library — C Wing",
        historicalContext: { openAtLocationCount: 2, similarOpenCount: 1, totalAtFacilityCount: 2 }
      }
    },
    res
  );
  assert.equal(out.statusCode, 200);
  assert.ok(typeof out.body.reason === "string" && out.body.reason.length > 10);
  if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  if (prevFirebaseKey !== undefined) process.env.VITE_FIREBASE_API_KEY = prevFirebaseKey;
});

test("summarizeLocationSignals emits ticket references and recurring historical metrics without PII", () => {
  const sampleSignals = [
    {
      id: "abc123def456",
      complaintId: "abc123def456",
      wing: "C Wing",
      locationId: "c-wing-library",
      locationType: "Library",
      category: "Information Technology",
      keywords: ["wifi", "slow", "disconnects", "library"],
      status: "Pending",
      createdAt: "2026-03-10T10:00:00Z"
    },
    {
      id: "xyz789uvw111",
      complaintId: "xyz789uvw111",
      wing: "C Wing",
      locationId: "c-wing-library",
      locationType: "Library",
      category: "Information Technology",
      keywords: ["wifi", "router", "outage"],
      status: "Resolved",
      createdAt: "2026-03-01T08:00:00Z"
    }
  ];

  const summary = summarizeLocationSignals({
    signals: sampleSignals,
    locationId: "c-wing-library",
    title: "Library Wi-Fi disconnects",
    description: "Campus wifi disconnects repeatedly near library tables.",
    category: "Information Technology"
  });

  assert.equal(summary.duplicates.length, 1);
  assert.equal(summary.duplicates[0].ticketCode, formatTicketCodeFromId("abc123def456", "2026-03-10T10:00:00Z"));
  assert.equal(summary.historicalContext.openAtLocationCount, 1);
  assert.equal(summary.historicalContext.totalAtFacilityCount, 2);
  assert.deepEqual(summary.historicalContext.recurringCategories, ["Information Technology"]);
});

test("SLA overdue detection, location hotspots, and preventive maintenance insights compute strictly from real records", () => {
  const nowMs = new Date("2026-12-08T12:00:00Z").getTime();
  const records = [
    {
      id: "1",
      ticketCode: "CF-2026-AAA111",
      wing: "A Wing",
      locationId: "a-wing-computer-laboratories",
      locationName: "Computer Laboratory — A Wing",
      locationType: "Computer Laboratories",
      category: "Computer Laboratory Equipment",
      department: "Computer Laboratory Support",
      priority: "Critical",
      status: "Pending",
      createdAt: new Date(nowMs - (SLA_THRESHOLD_HOURS.Critical + 5) * 3600000)
    },
    {
      id: "2",
      ticketCode: "CF-2026-BBB222",
      wing: "A Wing",
      locationId: "a-wing-computer-laboratories",
      locationName: "Computer Laboratory — A Wing",
      locationType: "Computer Laboratories",
      category: "Computer Laboratory Equipment",
      department: "Computer Laboratory Support",
      priority: "High",
      status: "Resolved",
      createdAt: new Date(nowMs - 10 * 3600000),
      resolvedAt: new Date(nowMs - 4 * 3600000)
    },
    {
      id: "3",
      ticketCode: "CF-2026-CCC333",
      wing: "C Wing",
      locationId: "c-wing-library",
      locationName: "Library — C Wing",
      locationType: "Library",
      category: "Library Equipment",
      department: "Library Facilities & Support",
      priority: "Medium",
      status: "In Progress",
      createdAt: new Date(nowMs - 4 * 3600000)
    }
  ];

  const slaOverdue = evaluateComplaintSla(records[0], nowMs);
  assert.equal(slaOverdue.overdue, true);
  assert.equal(slaOverdue.thresholdHours, 12);

  const slaResolved = evaluateComplaintSla(records[1], nowMs);
  assert.equal(slaResolved.overdue, false);

  const slaWithinTarget = evaluateComplaintSla(records[2], nowMs);
  assert.equal(slaWithinTarget.overdue, false);

  const hotspots = computeLocationHotspots(records);
  assert.equal(hotspots[0].locationName, "Computer Laboratory — A Wing");
  assert.equal(hotspots[0].total, 2);
  assert.equal(hotspots[0].unresolved, 1);
  assert.equal(hotspots[0].avgHours, 6);

  const preventive = buildRecurringPreventiveInsights(records, nowMs);
  assert.equal(preventive.length, 1);
  assert.equal(preventive[0].total, 2);
  assert.equal(preventive[0].overdueCount, 1);
  assert.ok(preventive[0].evidenceSummary.includes("Computer Laboratory — A Wing"));
  assert.ok(preventive[0].ticketCodes.includes("CF-2026-AAA111"));
});

test("normalizeEnvValue strips accidental quotes, whitespace, and KEY= prefixes from env vars", () => {
  assert.equal(
    normalizeEnvValue('  "AIzaSyTestKey123"  ', "VITE_FIREBASE_API_KEY"),
    "AIzaSyTestKey123"
  );
  assert.equal(
    normalizeEnvValue("VITE_FIREBASE_API_KEY='AIzaSyTestKey123'", "VITE_FIREBASE_API_KEY"),
    "AIzaSyTestKey123"
  );
  assert.equal(
    normalizeEnvValue("VITE_FIREBASE_API_KEY=AIzaSyTestKey123\r\n", "VITE_FIREBASE_API_KEY"),
    "AIzaSyTestKey123"
  );
  assert.equal(normalizeEnvValue(undefined), "");
});

test("Firebase config validation rejects placeholders and malformed production values", () => {
  const validConfig = {
    apiKey: "AIzaSyExampleKey1234567890abcdef",
    authDomain: "campusfix-nmiet-2026.firebaseapp.com",
    projectId: "campusfix-nmiet-2026",
    appId: "1:532807673512:web:fc5fc604d614f79de8449d"
  };
  assert.equal(isValidFirebaseConfig(validConfig), true);
  assert.deepEqual(getFirebaseConfigErrors(validConfig), []);

  const brokenVercelConfig = {
    apiKey: "AIzaSyExampleKey1234567890abcdef",
    authDomain: "Your Firebase auth domain",
    projectId: "Your Firebase project ID",
    appId: "campusfix-nmiet-2026"
  };
  assert.equal(isValidFirebaseConfig(brokenVercelConfig), false);
  const errors = getFirebaseConfigErrors(brokenVercelConfig);
  assert.deepEqual(errors, [
    "VITE_FIREBASE_AUTH_DOMAIN",
    "VITE_FIREBASE_PROJECT_ID",
    "VITE_FIREBASE_APP_ID"
  ]);
});

test("RBAC routing, redirect sanitization, and Admin portal access checks prevent privilege escalation", () => {
  assert.equal(sanitizeRedirectPath("/student/report?wing=A%20Wing"), "/student/report?wing=A%20Wing");
  assert.equal(sanitizeRedirectPath("//evil.example.com"), null);
  assert.equal(sanitizeRedirectPath("https://evil.example.com"), null);
  assert.equal(sanitizeRedirectPath("/\\bad"), null);

  assert.deepEqual(
    evaluateRouteAccess({
      isFirebaseConfigured: true,
      loading: false,
      user: null,
      currentPath: "/admin/complaints"
    }),
    { action: "redirect", to: "/login?redirect=%2Fadmin%2Fcomplaints" }
  );

  // Transient authError must block role-based bounce to /student
  assert.deepEqual(
    evaluateRouteAccess({
      isFirebaseConfigured: true,
      loading: false,
      user: { uid: "u1" },
      role: "student",
      authError: "Firestore unavailable",
      allowedRoles: ["admin"]
    }),
    { action: "profile-error" }
  );

  // Student blocked from Admin routes
  assert.deepEqual(
    evaluateRouteAccess({
      isFirebaseConfigured: true,
      loading: false,
      user: { uid: "stu1" },
      role: "student",
      authError: null,
      allowedRoles: ["admin"]
    }),
    { action: "redirect", to: "/student" }
  );

  // Admin portal login checks
  const deniedStudent = evaluateAdminPortalAccess(
    { uid: "s1", email: "student@nmiet.edu.in", role: "student" },
    "admin"
  );
  assert.equal(deniedStudent.allowed, false);
  assert.match(deniedStudent.errorMessage, /Access denied/);

  const pendingStaff = evaluateAdminPortalAccess(
    { uid: "adm1", email: "staff@nmiet.edu.in", role: "student", requestedRole: "admin" },
    "admin"
  );
  assert.equal(pendingStaff.allowed, false);
  assert.equal(pendingStaff.pendingActivationUid, "adm1");
  assert.match(pendingStaff.errorMessage, /pending activation/);

  const verifiedAdmin = evaluateAdminPortalAccess(
    { uid: "adm1", email: "staff@nmiet.edu.in", role: "admin" },
    "admin"
  );
  assert.equal(verifiedAdmin.allowed, true);
  assert.equal(verifiedAdmin.resolvedRole, "admin");
});

test("Auth error mapping and image upload validation reject unsafe or oversized inputs", () => {
  assert.match(mapAuthErrorMessage({ code: "auth/email-already-in-use" }), /already exists/);
  assert.match(mapAuthErrorMessage({ code: "auth/invalid-credential" }), /Invalid email or password/);
  assert.match(mapAuthErrorMessage({ code: "auth/unauthorized-domain" }), /not yet authorized/);

  assert.equal(validateImageFile(null).valid, true);
  assert.equal(
    validateImageFile({ type: "image/webp", size: 1024 * 1024 }).valid,
    true
  );
  assert.equal(
    validateImageFile({ type: "image/svg+xml", size: 1024 }).valid,
    false
  );
  assert.equal(
    validateImageFile({ type: "image/png", size: 6 * 1024 * 1024 }).valid,
    false
  );
});

test("paginateItems clamps boundaries and slices collections deterministically", () => {
  assert.deepEqual(paginateItems([], 3, 10), {
    items: [],
    page: 1,
    pageSize: 10,
    totalItems: 0,
    totalPages: 1,
    startItem: 0,
    endItem: 0,
    hasPrev: false,
    hasNext: false
  });

  const sample = Array.from({ length: 23 }, (_, idx) => idx + 1);
  const p2 = paginateItems(sample, 2, 10);
  assert.equal(p2.page, 2);
  assert.equal(p2.totalPages, 3);
  assert.equal(p2.startItem, 11);
  assert.equal(p2.endItem, 20);
  assert.equal(p2.hasPrev, true);
  assert.equal(p2.hasNext, true);
  assert.deepEqual(p2.items, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);

  const pOverflow = paginateItems(sample, 99, 10);
  assert.equal(pOverflow.page, 3);
  assert.deepEqual(pOverflow.items, [21, 22, 23]);
  assert.equal(pOverflow.hasNext, false);
});

test("Accessibility landmarks, dialogs, and Vercel security headers are configured in source files", () => {
  const publicLayout = fs.readFileSync("src/components/layout/PublicLayout.jsx", "utf8");
  const portalLayout = fs.readFileSync("src/components/layout/PortalLayout.jsx", "utf8");
  const adminQueue = fs.readFileSync("src/pages/AdminComplaintsPage.jsx", "utf8");
  const vercel = JSON.parse(fs.readFileSync("vercel.json", "utf8"));

  assert.ok(publicLayout.includes('href="#main-content"'));
  assert.ok(portalLayout.includes('href="#main-content"'));
  assert.ok(portalLayout.includes('role="dialog"'));
  assert.ok(adminQueue.includes('role="dialog"'));
  assert.ok(adminQueue.includes('aria-modal="true"'));
  assert.ok(adminQueue.includes('htmlFor="triage-status"'));

  const headerKeys = vercel.headers[0].headers.map((h) => h.key);
  assert.ok(headerKeys.includes("X-Content-Type-Options"));
  assert.ok(headerKeys.includes("X-Frame-Options"));
  assert.ok(headerKeys.includes("Referrer-Policy"));
});
