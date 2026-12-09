import { formatDateTime, redactSecrets } from "../../shared/utils";

function escapeCsvCell(value) {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function buildRedactedAuditLogsCsv(logs = []) {
  const headers = ["ID", "Timestamp (ICT)", "Actor", "Action", "Resource", "Description", "IP Address"];
  const rows = logs.map((log) => [
    escapeCsvCell(log.id ?? ""),
    escapeCsvCell(formatDateTime(log.createdAt)),
    escapeCsvCell(log.actorEmail || (log.actorUserId ? `User #${log.actorUserId}` : "System")),
    escapeCsvCell(log.action || ""),
    escapeCsvCell(log.resourceType || ""),
    escapeCsvCell(redactSecrets(log.description || "")),
    escapeCsvCell(log.ipAddress || ""),
  ]);
  return "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows.map((r) => r.join(","))].join("\r\n");
}
