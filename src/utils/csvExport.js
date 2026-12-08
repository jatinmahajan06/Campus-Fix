import { formatDateTime } from "./formatters.js";

export function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? "" : String(value);
  // Neutralize spreadsheet formula injection characters (=, +, -, @, tab, CR)
  const safe =
    /^[=+\-@\t\r]/.test(raw) || /^\s+[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportComplaintsToCsv(complaints = [], filenamePrefix = "nmiet-campusfix-complaints") {
  const headers = [
    "Ticket Code",
    "Title",
    "Category",
    "Priority",
    "Severity",
    "Status",
    "Wing",
    "Location Type",
    "Location Name",
    "Department",
    "Assigned To",
    "Student Name",
    "Student Email",
    "AI Source",
    "AI Confidence",
    "Created At",
    "Resolved At",
    "Resolution Note"
  ];

  const rows = complaints.map((c) => [
    c.ticketCode || c.complaintId || c.id,
    c.title,
    c.category,
    c.priority,
    c.severity,
    c.status,
    c.wing,
    c.locationType,
    c.locationName,
    c.department,
    c.assignedTo || "",
    c.userName || "",
    c.userEmail || "",
    c.aiAnalysis?.source || "fallback",
    c.aiAnalysis?.confidence ?? "",
    formatDateTime(c.createdAt),
    c.resolvedAt ? formatDateTime(c.resolvedAt) : "",
    c.resolutionNote || ""
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(","))
  ].join("\r\n");

  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: "text/csv;charset=utf-8;"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute("download", `${filenamePrefix}-${dateStamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
