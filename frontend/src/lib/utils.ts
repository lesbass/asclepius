import { tx } from "@/i18n/useT";
import { getFormatLocale } from "@/lib/locale";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { DocumentStatus } from "@/types";

// parseBackendTs is the canonical naive-UTC ISO parser; it now lives in
// lib/datetime alongside the other timestamp helpers. Re-exported here for the
// existing call sites that import it from "@/lib/utils".
export { parseBackendTs } from "@/lib/datetime";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Document helpers (used across 5+ pages) ──────────

/**
 * Return the canonical event date from a document object.
 */
export function getBestDate(doc: {
  event_date?: string | null;
  issued_date?: string | null;
}): string {
  return doc.event_date || doc.issued_date || "";
}

/**
 * Format a YYYY-MM-DD date string for display.
 * Returns "No date" for falsy input.
 */
export function formatDate(s: string | null | undefined): string {
  if (!s) return tx("utils.noDate");
  const d = new Date(s + "T00:00:00");
  return d.toLocaleDateString(getFormatLocale() ?? "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Display label for a backend enum value (doc type, event type, status):
 * translated when we know it, otherwise the raw value with spaces.
 */
function enumLabel(group: string, value: string): string {
  return tx(`${group}.${value}` as never, {
    defaultValue: value.replace(/_/g, " "),
  });
}

export function formatDocType(type: string | null | undefined): string {
  return type ? enumLabel("docType", type) : tx("utils.unknownType");
}

export function formatEventType(type: string | null | undefined): string {
  return type ? enumLabel("eventType", type) : "";
}

export function formatStatus(status: string | null | undefined): string {
  return status ? enumLabel("status", status) : "";
}

// ─── Status badge styling ──────────────────────────────

const STATUS_CLASSES: Record<string, string> = {
  done: "bg-success-soft text-success",
  failed: "bg-destructive-soft text-destructive",
  processing: "bg-info-soft text-info",
  pending: "bg-muted text-muted-foreground",
  needs_review: "bg-warning-soft text-warning",
  cancelled: "bg-muted text-muted-foreground",
};

/**
 * Return Tailwind classes for a document status badge.
 */
export function getStatusClasses(status: DocumentStatus | string): string {
  return STATUS_CLASSES[status] || STATUS_CLASSES.pending;
}
