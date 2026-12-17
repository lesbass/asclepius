import { useState } from "react";
import { Save } from "lucide-react";
import type { Credential } from "@/types";
import { getErrorMessage } from "@/lib/errors";
import Sheet from "@/components/ui/Sheet";
import Button from "@/components/ui/Button";
import { CREDENTIAL_TYPES } from "./types";

import { useTranslation } from "react-i18next";
export interface CredentialDialogProps {
  initial: Partial<Credential>;
  onSave: (c: Credential) => Promise<void> | void;
  onClose: () => void;
}

function parseBackoff(s: string): number[] {
  return s
    .split(",")
    .map((x) => parseInt(x.trim(), 10))
    .filter((n) => Number.isFinite(n) && n >= 0);
}

export default function CredentialDialog({
  initial,
  onSave,
  onClose,
}: CredentialDialogProps) {
  const { t } = useTranslation();

  const [name, setName] = useState(initial.name || "");
  const [type, setType] = useState(initial.type || "ollama");
  const [baseUrl, setBaseUrl] = useState(initial.base_url || "");
  const [apiKey, setApiKey] = useState("");
  const [maxConcurrent, setMaxConcurrent] = useState(
    typeof initial.max_concurrent === "number" ? initial.max_concurrent : 2,
  );
  const [maxRetries, setMaxRetries] = useState(
    typeof initial.max_retries === "number" ? initial.max_retries : 3,
  );
  const [retryBackoff, setRetryBackoff] = useState(
    (initial.retry_backoff_seconds && initial.retry_backoff_seconds.length
      ? initial.retry_backoff_seconds
      : [30, 60, 120]
    ).join(","),
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const typeInfo = CREDENTIAL_TYPES.find((tt) => tt.value === type);
  const hasSavedKey = !!initial.has_api_key;

  const handleSave = async () => {
    setErr(null);
    if (!name.trim()) {
      setErr(t("credentialDialog.nameIsRequired"));
      return;
    }
    if (typeInfo?.needs_url && !baseUrl.trim()) {
      setErr(t("credentialDialog.baseUrlIsRequiredFor"));
      return;
    }
    const backoff = parseBackoff(retryBackoff);
    if (backoff.length === 0) {
      setErr(t("credentialDialog.retryBackoffMustBeA"));
      return;
    }
    setSaving(true);
    try {
      await onSave({
        id: initial.id || "",
        name: name.trim(),
        type,
        base_url: baseUrl.trim(),
        api_key: apiKey,
        max_concurrent: Math.max(1, maxConcurrent),
        max_retries: Math.max(0, maxRetries),
        retry_backoff_seconds: backoff,
      });
      onClose();
    } catch (e: any) {
      setErr(getErrorMessage(e, t("labResultsEditor.failedToSave")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title={
        initial.id
          ? t("credentialCard.editProvider")
          : t("credentialDialog.newProvider")
      }
      contentClassName="sm:max-w-md"
    >
      <div className="space-y-3">
        <label className="space-y-1 block">
          <span className="text-sm font-medium">{t("common.name")}</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("credentialDialog.eGHomeOllama")}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1 block">
          <span className="text-sm font-medium">{t("common.type")}</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            {CREDENTIAL_TYPES.map((tt) => (
              <option key={tt.value} value={tt.value}>
                {tt.label}
              </option>
            ))}
          </select>
          {typeInfo && (
            <span className="block text-xs text-muted-foreground">
              {typeInfo.description}
            </span>
          )}
        </label>

        {typeInfo?.needs_url && (
          <label className="space-y-1 block">
            <span className="text-sm font-medium">
              {t("credentialDialog.baseUrl")}
            </span>
            <input
              type="text"
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
              data-bwignore="true"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={
                type === "ollama"
                  ? "http://ollama:11434"
                  : type === "vllm"
                    ? "http://vllm:8000/v1"
                    : type === "tesseract_remote"
                      ? "http://tesseract:8080"
                      : "https://..."
              }
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </label>
        )}

        {(typeInfo?.needs_key || type === "openai") && (
          <label className="space-y-1 block">
            <span className="text-sm font-medium">
              {t("credentialDialog.apiKey")}
            </span>
            <input
              type="password"
              autoComplete="new-password"
              data-1p-ignore
              data-lpignore="true"
              data-bwignore="true"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                hasSavedKey
                  ? t("credentialDialog.configuredLeaveBlankToKeep")
                  : t("credentialDialog.enterApiKey")
              }
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </label>
        )}

        <label className="space-y-1 block">
          <span className="text-sm font-medium">
            {t("credentialDialog.maxConcurrentRequests")}
          </span>
          <input
            type="number"
            min={1}
            max={64}
            step={1}
            value={maxConcurrent}
            onChange={(e) =>
              setMaxConcurrent(Math.max(1, parseInt(e.target.value, 10) || 1))
            }
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
          <span className="block text-xs text-muted-foreground">
            {t("credentialDialog.sharedAcrossEveryModelThat")}
          </span>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span className="text-sm font-medium">
              {t("credentialDialog.maxRetries")}
            </span>
            <input
              type="number"
              min={0}
              max={10}
              step={1}
              value={maxRetries}
              onChange={(e) =>
                setMaxRetries(Math.max(0, parseInt(e.target.value, 10) || 0))
              }
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-sm font-medium">
              {t("credentialDialog.retryBackoffS")}
            </span>
            <input
              type="text"
              value={retryBackoff}
              onChange={(e) => setRetryBackoff(e.target.value)}
              placeholder="30,60,120"
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </label>
        </div>
        <span className="block text-xs text-muted-foreground -mt-1">
          {t("credentialDialog.transientFailurePolicyForThis")}
        </span>

        {err && (
          <div className="rounded-md bg-destructive-soft text-destructive px-3 py-2 text-sm">
            {err}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-1.5"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? t("labResultsEditor.saving") : t("common.save")}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
