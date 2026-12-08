import { auth } from "./firebase.js";
import {
  classifyComplaintRuleBased,
  validateAiPayload
} from "./classifierFallback.js";

export async function classifyComplaintWithAI({
  title,
  description,
  wing,
  locationType,
  locationName,
  historicalContext = null
}) {
  const context = {
    title,
    description,
    wing,
    locationType,
    locationName,
    ...(historicalContext ? { historicalContext } : {})
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);

  try {
    const headers = { "Content-Type": "application/json" };
    if (auth?.currentUser) {
      const token = await auth.currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const response = await fetch("/api/classify", {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify(context)
    });

    if (!response.ok) {
      throw new Error(`Classification API returned ${response.status}`);
    }

    const data = await response.json();
    const validated = validateAiPayload(data, context);
    if (!validated) {
      throw new Error("Invalid AI classification payload");
    }

    return {
      ...validated,
      source: data.source === "gemini" ? "gemini" : "fallback",
      model: String(
        data.model ||
          (data.source === "gemini"
            ? "gemini-4-hydrogen"
            : "rule-based-fallback")
      ).slice(0, 100),
      fallbackReason: data.fallbackReason
        ? String(data.fallbackReason).slice(0, 500)
        : null
    };
  } catch (error) {
    const fallback = classifyComplaintRuleBased(context);
    return {
      ...fallback,
      model: "rule-based-fallback",
      fallbackReason: String(error?.message || "Client fallback activated").slice(
        0,
        500
      )
    };
  } finally {
    clearTimeout(timer);
  }
}
