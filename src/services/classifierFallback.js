import {
  CATEGORIES,
  DEPARTMENTS,
  PRIORITIES,
  SEVERITIES
} from "../constants/campus.js";

const CRITICAL_SIGNALS = [
  "spark",
  "sparks",
  "smoke",
  "fire",
  "short circuit",
  "short-circuit",
  "shock",
  "electrocution",
  "exposed wire",
  "live wire",
  "flooding",
  "burst pipe",
  "ceiling collapse",
  "glass shattered",
  "broken glass",
  "burning smell",
  "gas leak",
  "hazardous"
];

const HIGH_SIGNALS = [
  "not working",
  "not starting",
  "not turning on",
  "won't turn on",
  "does not power",
  "doesn't power",
  "won't power",
  "not booting",
  "won't start",
  "cannot boot",
  "power outage",
  "no power",
  "blackout",
  "tripped",
  "mcb",
  "water leak",
  "leaking",
  "overflow",
  "blocked drain",
  "no water",
  "wifi down",
  "no internet",
  "network down",
  "server down",
  "projector dead",
  "monitor dead",
  "ac failure",
  "ac not cooling",
  "urgent",
  "broken lock",
  "door jammed"
];

const LOW_SIGNALS = [
  "minor",
  "cosmetic",
  "scratch",
  "scratched",
  "slightly",
  "paint peeling",
  "flickering occasionally",
  "dusty",
  "squeaking",
  "loose screw",
  "slow",
  "suggestion"
];

const CATEGORY_RULES = [
  {
    category: "Electrical",
    department: "Electrical Maintenance",
    keywords: [
      "power",
      "electricity",
      "electrical",
      "switch",
      "socket",
      "plug",
      "wiring",
      "wire",
      "mcb",
      "breaker",
      "short circuit",
      "spark",
      "voltage",
      "ups",
      "inverter",
      "tube light",
      "tubelight",
      "bulb",
      "led",
      "lighting",
      "light",
      "fan",
      "ceiling fan",
      "air conditioner",
      "ac "
    ]
  },
  {
    category: "Plumbing",
    department: "Plumbing & Water Supply",
    keywords: [
      "water",
      "leak",
      "leaking",
      "leakage",
      "pipe",
      "tap",
      "faucet",
      "flush",
      "washbasin",
      "sink",
      "drain",
      "drainage",
      "clog",
      "clogged",
      "overflow",
      "water cooler",
      "drinking water",
      "seepage"
    ]
  },
  {
    category: "Sanitation",
    department: "Housekeeping & Sanitation",
    keywords: [
      "washroom",
      "toilet",
      "restroom",
      "urinal",
      "dirty",
      "unclean",
      "garbage",
      "trash",
      "dustbin",
      "smell",
      "odour",
      "odor",
      "foul",
      "hygiene",
      "sanitation",
      "sweeping",
      "mop",
      "pest",
      "mosquito"
    ]
  },
  {
    category: "Computer Laboratory Equipment",
    department: "Computer Laboratory Support",
    keywords: [
      "pc",
      "desktop",
      "computer",
      "workstation",
      "monitor",
      "screen",
      "keyboard",
      "mouse",
      "cpu",
      "ram",
      "boot",
      "not starting",
      "os ",
      "ubuntu",
      "windows",
      "compiler",
      "ide",
      "software",
      "driver",
      "usb port",
      "headset",
      "lab system",
      "lan cable"
    ]
  },
  {
    category: "Information Technology",
    department: "IT & Network Support",
    keywords: [
      "wifi",
      "wi-fi",
      "internet",
      "network",
      "ethernet",
      "lan",
      "router",
      "access point",
      "bandwidth",
      "connection",
      "connectivity",
      "dns",
      "portal",
      "login error",
      "ip address",
      "firewall",
      "packet loss"
    ]
  },
  {
    category: "Library Equipment",
    department: "Library Facilities & Support",
    keywords: [
      "barcode",
      "scanner",
      "opac",
      "library terminal",
      "library computer",
      "reading desk",
      "book rack",
      "bookshelf",
      "library chair",
      "study lamp",
      "library ac",
      "rfid"
    ]
  },
  {
    category: "Classroom Equipment",
    department: "Classroom Facilities",
    keywords: [
      "projector",
      "smartboard",
      "smart board",
      "whiteboard",
      "blackboard",
      "chalkboard",
      "podium",
      "microphone",
      "mic ",
      "speaker",
      "bench",
      "desks",
      "desk",
      "chair",
      "duster",
      "hdmi",
      "vga",
      "audio system"
    ]
  },
  {
    category: "Infrastructure",
    department: "Civil & Infrastructure Maintenance",
    keywords: [
      "wall",
      "ceiling",
      "roof",
      "door",
      "window",
      "glass",
      "tile",
      "floor",
      "stair",
      "railing",
      "hinge",
      "lock",
      "latch",
      "crack",
      "damp",
      "paint",
      "plaster",
      "corridor",
      "ramp",
      "parking"
    ]
  }
];

function includesKeyword(text, keyword) {
  const normalized = ` ${text.toLowerCase()} `;
  const term = keyword.toLowerCase();
  if (term.endsWith(" ")) {
    return normalized.includes(` ${term}`);
  }
  return normalized.includes(term);
}

export function normalizeDepartment(dept, category) {
  if (typeof dept === "string" && DEPARTMENTS.includes(dept)) {
    return dept;
  }
  const matched = CATEGORY_RULES.find((r) => r.category === category);
  return matched ? matched.department : "General Campus Administration";
}

export function getFacilityEquipmentContext(wing = "", locationType = "") {
  if (locationType === "Computer Laboratories") {
    return `${wing || "NMIET"} Computer Laboratories (workstations, monitors, UPS/power sockets, LAN cabling, and laboratory software).`;
  }
  if (locationType === "Library") {
    return "C Wing Central Campus Library (OPAC/barcode terminals, reading-hall lighting, air conditioning, study seating, and book racks).";
  }
  if (locationType === "Classrooms") {
    return `${wing || "NMIET"} Classrooms (projectors, smartboards, audio/AV points, classroom benches, lighting, and fans).`;
  }
  return `${wing || "NMIET"} Other Common Areas (corridors, washrooms, drinking-water points, staircases, and general electrical fittings).`;
}

export function validateAiPayload(raw, context = {}) {
  const safe = raw && typeof raw === "object" ? raw : {};

  const category = CATEGORIES.includes(safe.category)
    ? safe.category
    : null;
  const priority = PRIORITIES.includes(safe.priority) ? safe.priority : null;
  const severity = SEVERITIES.includes(safe.severity) ? safe.severity : null;

  if (!category || !priority || !severity) {
    return null;
  }

  const department = normalizeDepartment(safe.department, category);
  const authoritativePlace =
    context.locationName || context.wing || "NMIET campus";
  const summary =
    typeof safe.summary === "string" && safe.summary.trim().length >= 8
      ? safe.summary.trim().slice(0, 240)
      : `${category} issue reported at ${authoritativePlace}.`;

  const recommended_action =
    typeof safe.recommended_action === "string" &&
    safe.recommended_action.trim().length >= 8
      ? safe.recommended_action.trim().slice(0, 280)
      : `Dispatch ${department} team to inspect and resolve the reported issue.`;

  const reason =
    typeof safe.reason === "string" && safe.reason.trim().length >= 8
      ? safe.reason.trim().slice(0, 420)
      : `Assigned ${category} (${priority} priority) based on reported symptoms at ${authoritativePlace} and routed to ${department}.`.slice(
          0,
          420
        );

  let confidence = Number(safe.confidence);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    confidence = 0.82;
  }
  confidence = Number(confidence.toFixed(2));

  return {
    category,
    priority,
    severity,
    department,
    summary,
    recommended_action,
    reason,
    confidence
  };
}

export function classifyComplaintRuleBased({
  title = "",
  description = "",
  wing = "",
  locationType = "",
  locationName = "",
  historicalContext = null
}) {
  const combined = `${title} ${description}`.toLowerCase().trim();

  // Score categories and collect matched lexical evidence for explainability
  let bestCategory = "Other";
  let bestDepartment = "General Campus Administration";
  let bestScore = 0;
  let bestMatchedTerms = [];
  let contextBoostApplied = false;

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    const matchedTerms = [];
    for (const kw of rule.keywords) {
      if (includesKeyword(combined, kw)) {
        score += kw.includes(" ") ? 2 : 1;
        if (matchedTerms.length < 4) matchedTerms.push(kw.trim());
      }
    }

    let boosted = false;
    // Contextual boost from authoritative locationType without overriding clear electrical/plumbing/IT signals
    if (
      locationType === "Computer Laboratories" &&
      rule.category === "Computer Laboratory Equipment" &&
      score > 0
    ) {
      score += 2;
      boosted = true;
    }
    if (
      locationType === "Library" &&
      rule.category === "Library Equipment" &&
      score > 0
    ) {
      score += 2;
      boosted = true;
    }
    if (
      locationType === "Classrooms" &&
      rule.category === "Classroom Equipment" &&
      score > 0
    ) {
      score += 1.5;
      boosted = true;
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = rule.category;
      bestDepartment = rule.department;
      bestMatchedTerms = matchedTerms;
      contextBoostApplied = boosted;
    }
  }

  // Location-type sensible default when text has generic failure words ("broken", "damaged", "issue")
  let usedFacilityDefault = false;
  if (bestScore === 0) {
    if (locationType === "Computer Laboratories") {
      bestCategory = "Computer Laboratory Equipment";
      bestDepartment = "Computer Laboratory Support";
      usedFacilityDefault = true;
    } else if (locationType === "Library") {
      bestCategory = "Library Equipment";
      bestDepartment = "Library Facilities & Support";
      usedFacilityDefault = true;
    } else if (locationType === "Classrooms") {
      bestCategory = "Classroom Equipment";
      bestDepartment = "Classroom Facilities";
      usedFacilityDefault = true;
    }
  }

  // Determine Priority & Severity using explicit guidelines + facility + historical context
  let priority = "Medium";
  let severity = "Medium";
  let priorityBasis = "moderate disruption to normal academic/campus usage";

  const matchedCritical = CRITICAL_SIGNALS.filter((s) =>
    includesKeyword(combined, s)
  );
  const matchedHigh = HIGH_SIGNALS.filter((s) => includesKeyword(combined, s));
  const matchedLow = LOW_SIGNALS.filter((s) => includesKeyword(combined, s));

  const openAtLocationCount = Math.max(
    0,
    Number(historicalContext?.openAtLocationCount) || 0
  );
  const similarOpenCount = Math.max(
    0,
    Number(historicalContext?.similarOpenCount) || 0
  );

  let historicalEscalated = false;

  if (matchedCritical.length > 0) {
    priority = "Critical";
    severity = "Critical";
    priorityBasis = `immediate safety/hazard indicator ("${matchedCritical[0]}")`;
  } else if (matchedHigh.length > 0) {
    priority = "High";
    severity = "High";
    priorityBasis = `major operational outage indicator ("${matchedHigh[0]}")`;
  } else if (matchedLow.length > 0 && similarOpenCount < 2) {
    priority = "Low";
    severity = "Low";
    priorityBasis = `minor/limited-impact cue ("${matchedLow[0]}")`;
  } else if (
    locationType === "Computer Laboratories" &&
    (bestCategory === "Electrical" || bestCategory === "Information Technology")
  ) {
    priority = "High";
    severity = "Medium";
    priorityBasis = `core ${bestCategory.toLowerCase()} disruption inside ${wing || "NMIET"} Computer Laboratories`;
  } else if (similarOpenCount >= 1 || openAtLocationCount >= 2) {
    priority = "High";
    severity = "Medium";
    historicalEscalated = true;
    priorityBasis = `recurring unresolved reports (${Math.max(
      similarOpenCount,
      openAtLocationCount
    )} open) at this facility`;
  }

  const authoritativePlace =
    locationName || `${locationType || "Area"} (${wing || "NMIET"})`;
  const cleanTitle = title.trim() || `${bestCategory} issue`;

  const actionByDept = {
    "Electrical Maintenance":
      "Isolate affected circuit if unsafe and assign an authorised campus electrician for inspection.",
    "Plumbing & Water Supply":
      "Inspect supply lines, valves, and drainage to stop leakage and restore normal water flow.",
    "Civil & Infrastructure Maintenance":
      "Schedule structural/carpentry inspection and secure any damaged fixture.",
    "IT & Network Support":
      "Verify switch/AP connectivity, uplink health, and campus Wi-Fi/LAN authentication.",
    "Computer Laboratory Support":
      "Inspect workstation hardware, peripherals, power supply, and laboratory software image.",
    "Library Facilities & Support":
      "Coordinate with C Wing Library desk to inspect equipment and restore study environment.",
    "Classroom Facilities":
      "Inspect classroom AV/seating hardware prior to scheduled lecture sessions.",
    "Housekeeping & Sanitation":
      "Dispatch housekeeping team for immediate cleaning, sanitisation, and odour mitigation.",
    "General Campus Administration":
      "Review complaint details and route to the appropriate NMIET maintenance supervisor."
  };

  const categoryBasis = bestMatchedTerms.length
    ? `matched terms (${bestMatchedTerms.slice(0, 3).join(", ")})${
        contextBoostApplied ? ` within ${locationType}` : ""
      }`
    : usedFacilityDefault
    ? `selected ${locationType} facility context at ${authoritativePlace}`
    : `general campus report context`;

  const historyNote =
    !historicalEscalated && openAtLocationCount > 0
      ? ` Historical check: ${openAtLocationCount} unresolved issue(s) already active at this location.`
      : "";

  const reason = `Category '${bestCategory}' selected from ${categoryBasis}; '${priority}' priority suggested due to ${priorityBasis}.${historyNote}`.slice(
    0,
    420
  );

  const confidence = bestScore >= 3 ? 0.84 : bestScore >= 1 ? 0.76 : 0.64;

  return {
    category: bestCategory,
    priority,
    severity,
    department: bestDepartment,
    summary: `${cleanTitle} reported at ${authoritativePlace}.`.slice(0, 240),
    recommended_action:
      actionByDept[bestDepartment] || actionByDept["General Campus Administration"],
    reason,
    confidence,
    source: "fallback"
  };
}
