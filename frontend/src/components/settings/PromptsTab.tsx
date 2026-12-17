import { useEffect, useState } from "react";
import api from "@/api/client";
import { Save, RotateCcw, Languages } from "lucide-react";
import { useToast } from "@/contexts/ToastContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import { useSettings } from "@/hooks/data";

import { useTranslation, Trans } from "react-i18next";
// Canonical output languages. Extend freely — the backend accepts any string
// and embeds it verbatim into the LLM language directive.
const CANONICAL_LANGUAGES = [
  "English",
  "Italian",
  "German",
  "French",
  "Spanish",
  "Portuguese",
  "Dutch",
  "Polish",
  "Romanian",
  "Czech",
];

export default function PromptsTab() {
  const { t } = useTranslation();

  const { toast } = useToast();
  const confirm = useConfirm();
  const [prompts, setPrompts] = useState<any[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [saving, setSaving] = useState(false);
  const [canonicalLanguage, setCanonicalLanguage] = useState<string>("English");
  const [savingLanguage, setSavingLanguage] = useState(false);

  const { data: settingsData } = useSettings();

  const load = () => {
    api.get("/settings/prompts").then((res) => setPrompts(res.data || []));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (settingsData)
      setCanonicalLanguage(settingsData?.llm?.canonical_language || "English");
  }, [settingsData]);

  const saveLanguage = async (value: string) => {
    setSavingLanguage(true);
    try {
      await api.patch("/settings", { canonical_language: value });
      setCanonicalLanguage(value);
      toast({
        title: t("promptsTab.canonicalLanguageUpdated"),
        description: t("promptsTab.allLlmOutputWillNow", { value }),
      });
    } catch {
      toast({
        title: t("promptsTab.failedToUpdateCanonicalLanguage"),
        variant: "error",
      });
    }
    setSavingLanguage(false);
  };

  const handleSave = async (key: string) => {
    setSaving(true);
    try {
      await api.put(`/settings/prompts/${key}`, { text: editText });
      setEditing(null);
      load();
    } catch {
      toast({ title: t("promptsTab.failedToSavePrompt"), variant: "error" });
    }
    setSaving(false);
  };

  const handleReset = async (key: string) => {
    const ok = await confirm({
      title: t("promptsTab.resetThisPromptToThe"),
      description: t("promptsTab.yourCustomizationWillBeLost"),
      confirmText: t("dicomViewer.reset"),
      variant: "destructive",
    });
    if (!ok) return;
    try {
      await api.delete(`/settings/prompts/${key}`);
      setEditing(null);
      load();
    } catch {
      toast({ title: t("promptsTab.failedToReset"), variant: "error" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border p-3 space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Languages className="h-4 w-4 text-primary" />
          {t("promptsTab.canonicalOutputLanguage")}
        </div>
        <p className="text-xs text-muted-foreground">
          {t("promptsTab.everyFreeFormFieldProduced")}
        </p>
        <div className="flex items-center gap-2">
          <select
            value={canonicalLanguage}
            onChange={(e) => saveLanguage(e.target.value)}
            disabled={savingLanguage}
            className="rounded-md border bg-background px-3 py-1.5 text-sm disabled:opacity-50 coarse:min-h-11"
          >
            {CANONICAL_LANGUAGES.includes(canonicalLanguage) ? null : (
              <option value={canonicalLanguage}>{canonicalLanguage}</option>
            )}
            {CANONICAL_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
          {savingLanguage && (
            <span className="text-xs text-muted-foreground">
              {t("promptsTab.saving")}
            </span>
          )}
        </div>
      </div>

      <div className="text-sm text-muted-foreground">
        <Trans
          i18nKey="promptsTab.intro"
          components={{ code: <code className="font-mono text-xs" /> }}
        />
      </div>
      {prompts.map((p) => (
        <div key={p.key} className="rounded-lg border">
          <div
            className="flex items-center justify-between p-3 cursor-pointer hover:bg-accent/30"
            onClick={() => {
              if (editing === p.key) {
                setEditing(null);
              } else {
                setEditing(p.key);
                setEditText(p.text);
              }
            }}
          >
            <div>
              <span className="text-sm font-medium">
                {p.key.replace(/_/g, " ")}
              </span>
              {p.is_custom && (
                <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                  {t("promptsTab.customized")}
                </span>
              )}
              <p className="text-xs text-muted-foreground">{p.description}</p>
            </div>
            <span className="text-xs text-muted-foreground">
              {t("promptsTab.chars", { v0: p.text?.length || 0 })}
            </span>
          </div>
          {editing === p.key && (
            <div className="border-t p-3 space-y-2">
              {p.variables && p.variables.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-medium">
                    {t("promptsTab.availableVariables")}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {p.variables.map((v: any) => (
                      <button
                        key={v.name}
                        type="button"
                        title={t(
                          v.optional
                            ? "promptsTab.clickToCopyOptional"
                            : "promptsTab.clickToCopy",
                          { description: v.description },
                        )}
                        onClick={() => {
                          const token = `{${v.name}}`;
                          navigator.clipboard?.writeText(token);
                          toast({ title: t("promptsTab.copied", { token }) });
                        }}
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] hover:bg-accent coarse:min-h-11 coarse:px-2"
                      >
                        {`{${v.name}}`}
                        {v.optional ? "?" : ""}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    <Trans
                      i18nKey="promptsTab.chipHelp"
                      components={{ code: <code className="font-mono" /> }}
                    />
                  </p>
                </div>
              )}
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-xs font-mono min-h-[200px]"
                disabled={saving}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleSave(p.key)}
                  disabled={saving}
                  className="flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground disabled:opacity-50 coarse:min-h-11"
                >
                  <Save className="h-3 w-3" />{" "}
                  {saving ? t("labResultsEditor.saving") : t("common.save")}
                </button>
                {p.is_custom && (
                  <button
                    onClick={() => handleReset(p.key)}
                    className="flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs hover:bg-accent coarse:min-h-11"
                  >
                    <RotateCcw className="h-3 w-3" />{" "}
                    {t("promptsTab.resetToDefault")}
                  </button>
                )}
                <button
                  onClick={() => setEditing(null)}
                  className="flex items-center rounded-md border px-3 py-1.5 text-xs hover:bg-accent coarse:min-h-11"
                >
                  {t("common.cancel")}
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
