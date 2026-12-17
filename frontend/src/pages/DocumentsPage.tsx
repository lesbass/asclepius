import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Upload } from "lucide-react";
import api from "@/api/client";
import { usePolling } from "@/lib/polling";
import { getErrorMessage } from "@/lib/errors";
import { usePatient } from "@/contexts/PatientContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import FileUpload from "@/components/FileUpload";
import type { PipelineStatus } from "@/types";
import { buildBulkConfirm, shouldConfirmBulk } from "@/lib/confirmBulk";
import { useToast } from "@/contexts/ToastContext";
import {
  COLUMNS,
  DOCUMENTS_DEFAULTS,
  type ColumnKey,
  type SortKey,
} from "@/components/documents/columns";
import { useColumnPrefs } from "@/lib/columnPrefs";
import DocumentFilters from "@/components/documents/DocumentFilters";
import BulkActionsBar, {
  type ReprocessMode,
} from "@/components/documents/BulkActionsBar";
import MobileBulkBar from "@/components/documents/MobileBulkBar";
import DocumentTable from "@/components/documents/DocumentTable";
import Button from "@/components/ui/Button";
import Sheet from "@/components/ui/Sheet";
import { useBreakpoint } from "@/hooks/useMediaQuery";
import { useDocumentList } from "@/hooks/data/useDocumentList";
import { useLlmProviders, useOcrProviders } from "@/hooks/data";
import ShareDialog from "@/components/share/ShareDialog";

import { useTranslation } from "react-i18next";
import { tx } from "@/i18n/useT";
/** Fields offered by the phone sort sheet (same keys toggleSort handles). */
const SORT_FIELDS: { key: SortKey; label: string }[] = [
  {
    key: "file",
    get label() {
      return tx("documentsPage.file");
    },
  },
  {
    key: "type",
    get label() {
      return tx("common.type");
    },
  },
  {
    key: "date",
    get label() {
      return tx("rowsTable.date");
    },
  },
  {
    key: "facility",
    get label() {
      return tx("metadataEditor.facility");
    },
  },
  {
    key: "status",
    get label() {
      return tx("common.status");
    },
  },
  {
    key: "date_added",
    get label() {
      return tx("documentsPage.dateAdded");
    },
  },
];

export default function DocumentsPage() {
  const { t } = useTranslation();

  const { selectedPatient } = usePatient();
  const { toast } = useToast();
  const confirm = useConfirm();
  const limit = 20;

  const {
    items: documents,
    total,
    loading,
    filters,
    setFilters,
    clearFilters,
    sort,
    toggleSort,
    page,
    setPage,
    reload: reloadDocuments,
    setItems: setDocuments,
  } = useDocumentList({ patientId: selectedPatient?.id, limit });

  const [pipeline, setPipeline] = useState<PipelineStatus | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [sortSheetOpen, setSortSheetOpen] = useState(false);

  // Phone selection mode: cards grow checkboxes and taps toggle instead of
  // navigating. Desktop has always-on checkboxes, so the mode is exited
  // (selection kept) when the viewport crosses up to md.
  const [selectionMode, setSelectionMode] = useState(false);
  const { isMobile } = useBreakpoint();
  useEffect(() => {
    if (!isMobile && selectionMode) setSelectionMode(false);
  }, [isMobile, selectionMode]);

  // Column visibility — synced through the backend so the user's choice
  // follows them across devices. The hook migrates the legacy localStorage
  // entry (asclepius_documents_columns) up to the server on first run.
  const colPrefs = useColumnPrefs("documents", DOCUMENTS_DEFAULTS);
  const visibleCols = useMemo(
    () => new Set(colPrefs.visible as ColumnKey[]),
    [colPrefs.visible],
  );
  const setVisibleCols = (next: Set<ColumnKey>) =>
    colPrefs.setVisible(Array.from(next));

  // Selection + bulk state
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState<string | null>(null);
  const [bulkShareOpen, setBulkShareOpen] = useState(false);

  // A share covers exactly one patient, so the bulk-share button is only
  // valid when the entire selection sits inside the same patient_id. We
  // also derive the patient name for the dialog header so the user can
  // sanity-check before clicking Create.
  const sharePatient = useMemo(() => {
    const selected = documents.filter((d) => selectedIds.has(d.id));
    if (selected.length === 0)
      return {
        id: null as number | null,
        name: null as string | null,
        conflict: false,
      };
    const ids = new Set(selected.map((d) => d.patient_id));
    if (ids.size > 1) return { id: null, name: null, conflict: true };
    const first = selected[0];
    return {
      id: first.patient_id ?? null,
      name: first.patient_name ?? null,
      conflict: false,
    };
  }, [documents, selectedIds]);

  const shareTooltip = sharePatient.conflict
    ? t("documentsPage.selectionSpansMultiplePatientsA")
    : !sharePatient.id
      ? t("documentsPage.selectedDocumentsAreNotAssigned")
      : null;
  const { data: llmData } = useLlmProviders();
  const { data: ocrData } = useOcrProviders();
  const llmProviders = useMemo(
    () => (Array.isArray(llmData) ? llmData : []).filter((p: any) => p.enabled),
    [llmData],
  );
  const ocrProviders = useMemo(
    () => (Array.isArray(ocrData) ? ocrData : []).filter((p: any) => p.enabled),
    [ocrData],
  );

  const orderedVisibleColumns = useMemo(
    () => COLUMNS.filter((c) => visibleCols.has(c.key)),
    [visibleCols],
  );

  // Poll pipeline status for live page progress (paused while the tab is
  // hidden, backoff on errors, stops on 401/403/404).
  usePolling(
    () =>
      api
        .get<PipelineStatus>("/pipeline/status")
        .then((res) => setPipeline(res.data)),
    { intervalMs: 3000, immediate: true },
  );

  // Clear selection when filters / page / patient change - it'd be wrong to
  // act on rows the user can no longer see.
  useEffect(() => {
    setSelectedIds(new Set());
  }, [selectedPatient, filters, page]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllOnPage = () => {
    if (selectedIds.size === documents.length && documents.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(documents.map((d) => d.id)));
    }
  };

  const runBulk = async (
    label: string,
    perDoc: (id: number) => Promise<void>,
  ) => {
    if (selectedIds.size === 0 || bulkBusy) return;
    setBulkBusy(label);
    const ids = Array.from(selectedIds);
    let ok = 0;
    const failures: string[] = [];
    for (const id of ids) {
      try {
        await perDoc(id);
        ok += 1;
      } catch (err: any) {
        const d = getErrorMessage(err, "failed");
        failures.push(
          `#${id}: ${typeof d === "string" ? d : JSON.stringify(d)}`,
        );
      }
    }
    setBulkBusy(null);
    setSelectedIds(new Set());
    await reloadDocuments();
    if (failures.length === 0) {
      toast({
        title: t("documentsPage.bulkDone", {
          label,
          ok,
          total: ids.length,
        }),
      });
    } else {
      toast({
        title: t("documentsPage.bulkDoneFailed", {
          label,
          ok,
          total: ids.length,
          failed: failures.length,
        }),
        description:
          failures.slice(0, 3).join(" • ") +
          (failures.length > 3
            ? ` (${t("documentsPage.moreFailures", { count: failures.length - 3 })})`
            : ""),
        variant: "error",
      });
    }
  };

  const bulkDelete = async () => {
    const n = selectedIds.size;
    const ok = await confirm({
      title: t("documentsPage.deleteDocument", { count: n }),
      description: t("documentsPage.filesWillBeRemovedFrom"),
      variant: "destructive",
    });
    if (!ok) return;
    await runBulk(t("common.delete"), (id) =>
      api.delete(`/documents/${id}`).then(() => {}),
    );
  };

  const bulkReprocess = async (
    mode: ReprocessMode,
    llmProviderId: string,
    ocrProviderId: string,
  ) => {
    if (shouldConfirmBulk(selectedIds.size)) {
      const modeLabel =
        mode === "both" ? t("documentsPage.ocrAndLlm") : mode.toUpperCase();
      const ok = await confirm(
        buildBulkConfirm({
          count: selectedIds.size,
          verb: t("documentStageTimeline.reprocess"),
          noun: "document",
          description: t("documentsPage.thisWillReRunOn", { modeLabel }),
          confirmText: t("documentStageTimeline.reprocess"),
        }),
      );
      if (!ok) return;
    }

    // Warn on long documents - reprocessing every page through OCR + LLM
    // can take a while and burn paid-provider tokens.
    const longDocs = documents
      .filter((d) => selectedIds.has(d.id))
      .filter((d) => typeof d.page_count === "number" && d.page_count > 5);
    if (longDocs.length > 0) {
      const totalPages = longDocs.reduce((n, d) => n + (d.page_count || 0), 0);
      const ok = await confirm({
        title:
          longDocs.length === 1
            ? t("documentsPage.reprocessPageDocument", {
                page_count: longDocs[0].page_count ?? 0,
              })
            : t("documentsPage.reprocessLongDocuments", {
                count: longDocs.length,
              }),
        description:
          longDocs.length === 1
            ? t("documentsPage.hasPagesReprocessingRunsOcr", {
                original_filename: longDocs[0].original_filename,
                page_count: longDocs[0].page_count ?? 0,
              })
            : t("documentsPage.ofTheSelectedDocumentsHave", {
                count: longDocs.length,
                totalPages,
              }),
        confirmText: t("documentStageTimeline.reprocess"),
        cancelText: t("common.cancel"),
      });
      if (!ok) return;
    }

    const payload: Record<string, any> = { mode };
    if (llmProviderId) payload.llm_provider_id = llmProviderId;
    if (ocrProviderId) payload.ocr_provider_id = ocrProviderId;
    await runBulk(
      mode === "both"
        ? t("documentStageTimeline.reprocess")
        : t("documentsPage.reprocess", { v0: mode.toUpperCase() }),
      (id) => api.post(`/documents/${id}/reprocess`, payload).then(() => {}),
    );
  };

  const bulkRegenerateFilename = async () => {
    if (shouldConfirmBulk(selectedIds.size)) {
      const ok = await confirm(
        buildBulkConfirm({
          count: selectedIds.size,
          verb: t("documentsPage.regenerateFilenameOn"),
          noun: "document",
          description: t("documentsPage.eachFileIsReAnalyzed"),
          confirmText: t("documentsPage.regenerate"),
        }),
      );
      if (!ok) return;
    }
    await runBulk(t("mobileBulkBar.regenerateFilename"), async (id) => {
      const gen = await api.post(`/documents/${id}/generate-filename`);
      const suggested = gen.data?.suggested_filename;
      if (!suggested) throw new Error(t("documentsPage.noSuggestion"));
      await api.post(`/documents/${id}/rename`, { filename: suggested });
    });
  };

  const activeSortField = SORT_FIELDS.find((f) => f.key === sort.sortBy);
  const mobileBulkBarVisible = selectionMode && selectedIds.size > 0;

  return (
    <div className={`space-y-4 ${mobileBulkBarVisible ? "pb-20 md:pb-0" : ""}`}>
      {showUpload && (
        <FileUpload
          onUploadComplete={() => {
            setPage(0);
            reloadDocuments();
          }}
        />
      )}

      <DocumentFilters
        search={filters.search}
        typeFilter={filters.typeFilter}
        statusFilter={filters.statusFilter}
        specialtyFilter={filters.specialtyFilter}
        doctorFilter={filters.doctorFilter}
        facilityFilter={filters.facilityFilter}
        dateFrom={filters.dateFrom}
        dateTo={filters.dateTo}
        onChange={setFilters}
        onClearAll={clearFilters}
        visibleCols={visibleCols}
        onVisibleColsChange={setVisibleCols}
        onUploadClick={() => setShowUpload(!showUpload)}
      />

      {/* Phone list controls: sort sheet trigger + selection-mode toggle */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <Button
          variant="secondary"
          onClick={() => setSortSheetOpen(true)}
          className="gap-1.5"
        >
          <ArrowUpDown className="h-4 w-4" aria-hidden />
          {activeSortField
            ? `Sort: ${activeSortField.label}`
            : t("documentsPage.sort")}
          {activeSortField &&
            (sort.sortOrder === "asc" ? (
              <ArrowUp className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <ArrowDown className="h-3.5 w-3.5" aria-hidden />
            ))}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            if (selectionMode) {
              setSelectionMode(false);
              setSelectedIds(new Set());
            } else {
              setSelectionMode(true);
            }
          }}
        >
          {selectionMode
            ? t("documentsPage.cancel", { size: selectedIds.size })
            : t("responsiveTable.select")}
        </Button>
      </div>

      <Sheet
        open={sortSheetOpen}
        onOpenChange={setSortSheetOpen}
        title={t("documentsPage.sortBy")}
      >
        <div className="flex flex-col">
          {SORT_FIELDS.map((f) => {
            const active = sort.sortBy === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => toggleSort(f.key)}
                className="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm hover:bg-accent coarse:min-h-11"
              >
                <span className={active ? "font-medium text-primary" : ""}>
                  {f.label}
                </span>
                {active &&
                  (sort.sortOrder === "asc" ? (
                    <ArrowUp className="h-4 w-4 text-primary" aria-hidden />
                  ) : (
                    <ArrowDown className="h-4 w-4 text-primary" aria-hidden />
                  ))}
              </button>
            );
          })}
        </div>
      </Sheet>

      <BulkActionsBar
        selectedCount={selectedIds.size}
        bulkBusy={bulkBusy}
        llmProviders={llmProviders}
        ocrProviders={ocrProviders}
        onDelete={bulkDelete}
        onReprocess={bulkReprocess}
        onRegenerateFilename={bulkRegenerateFilename}
        onClear={() => setSelectedIds(new Set())}
        onShare={() => setBulkShareOpen(true)}
        shareTooltip={shareTooltip}
      />

      {mobileBulkBarVisible && (
        <MobileBulkBar
          selectedCount={selectedIds.size}
          bulkBusy={bulkBusy}
          llmProviders={llmProviders}
          ocrProviders={ocrProviders}
          onDelete={bulkDelete}
          onReprocess={bulkReprocess}
          onRegenerateFilename={bulkRegenerateFilename}
          onShare={() => setBulkShareOpen(true)}
          shareTooltip={shareTooltip}
        />
      )}

      <ShareDialog
        open={bulkShareOpen}
        onClose={() => setBulkShareOpen(false)}
        patientId={sharePatient.id}
        documentIds={Array.from(selectedIds)}
        patientName={sharePatient.name}
        selectionLabel={t("documentsPage.documentCount", {
          count: selectedIds.size,
        })}
      />

      <DocumentTable
        documents={documents}
        loading={loading}
        orderedVisibleColumns={orderedVisibleColumns}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onToggleSelectAll={toggleSelectAllOnPage}
        onRenamed={(updated) => {
          setDocuments((prev) =>
            prev.map((d) => (d.id === updated.id ? { ...d, ...updated } : d)),
          );
        }}
        sortBy={sort.sortBy}
        sortOrder={sort.sortOrder}
        onSortToggle={toggleSort}
        pipeline={pipeline}
        selectionMode={selectionMode}
        onUploadClick={() => setShowUpload(!showUpload)}
      />

      {total > limit && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {t("documentsPage.showingOf", {
              v0: page * limit + 1,
              v1: Math.min((page + 1) * limit, total),
              total,
            })}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="rounded-md border px-3 py-1 text-sm disabled:opacity-50"
            >
              {t("documentsPage.previous")}
            </button>
            <button
              onClick={() => setPage(page + 1)}
              disabled={(page + 1) * limit >= total}
              className="rounded-md border px-3 py-1 text-sm disabled:opacity-50"
            >
              {t("common.next")}
            </button>
          </div>
        </div>
      )}

      {/* Phone upload FAB — same flow as the toolbar Upload button. Hidden
          while selection mode is on so it never fights the bulk bar. */}
      {!selectionMode && (
        <button
          type="button"
          onClick={() => setShowUpload(!showUpload)}
          aria-label={t("documentsPage.uploadDocuments")}
          className="fixed bottom-5 right-4 z-fab flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-floating transition-colors duration-fast hover:bg-primary-hover active:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:hidden"
        >
          <Upload className="h-6 w-6" aria-hidden />
        </button>
      )}
    </div>
  );
}
