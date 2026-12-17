import { GitMerge, X } from "lucide-react";
import Button from "@/components/ui/Button";
import Combobox from "@/components/ui/Combobox";
import IconButton from "@/components/ui/IconButton";
import Input from "@/components/ui/Input";
import type { NormItem } from "./types";

import { useTranslation } from "react-i18next";
export interface BatchMergeBarProps {
  selectedCount: number;
  normItems: NormItem[];
  selectedIds: Set<number>;
  batchTargetId: number | null;
  onBatchTargetChange: (id: number | null) => void;
  batchNewDisplay: string;
  onBatchNewDisplayChange: (v: string) => void;
  batchNewCode: string;
  onBatchNewCodeChange: (v: string) => void;
  onMerge: () => void;
  onClear: () => void;
}

export default function BatchMergeBar({
  selectedCount,
  normItems,
  selectedIds,
  batchTargetId,
  onBatchTargetChange,
  batchNewDisplay,
  onBatchNewDisplayChange,
  batchNewCode,
  onBatchNewCodeChange,
  onMerge,
  onClear,
}: BatchMergeBarProps) {
  const { t } = useTranslation();

  if (selectedCount === 0) return null;

  const targetPicker = (
    <Combobox
      value={batchTargetId === null ? null : String(batchTargetId)}
      onChange={(v) => onBatchTargetChange(v === null ? null : Number(v))}
      placeholder={t("batchMergeBar.mergeInto")}
      title={t("batchMergeBar.mergeInto")}
      pinnedOptions={[
        { value: "-1", label: t("batchMergeBar.createNewEntry") },
      ]}
      options={normItems
        .filter((n) => !selectedIds.has(n.id))
        .map((n) => ({
          value: String(n.id),
          label: n.canonical_display,
          hint: n.canonical_code || undefined,
        }))}
    />
  );

  const mergeDisabled =
    !batchTargetId || (batchTargetId === -1 && !batchNewDisplay.trim());

  return (
    <>
      {/* Inline bar, md and up */}
      <div className="hidden flex-col gap-2 rounded-md border border-warning/25 bg-warning-soft px-3 py-2 text-sm md:flex">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium">
            {t("bulkActionsBar.selected", { selectedCount })}
          </span>
          <span className="text-muted-foreground">
            {t("batchMergeBar.mergeInto2")}
          </span>
          <div className="min-w-[240px] max-w-xs">{targetPicker}</div>
          <Button size="sm" onClick={onMerge} disabled={mergeDisabled}>
            <GitMerge className="h-3 w-3" /> {t("batchMergeBar.merge")}
          </Button>
          <Button size="sm" variant="secondary" onClick={onClear}>
            {t("common.clear")}
          </Button>
        </div>
        {batchTargetId === -1 && (
          <div className="flex flex-wrap items-center gap-2 pl-1">
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {t("common.name")}
              <Input
                value={batchNewDisplay}
                onChange={(e) => onBatchNewDisplayChange(e.target.value)}
                placeholder={t("batchMergeBar.eGHumanitasMedicalCare")}
                className="w-64"
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {t("normalizationRow.code")}{" "}
              <span className="text-[10px]">
                {t("batchMergeBar.optionalDefaultsToSlugOf")}
              </span>
              <Input
                value={batchNewCode}
                onChange={(e) => onBatchNewCodeChange(e.target.value)}
                placeholder="auto"
                className="w-40 font-mono"
              />
            </label>
          </div>
        )}
      </div>

      {/* Sticky bottom bar, below md */}
      <div className="fixed bottom-0 inset-x-0 z-bar border-t bg-card p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-sm font-medium">
            {t("bulkActionsBar.selected", { selectedCount })}
          </span>
          <div className="min-w-0 flex-1">{targetPicker}</div>
          <Button size="sm" onClick={onMerge} disabled={mergeDisabled}>
            <GitMerge className="h-3 w-3" /> {t("batchMergeBar.merge")}
          </Button>
          <IconButton
            size="sm"
            label={t("batchMergeBar.clearSelection")}
            onClick={onClear}
          >
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        {batchTargetId === -1 && (
          <div className="mt-2 grid gap-2">
            <Input
              value={batchNewDisplay}
              onChange={(e) => onBatchNewDisplayChange(e.target.value)}
              placeholder={t("batchMergeBar.displayNameForTheNew")}
              aria-label={t("batchMergeBar.displayNameForTheNew")}
            />
            <Input
              value={batchNewCode}
              onChange={(e) => onBatchNewCodeChange(e.target.value)}
              placeholder={t("batchMergeBar.codeOptionalDefaultsToSlug")}
              aria-label={t("batchMergeBar.codeOptional")}
              className="font-mono"
            />
          </div>
        )}
      </div>
    </>
  );
}
