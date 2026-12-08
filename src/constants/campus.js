export const CAMPUS_ID = "nmiet";

export const INSTITUTION = {
  shortName: "NMIET",
  fullName: "Nutan Maharashtra Institute of Engineering and Technology",
  productName: "CampusFix",
  tagline: "A Smarter Campus Starts Here.",
  fullTitle:
    "CampusFix — AI-Powered Smart Campus Issue Reporting, Prioritisation and Resolution Platform"
};

export const WINGS = ["A Wing", "B Wing", "C Wing"];

export const WING_METADATA = {
  "A Wing": {
    id: "A Wing",
    title: "A Wing",
    subtitle: "Academic & Laboratory Wing",
    description:
      "Houses Computer Laboratories, Classrooms, and Other Academic & Common Areas.",
    locationTypes: ["Computer Laboratories", "Classrooms", "Other Areas"],
    hasVerifiedPhoto: true,
    imagePath: "/images/nmiet-a-wing.webp",
    imageAlt: "NMIET A Wing building exterior"
  },
  "B Wing": {
    id: "B Wing",
    title: "B Wing",
    subtitle: "Academic & Laboratory Wing",
    description:
      "Houses Computer Laboratories, Classrooms, and Other Academic & Common Areas.",
    locationTypes: ["Computer Laboratories", "Classrooms", "Other Areas"],
    hasVerifiedPhoto: false,
    imagePath: null,
    imageAlt: null
  },
  "C Wing": {
    id: "C Wing",
    title: "C Wing",
    subtitle: "Central Library & Academic Wing",
    description:
      "Houses the Campus Library along with Computer Laboratories, Classrooms, and Other Areas.",
    locationTypes: ["Library", "Computer Laboratories", "Classrooms", "Other Areas"],
    hasVerifiedPhoto: false,
    imagePath: null,
    imageAlt: null
  }
};

export const LOCATION_TYPES_BY_WING = {
  "A Wing": ["Computer Laboratories", "Classrooms", "Other Areas"],
  "B Wing": ["Computer Laboratories", "Classrooms", "Other Areas"],
  "C Wing": ["Library", "Computer Laboratories", "Classrooms", "Other Areas"]
};

export const ALL_LOCATION_TYPES = [
  "Computer Laboratories",
  "Classrooms",
  "Library",
  "Other Areas"
];

export const CATEGORIES = [
  "Electrical",
  "Plumbing",
  "Infrastructure",
  "Information Technology",
  "Sanitation",
  "Computer Laboratory Equipment",
  "Library Equipment",
  "Classroom Equipment",
  "Other"
];

export const PRIORITIES = ["Low", "Medium", "High", "Critical"];

export const SEVERITIES = ["Low", "Medium", "High", "Critical"];

export const COMPLAINT_STATUSES = [
  "Pending",
  "Under Review",
  "In Progress",
  "Resolved"
];

export const DEPARTMENTS = [
  "Electrical Maintenance",
  "Plumbing & Water Supply",
  "Civil & Infrastructure Maintenance",
  "IT & Network Support",
  "Computer Laboratory Support",
  "Library Facilities & Support",
  "Classroom Facilities",
  "Housekeeping & Sanitation",
  "General Campus Administration"
];

export const DEFAULT_NMIET_LOCATIONS = [
  {
    locationId: "a-wing-computer-laboratories",
    campusId: CAMPUS_ID,
    wing: "A Wing",
    locationType: "Computer Laboratories",
    locationName: "Computer Laboratory — A Wing",
    isActive: true
  },
  {
    locationId: "a-wing-classrooms",
    campusId: CAMPUS_ID,
    wing: "A Wing",
    locationType: "Classrooms",
    locationName: "Classrooms — A Wing",
    isActive: true
  },
  {
    locationId: "a-wing-other-areas",
    campusId: CAMPUS_ID,
    wing: "A Wing",
    locationType: "Other Areas",
    locationName: "Other Areas — A Wing",
    isActive: true
  },
  {
    locationId: "b-wing-computer-laboratories",
    campusId: CAMPUS_ID,
    wing: "B Wing",
    locationType: "Computer Laboratories",
    locationName: "Computer Laboratory — B Wing",
    isActive: true
  },
  {
    locationId: "b-wing-classrooms",
    campusId: CAMPUS_ID,
    wing: "B Wing",
    locationType: "Classrooms",
    locationName: "Classrooms — B Wing",
    isActive: true
  },
  {
    locationId: "b-wing-other-areas",
    campusId: CAMPUS_ID,
    wing: "B Wing",
    locationType: "Other Areas",
    locationName: "Other Areas — B Wing",
    isActive: true
  },
  {
    locationId: "c-wing-library",
    campusId: CAMPUS_ID,
    wing: "C Wing",
    locationType: "Library",
    locationName: "Library — C Wing",
    isActive: true
  },
  {
    locationId: "c-wing-computer-laboratories",
    campusId: CAMPUS_ID,
    wing: "C Wing",
    locationType: "Computer Laboratories",
    locationName: "Computer Laboratory — C Wing",
    isActive: true
  },
  {
    locationId: "c-wing-classrooms",
    campusId: CAMPUS_ID,
    wing: "C Wing",
    locationType: "Classrooms",
    locationName: "Classrooms — C Wing",
    isActive: true
  },
  {
    locationId: "c-wing-other-areas",
    campusId: CAMPUS_ID,
    wing: "C Wing",
    locationType: "Other Areas",
    locationName: "Other Areas — C Wing",
    isActive: true
  }
];

export function isValidLocationForWing(wing, locationType) {
  const allowed = LOCATION_TYPES_BY_WING[wing];
  if (!allowed) return false;
  return allowed.includes(locationType);
}
