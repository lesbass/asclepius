import { Activity, Loader2, ScrollText } from "lucide-react";
import type { AuditEvent } from "./types";
import { formatLocal } from "./format";

import { useTranslation } from "react-i18next";
export default function AuditPanel({
  loading,
  events,
}: {
  loading: boolean;
  events: AuditEvent[];
}) {
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
        <Loader2 className="h-3 w-3 animate-spin" />{" "}
        {t("auditPanel.loadingAuditLog")}
      </div>
    );
  }
  if (events.length === 0) {
    return (
      <div className="text-xs text-muted-foreground italic">
        {t("auditPanel.noEventsRecordedYet")}
      </div>
    );
  }
  return (
    <div>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground mb-2">
        <ScrollText className="h-3 w-3" /> {t("auditPanel.auditLog")}
        {events.length})
      </div>
      <div className="rounded-md border bg-card overflow-hidden">
        {/* md+ keeps the 5-column table; below md each event stacks into
            a two-line row that wraps instead of overflowing the card. */}
        <table className="hidden w-full text-xs md:table">
          <thead className="bg-muted/30">
            <tr>
              <th className="text-left px-2 py-1">{t("auditPanel.when")}</th>
              <th className="text-left px-2 py-1">{t("auditPanel.action")}</th>
              <th className="text-left px-2 py-1">{t("auditPanel.doc")}</th>
              <th className="text-left px-2 py-1">IP</th>
              <th className="text-left px-2 py-1">
                {t("auditPanel.userAgent")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {events.map((e) => (
              <tr key={e.id}>
                <td className="px-2 py-1 whitespace-nowrap text-muted-foreground">
                  {formatLocal(e.created_at)}
                </td>
                <td className="px-2 py-1">
                  <ActionLabel action={e.action} />
                </td>
                <td className="px-2 py-1 text-muted-foreground">
                  {e.document_id ?? ""}
                </td>
                <td className="px-2 py-1 font-mono text-muted-foreground">
                  {e.client_ip || ""}
                </td>
                <td className="px-2 py-1 text-muted-foreground truncate max-w-[260px]">
                  {e.user_agent || ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="divide-y text-xs md:hidden">
          {events.map((e) => (
            <li key={e.id} className="space-y-0.5 px-2 py-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <ActionLabel action={e.action} />
                {e.document_id != null && (
                  <span className="text-muted-foreground">
                    {t("auditPanel.doc2", { document_id: e.document_id })}
                  </span>
                )}
                <span className="ml-auto whitespace-nowrap text-muted-foreground">
                  {formatLocal(e.created_at)}
                </span>
              </div>
              {(e.client_ip || e.user_agent) && (
                <div className="truncate text-muted-foreground">
                  {e.client_ip && (
                    <span className="font-mono">{e.client_ip}</span>
                  )}
                  {e.client_ip && e.user_agent ? " · " : ""}
                  {e.user_agent || ""}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ActionLabel({ action }: { action: string }) {
  const { t } = useTranslation();

  const map: Record<string, string> = {
    otp_request: t("auditPanel.otpRequested"),
    otp_email_sent: t("auditPanel.otpEmailed"),
    otp_email_failed: t("auditPanel.emailDeliveryFailed"),
    otp_email_rate_limited: t("auditPanel.emailRateLimited"),
    otp_verify_ok: t("auditPanel.otpVerified"),
    otp_verify_fail: t("auditPanel.otpFailed"),
    "share.locked": t("auditPanel.shareLocked3Strike"),
    view_doc: t("auditPanel.viewedDocument"),
    view_file: t("auditPanel.viewedFile"),
    translate: t("auditPanel.translated"),
    logout: t("auditPanel.loggedOut"),
    session_expired: t("auditPanel.sessionExpired"),
  };
  const tone =
    action === "otp_verify_fail" ||
    action === "otp_email_failed" ||
    action === "share.locked"
      ? "text-destructive"
      : action === "otp_email_sent"
        ? "text-info"
        : action === "otp_email_rate_limited"
          ? "text-warning"
          : action === "view_file" || action === "view_doc"
            ? "text-success"
            : action === "translate"
              ? "text-info"
              : "text-foreground";
  return (
    <span className={`inline-flex items-center gap-1 ${tone}`}>
      <Activity className="h-3 w-3" /> {map[action] || action}
    </span>
  );
}
