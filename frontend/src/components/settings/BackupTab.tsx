import { useEffect, useState } from "react";
import api from "@/api/client";
import { getErrorMessage } from "@/lib/errors";
import { Download, Play, Trash2, Loader2, RefreshCw } from "lucide-react";
import { useToast } from "@/contexts/ToastContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import {
  SettingsForm,
  NumberField,
  SelectField,
  ToggleField,
  useSettingsSave,
} from "./SettingsFormHelpers";
import { useSettings } from "@/hooks/data";

import { useTranslation, Trans } from "react-i18next";
import { tx } from "@/i18n/useT";
type JobKind = "db" | "vault" | "full";
type Schedule = "hourly" | "daily" | "weekly";
type RetentionMode = "count" | "days";

type BackupState = {
  directory: string;
  enabled: boolean;
  include_database: boolean;
  include_vault: boolean;
  schedule: Schedule;
  retention_mode: RetentionMode;
  retention_value: number;
  last_backup_at: string | null;
};

type BackupFile = {
  name: string;
  size: number;
  created_at: string;
  type: JobKind;
};

const SCHEDULE_OPTIONS = [
  {
    value: "hourly",
    get label() {
      return tx("backupTab.hourly");
    },
  },
  {
    value: "daily",
    get label() {
      return tx("backupTab.daily");
    },
  },
  {
    value: "weekly",
    get label() {
      return tx("backupTab.weekly");
    },
  },
];

const RETENTION_OPTIONS = [
  {
    value: "count",
    get label() {
      return tx("backupTab.keepTheLastNBackups");
    },
  },
  {
    value: "days",
    get label() {
      return tx("backupTab.keepBackupsNewerThanN");
    },
  },
];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return `${value.toFixed(value < 10 ? 2 : 1)} ${units[i]}`;
}

function formatWhen(iso: string | null): string {
  if (!iso) return "never";
  return iso.replace("T", " ");
}

export default function BackupTab() {
  const { t } = useTranslation();

  const { toast } = useToast();
  const confirm = useConfirm();
  const { saving, saved, save } = useSettingsSave();

  const [state, setState] = useState<BackupState | null>(null);
  const [form, setForm] = useState<BackupState | null>(null);
  const [files, setFiles] = useState<BackupFile[]>([]);
  const [running, setRunning] = useState(false);
  const [downloadingOneShot, setDownloadingOneShot] = useState(false);
  const { data: settingsData, refetch: refetchSettings } = useSettings();

  useEffect(() => {
    if (!settingsData) return;
    const b: BackupState = settingsData.backup;
    setState(b);
    setForm(structuredClone(b));
  }, [settingsData]);

  const loadSettings = async () => {
    await refetchSettings();
  };

  const loadFiles = async () => {
    try {
      const res = await api.get("/settings/backup/files");
      setFiles(res.data.files || []);
    } catch {
      setFiles([]);
    }
  };

  useEffect(() => {
    loadFiles();
  }, []);

  if (!state || !form)
    return <div className="text-muted-foreground">{t("common.loading")}</div>;

  const scopeOk = form.include_database || form.include_vault;

  const changedUpdates = (): Record<string, any> => {
    const out: Record<string, any> = {};
    const keys: (keyof BackupState)[] = [
      "enabled",
      "include_database",
      "include_vault",
      "schedule",
      "retention_mode",
      "retention_value",
    ];
    keys.forEach((k) => {
      if (form[k] !== state[k]) out[`backup_${k}`] = form[k];
    });
    return out;
  };

  const saveJob = async () => {
    if (!scopeOk) {
      toast({
        title: t("backupTab.selectAtLeastOneOf"),
        variant: "error",
      });
      return;
    }
    const updates = changedUpdates();
    if (Object.keys(updates).length === 0) return;
    await save(updates);
    await loadSettings();
  };

  const runNow = async () => {
    if (!scopeOk) {
      toast({
        title: t("backupTab.selectAtLeastOneOf"),
        variant: "error",
      });
      return;
    }
    setRunning(true);
    try {
      const res = await api.post("/settings/backup/run", {});
      toast({
        title: t("backupTab.backupCreated", { file: res.data.file }),
        variant: "success",
      });
      await loadFiles();
      await loadSettings();
    } catch (e: any) {
      toast({
        title: t("backupTab.backupFailed", {
          v0: getErrorMessage(e, "unknown"),
        }),
        variant: "error",
      });
    }
    setRunning(false);
  };

  const deleteFile = async (file: BackupFile) => {
    const ok = await confirm({
      title: t("backupTab.delete", { name: file.name }),
      description: t("backupTab.thisPermanentlyRemovesTheBackup"),
      variant: "destructive",
    });
    if (!ok) return;
    try {
      await api.delete(
        `/settings/backup/files/${encodeURIComponent(file.name)}`,
      );
      await loadFiles();
    } catch {
      toast({ title: t("backupTab.deleteFailed"), variant: "error" });
    }
  };

  const downloadFile = async (file: BackupFile) => {
    try {
      const response = await api.get(
        `/settings/backup/files/${encodeURIComponent(file.name)}`,
        { responseType: "blob" },
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", file.name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast({ title: t("backupTab.downloadFailed"), variant: "error" });
    }
  };

  const downloadOneShot = async () => {
    setDownloadingOneShot(true);
    try {
      const response = await api.get("/settings/backup", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      const filename =
        response.headers["content-disposition"]
          ?.split("filename=")[1]
          ?.replace(/"/g, "") ||
        `asclepius_backup_${new Date().toISOString().slice(0, 10)}.sqlite`;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast({ title: t("backupTab.backupFailed2"), variant: "error" });
    }
    setDownloadingOneShot(false);
  };

  const retentionLabel =
    form.retention_mode === "count"
      ? t("backupTab.numberOfBackupsToKeep")
      : t("backupTab.ageLimitInDays");

  return (
    <div className="space-y-6">
      <div className="rounded-lg border p-4">
        <h3 className="font-medium">{t("backupTab.scheduledBackups")}</h3>
        <p className="text-sm text-muted-foreground mt-1">
          <Trans
            i18nKey="backupTab.filesWrittenTo"
            values={{ dir: state.directory }}
            components={{ code: <code /> }}
          />
        </p>
      </div>

      <SettingsForm
        title={t("backupTab.backupJob")}
        saving={saving}
        saved={saved}
        onSave={saveJob}
      >
        <ToggleField
          label={t("backupTab.enabled")}
          value={form.enabled}
          onChange={(v) => setForm({ ...form, enabled: v })}
          description={t("backupTab.whenOnTheSchedulerRuns")}
        />

        <div className="space-y-2">
          <span className="text-sm font-medium">
            {t("backupTab.whatToBackUp")}
          </span>
          <div className="flex flex-col gap-2 rounded-md border bg-background p-3">
            <label className="flex items-center gap-2 text-sm coarse:min-h-11">
              <input
                type="checkbox"
                checked={form.include_database}
                onChange={(e) =>
                  setForm({ ...form, include_database: e.target.checked })
                }
                className="h-4 w-4 rounded coarse:h-5 coarse:w-5"
              />
              <span>{t("backupTab.databaseSqliteSnapshot")}</span>
            </label>
            <label className="flex items-center gap-2 text-sm coarse:min-h-11">
              <input
                type="checkbox"
                checked={form.include_vault}
                onChange={(e) =>
                  setForm({ ...form, include_vault: e.target.checked })
                }
                className="h-4 w-4 rounded coarse:h-5 coarse:w-5"
              />
              <span>{t("backupTab.vaultDocumentFiles")}</span>
            </label>
          </div>
          {!scopeOk && (
            <p className="text-xs text-destructive">
              {t("backupTab.selectAtLeastOne")}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {t("backupTab.selectingBothProducesASingle")}
          </p>
        </div>

        <SelectField
          label={t("backupTab.schedule")}
          value={form.schedule}
          onChange={(v) => setForm({ ...form, schedule: v as Schedule })}
          options={SCHEDULE_OPTIONS}
        />

        <div className="space-y-2 rounded-md border bg-muted/30 p-3">
          <span className="text-sm font-medium">
            {t("backupTab.retentionStrategy")}
          </span>
          <p className="text-xs text-muted-foreground">
            {t("backupTab.pickOneStrategyTheOther")}
          </p>
          <div className="flex flex-col gap-2 pt-1">
            {RETENTION_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex items-center gap-2 text-sm coarse:min-h-11"
              >
                <input
                  type="radio"
                  name="retention_mode"
                  value={opt.value}
                  checked={form.retention_mode === opt.value}
                  onChange={() =>
                    setForm({
                      ...form,
                      retention_mode: opt.value as RetentionMode,
                    })
                  }
                  className="h-4 w-4 coarse:h-5 coarse:w-5"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
          <div className="pt-2">
            <NumberField
              label={retentionLabel}
              value={form.retention_value}
              onChange={(v) =>
                setForm({
                  ...form,
                  retention_value: Math.max(1, Math.floor(v)),
                })
              }
              min={1}
              max={3650}
              step={1}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground pt-1">
          <span>
            {t("backupTab.lastRun")}{" "}
            <span className="font-mono">
              {formatWhen(state.last_backup_at)}
            </span>
          </span>
          <button
            type="button"
            onClick={runNow}
            disabled={running || !scopeOk}
            className="flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs hover:bg-accent disabled:opacity-50 coarse:min-h-11"
          >
            {running ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Play className="h-3 w-3" />
            )}
            {running ? t("backupTab.running") : t("backupTab.runNow")}
          </button>
        </div>
      </SettingsForm>

      <div className="rounded-lg border p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">
            {t("backupTab.backupFiles")}
            {files.length > 0 && (
              <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                {files.length}
              </span>
            )}
          </h3>
          <button
            onClick={loadFiles}
            className="flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs hover:bg-accent coarse:min-h-11"
          >
            <RefreshCw className="h-3 w-3" /> {t("common.refresh")}
          </button>
        </div>

        {files.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("backupTab.noBackupFilesYetEnable")}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 pr-2 font-medium">{t("common.name")}</th>
                  <th className="py-2 pr-2 font-medium">{t("common.type")}</th>
                  <th className="py-2 pr-2 font-medium">
                    {t("backupTab.size")}
                  </th>
                  <th className="py-2 pr-2 font-medium">
                    {t("common.created")}
                  </th>
                  <th className="py-2 pr-2 font-medium text-right">
                    {t("common.actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {files.map((f) => (
                  <tr
                    key={f.name}
                    className="border-b last:border-0 hover:bg-accent/20"
                  >
                    <td className="py-2 pr-2 font-mono text-xs break-all">
                      {f.name}
                    </td>
                    <td className="py-2 pr-2 uppercase text-xs">{f.type}</td>
                    <td className="py-2 pr-2 whitespace-nowrap">
                      {formatSize(f.size)}
                    </td>
                    <td className="py-2 pr-2 whitespace-nowrap font-mono text-xs">
                      {f.created_at.replace("T", " ")}
                    </td>
                    <td className="py-2 pr-2 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => downloadFile(f)}
                          className="flex items-center gap-1 rounded-md border px-2 py-1 text-xs hover:bg-accent coarse:min-h-11"
                          title={t("backupTab.download")}
                        >
                          <Download className="h-3 w-3" />{" "}
                          {t("backupTab.download")}
                        </button>
                        <button
                          onClick={() => deleteFile(f)}
                          aria-label={t("backupTab.deleteBackupFile")}
                          className="flex items-center justify-center rounded p-1 text-muted-foreground hover:text-destructive coarse:min-h-11 coarse:min-w-11"
                          title={t("common.delete")}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-lg border p-4 space-y-4">
        <h3 className="font-medium">
          {t("backupTab.oneShotDatabaseDownload")}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t("backupTab.downloadAConsistentSqliteSnapshot")}
        </p>
        <button
          onClick={downloadOneShot}
          disabled={downloadingOneShot}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary-hover disabled:opacity-50 coarse:min-h-11"
        >
          <Download className="h-4 w-4" />
          {downloadingOneShot
            ? t("backupTab.downloading")
            : t("backupTab.downloadDatabaseBackup")}
        </button>
      </div>
    </div>
  );
}
