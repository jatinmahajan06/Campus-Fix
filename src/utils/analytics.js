import {
  calculateResolutionHours,
  toJsDate
} from "./formatters.js";

/**
 * Transparent institutional target turnaround windows (hours) for unresolved
 * NMIET campus complaints before flagging as overdue for coordinator follow-up.
 */
export const SLA_THRESHOLD_HOURS = {
  Critical: 12,
  High: 24,
  Medium: 72,
  Low: 168
};

export function getSlaThresholdHours(priority = "Medium") {
  return SLA_THRESHOLD_HOURS[priority] ?? SLA_THRESHOLD_HOURS.Medium;
}

export function getComplaintAgeHours(complaint, nowMs = Date.now()) {
  if (!complaint || complaint.status === "Resolved") return null;
  const created = toJsDate(complaint.createdAt);
  if (!created) return null;
  return Math.max(0, (nowMs - created.getTime()) / (1000 * 60 * 60));
}

export function evaluateComplaintSla(complaint, nowMs = Date.now()) {
  const thresholdHours = getSlaThresholdHours(complaint?.priority);
  if (!complaint || complaint.status === "Resolved") {
    return {
      overdue: false,
      ageHours: null,
      thresholdHours,
      overdueByHours: 0
    };
  }
  const ageHours = getComplaintAgeHours(complaint, nowMs);
  if (ageHours === null) {
    return {
      overdue: false,
      ageHours: null,
      thresholdHours,
      overdueByHours: 0
    };
  }
  const overdueByHours = Math.max(0, ageHours - thresholdHours);
  return {
    overdue: overdueByHours > 0,
    ageHours,
    thresholdHours,
    overdueByHours
  };
}

export function computeLocationHotspots(complaints = []) {
  const totalCount = complaints.length;
  const map = new Map();

  for (const c of complaints) {
    const locKey = `${c.wing || "Unknown"}::${
      c.locationId || c.locationName || c.locationType || "Unknown"
    }`;
    const entry = map.get(locKey) || {
      key: locKey,
      wing: c.wing || "Unknown",
      locationId: c.locationId || "",
      locationType: c.locationType || "Area",
      locationName: c.locationName || c.locationType || "Unknown Location",
      total: 0,
      unresolved: 0,
      resolved: 0,
      criticalOrHighOpen: 0,
      resolutionDurations: []
    };

    entry.total += 1;
    if (c.status === "Resolved") {
      entry.resolved += 1;
      const hrs = calculateResolutionHours(c.createdAt, c.resolvedAt);
      if (hrs !== null) entry.resolutionDurations.push(hrs);
    } else {
      entry.unresolved += 1;
      if (c.priority === "Critical" || c.priority === "High") {
        entry.criticalOrHighOpen += 1;
      }
    }
    map.set(locKey, entry);
  }

  return Array.from(map.values())
    .map((entry) => {
      const avgHours =
        entry.resolutionDurations.length > 0
          ? entry.resolutionDurations.reduce((a, b) => a + b, 0) /
            entry.resolutionDurations.length
          : null;
      return {
        key: entry.key,
        wing: entry.wing,
        locationId: entry.locationId,
        locationType: entry.locationType,
        locationName: entry.locationName,
        total: entry.total,
        unresolved: entry.unresolved,
        resolved: entry.resolved,
        criticalOrHighOpen: entry.criticalOrHighOpen,
        avgHours,
        sharePct: totalCount > 0 ? Math.round((entry.total / totalCount) * 100) : 0
      };
    })
    .sort(
      (a, b) =>
        b.unresolved - a.unresolved ||
        b.criticalOrHighOpen - a.criticalOrHighOpen ||
        b.total - a.total
    );
}

const PREVENTIVE_GUIDANCE_BY_CATEGORY = {
  Electrical:
    "Schedule preventive load-balancing, MCB trip testing, and switchboard thermal/wiring inspection to prevent repeated power faults.",
  Plumbing:
    "Conduct shutoff valve, joint seal, and drainage line inspection across adjacent wet points before recurring seepage worsens.",
  Infrastructure:
    "Run structural hardware, hinge/latch, and moisture-sealing maintenance check during non-instructional hours.",
  "Information Technology":
    "Audit local switch uplinks, access point channel interference, and port termination health across this zone.",
  Sanitation:
    "Increase housekeeping inspection frequency and verify exhaust/drain trap cleaning cycles for this facility.",
  "Computer Laboratory Equipment":
    "Perform preventive workstation PSU/UPS health checks, peripheral verification, and OS image validation across lab nodes.",
  "Library Equipment":
    "Coordinate preventive equipment servicing and environmental/electrical checks with the C Wing Library desk.",
  "Classroom Equipment":
    "Verify projector mounts, AV cabling, and seating fasteners weekly ahead of lecture hours.",
  Other:
    "Review repeated maintenance requests at this location to establish a preventive maintenance checklist."
};

export function buildRecurringPreventiveInsights(complaints = [], nowMs = Date.now()) {
  const clusters = new Map();

  for (const c of complaints) {
    const key = `${c.wing || "NMIET"}::${
      c.locationId || c.locationType || "Area"
    }::${c.category || "Other"}`;
    const item = clusters.get(key) || {
      key,
      wing: c.wing || "NMIET",
      locationType: c.locationType || "Area",
      locationName: c.locationName || c.locationType || "Configured Area",
      category: c.category || "Other",
      department: c.department || "General Campus Administration",
      total: 0,
      unresolved: 0,
      overdueCount: 0,
      ticketCodes: []
    };

    item.total += 1;
    if (c.status !== "Resolved") {
      item.unresolved += 1;
      if (evaluateComplaintSla(c, nowMs).overdue) {
        item.overdueCount += 1;
      }
    }
    if (c.ticketCode && item.ticketCodes.length < 4) {
      item.ticketCodes.push(c.ticketCode);
    }
    clusters.set(key, item);
  }

  return Array.from(clusters.values())
    .filter((cluster) => cluster.total >= 2)
    .map((cluster) => ({
      ...cluster,
      recommendation:
        PREVENTIVE_GUIDANCE_BY_CATEGORY[cluster.category] ||
        PREVENTIVE_GUIDANCE_BY_CATEGORY.Other,
      evidenceSummary: `${cluster.total} logged ${cluster.category.toLowerCase()} tickets at ${cluster.locationName} (${cluster.unresolved} open${
        cluster.overdueCount > 0 ? `, ${cluster.overdueCount} overdue` : ""
      }).`
    }))
    .sort((a, b) => b.unresolved - a.unresolved || b.total - a.total);
}
