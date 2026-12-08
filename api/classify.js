import { GoogleGenAI } from "@google/genai";
import {
  CATEGORIES,
  DEPARTMENTS,
  PRIORITIES,
  SEVERITIES,
  WINGS,
  isValidLocationForWing
} from "../src/constants/campus.js";
import {
  classifyComplaintRuleBased,
  getFacilityEquipmentContext,
  validateAiPayload
} from "../src/services/classifierFallback.js";

const CLASSIFICATION_SCHEMA = {
  type: "object",
  properties: {
    category: {
      type: "string",
      enum: CATEGORIES,
      description: "Primary maintenance category for the complaint."
    },
    priority: {
      type: "string",
      enum: PRIORITIES,
      description: "Operational urgency for campus maintenance resolution."
    },
    severity: {
      type: "string",
      enum: SEVERITIES,
      description: "Safety and infrastructure impact severity."
    },
    department: {
      type: "string",
      enum: DEPARTMENTS,
      description: "Responsible NMIET campus maintenance department."
    },
    summary: {
      type: "string",
      description:
        "Concise 1-sentence technical summary using ONLY the provided authoritative location. Never invent room numbers or lab names."
    },
    recommended_action: {
      type: "string",
      description:
        "Practical, concise next inspection or repair step for maintenance staff."
    },
    reason: {
      type: "string",
      description:
        "Concise 1-2 sentence explanation of why the system selected this category, priority, and department using only provided facts and historical metrics."
    },
    confidence: {
      type: "number",
      description: "Classification confidence between 0.0 and 1.0."
    }
  },
  required: [
    "category",
    "priority",
    "severity",
    "department",
    "summary",
    "recommended_action",
    "reason",
    "confidence"
  ]
};

const SYSTEM_INSTRUCTION = `You are the CampusFix Issue Triage Engine for Nutan Maharashtra Institute of Engineering and Technology (NMIET).
Analyse the student's campus maintenance complaint and classify it strictly into the provided JSON schema.

CRITICAL RULES:
1. The wing, locationType, and locationName provided in the input are AUTHORITATIVE. NEVER invent room numbers, laboratory names, or floor numbers.
2. Choose category strictly from: ${CATEGORIES.join(", ")}.
3. Choose priority and severity strictly from: ${PRIORITIES.join(", ")}.
   - Critical: immediate safety hazards, exposed electrical wiring, sparks, smoke, serious flooding, gas leaks, shattered glass.
   - High: major infrastructure or equipment failures affecting important campus activities (lab PCs not booting, Wi-Fi/internet down, projector dead, active water leak, broken doors/locks).
   - Medium: operational problems affecting multiple users or normal campus usage.
   - Low: minor issues with limited impact or cosmetic wear.
4. Choose department strictly from: ${DEPARTMENTS.join(", ")}.
5. In 'reason', concisely explain WHY the chosen category and priority match the complaint text, facility/equipment context, and provided historical complaint counts without fabricating facts or inflated confidence.
6. These assessments are suggestions to assist administrators, never automatic final decisions or ticket closures.`;

function sanitizeHistoricalContext(raw) {
  if (!raw || typeof raw !== "object") return null;
  const openAtLocationCount = Math.min(
    999,
    Math.max(0, Math.floor(Number(raw.openAtLocationCount) || 0))
  );
  const similarOpenCount = Math.min(
    999,
    Math.max(0, Math.floor(Number(raw.similarOpenCount) || 0))
  );
  const totalAtFacilityCount = Math.min(
    999,
    Math.max(0, Math.floor(Number(raw.totalAtFacilityCount) || 0))
  );
  const recurringCategories = Array.isArray(raw.recurringCategories)
    ? raw.recurringCategories
        .filter((c) => typeof c === "string" && CATEGORIES.includes(c))
        .slice(0, 3)
    : [];
  if (
    openAtLocationCount === 0 &&
    similarOpenCount === 0 &&
    totalAtFacilityCount === 0 &&
    recurringCategories.length === 0
  ) {
    return null;
  }
  return {
    openAtLocationCount,
    similarOpenCount,
    totalAtFacilityCount,
    recurringCategories
  };
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

function cleanEnvString(val, keyName = "") {
  if (typeof val !== "string") return "";
  let cleaned = val.trim();
  if (keyName && cleaned.startsWith(`${keyName}=`)) {
    cleaned = cleaned.slice(keyName.length + 1).trim();
  }
  return cleaned.replace(/^['"]+|['"]+$/g, "").trim();
}

async function verifyFirebaseIdTokenIfPresent(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  const firebaseWebApiKey =
    cleanEnvString(process.env.FIREBASE_WEB_API_KEY, "FIREBASE_WEB_API_KEY") ||
    cleanEnvString(process.env.VITE_FIREBASE_API_KEY, "VITE_FIREBASE_API_KEY");

  if (!firebaseWebApiKey) {
    return { verified: false, skipped: true };
  }
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { verified: false, skipped: false, reason: "Missing Bearer token" };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return { verified: false, skipped: false, reason: "Empty token" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ idToken })
      }
    );
    if (!resp.ok) {
      return { verified: false, skipped: false, reason: "Invalid Firebase session token" };
    }
    const data = await resp.json();
    const user = data?.users?.[0];
    return user?.localId
      ? { verified: true, uid: user.localId }
      : { verified: false, skipped: false, reason: "Token user not found" };
  } catch {
    return {
      verified: false,
      skipped: false,
      unavailable: true,
      reason: "Authentication verification service unavailable"
    };
  } finally {
    clearTimeout(timer);
  }
}

const GEMINI_TIMEOUT_MS = 10000;

function withTimeout(promise, timeoutMs, message) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

function extractJsonText(rawText) {
  if (typeof rawText !== "string") return "";
  const trimmed = rawText.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const tokenCheck = await verifyFirebaseIdTokenIfPresent(req);
  if (!tokenCheck.skipped && !tokenCheck.verified) {
    const status = tokenCheck.unavailable ? 503 : 401;
    return res.status(status).json({
      error:
        tokenCheck.reason ||
        "Unauthorized request. Please sign in to submit a complaint."
    });
  }

  const body = parseBody(req);
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const wing = typeof body.wing === "string" ? body.wing.trim() : "";
  const locationType =
    typeof body.locationType === "string" ? body.locationType.trim() : "";
  const locationName =
    typeof body.locationName === "string" ? body.locationName.trim() : "";

  if (title.length < 3 || title.length > 180) {
    return res.status(400).json({
      error: "Complaint title must be between 3 and 180 characters."
    });
  }
  if (description.length < 10 || description.length > 4000) {
    return res.status(400).json({
      error: "Complaint description must be between 10 and 4000 characters."
    });
  }
  if (!WINGS.includes(wing) || !isValidLocationForWing(wing, locationType)) {
    return res.status(400).json({
      error: "Invalid NMIET wing or location type selection."
    });
  }

  const historicalContext = sanitizeHistoricalContext(body.historicalContext);
  const context = {
    title,
    description,
    wing,
    locationType,
    locationName,
    historicalContext
  };
  const apiKey = cleanEnvString(process.env.GEMINI_API_KEY, "GEMINI_API_KEY");

  if (!apiKey || apiKey === "your_google_gemini_api_key") {
    const fallback = classifyComplaintRuleBased(context);
    return res.status(200).json({
      ...fallback,
      model: "rule-based-fallback",
      fallbackReason: "GEMINI_API_KEY not configured on server"
    });
  }

  const preferredModel = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
  const modelsToTry =
    preferredModel === "gemini-3.5-flash-lite"
      ? ["gemini-3.5-flash-lite"]
      : [preferredModel, "gemini-3.5-flash-lite"];

  const equipmentContext = getFacilityEquipmentContext(wing, locationType);
  const historyLines = historicalContext
    ? [
        "",
        "Non-PII Historical Facility Context (from live database):",
        `- Open unresolved tickets at selected location: ${historicalContext.openAtLocationCount}`,
        `- Similar unresolved tickets detected: ${historicalContext.similarOpenCount}`,
        `- Total recorded signals in this facility type: ${historicalContext.totalAtFacilityCount}`,
        ...(historicalContext.recurringCategories.length
          ? [
              `- Recurring categories here: ${historicalContext.recurringCategories.join(", ")}`
            ]
          : [])
      ]
    : [];

  const prompt = [
    "NMIET Authoritative Location (do not alter or invent room/lab numbers):",
    `- Wing: ${wing}`,
    `- Location Type: ${locationType}`,
    `- Selected Location: ${locationName || `${locationType} — ${wing}`}`,
    `- Facility Equipment Context: ${equipmentContext}`,
    ...historyLines,
    "",
    "Student Complaint:",
    `- Title: ${title}`,
    `- Description: ${description}`
  ].join("\n");

  const client = new GoogleGenAI({ apiKey });

  let lastErrorMessage = "Gemini API unavailable";
  for (const model of modelsToTry) {
    try {
      const interaction = await withTimeout(
        client.interactions.create({
          model,
          system_instruction: SYSTEM_INSTRUCTION,
          input: prompt,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: CLASSIFICATION_SCHEMA
          }
        }),
        GEMINI_TIMEOUT_MS,
        "Gemini AI request timed out"
      );

      const rawJson = extractJsonText(interaction?.output_text);
      const parsed = JSON.parse(rawJson);
      const validated = validateAiPayload(parsed, context);

      if (validated) {
        return res.status(200).json({
          ...validated,
          source: "gemini",
          model
        });
      }
      lastErrorMessage = "Gemini response failed schema validation";
    } catch (err) {
      lastErrorMessage =
        err?.message || "Gemini classification request failed";
      // Retry on transient/rate-limit/model errors with secondary model, then fallback
    }
  }

  const fallback = classifyComplaintRuleBased(context);
  return res.status(200).json({
    ...fallback,
    model: "rule-based-fallback",
    fallbackReason: lastErrorMessage
  });
}
