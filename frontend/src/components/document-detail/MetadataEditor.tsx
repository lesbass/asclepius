import { formatStatus } from "@/lib/utils";
import { useState } from "react";
import api from "@/api/client";
import { getErrorMessage } from "@/lib/errors";
import { useToast } from "@/contexts/ToastContext";
import {
  Section,
  InfoRow,
  EditableField,
  EditableSearchableSelect,
  EditableCombobox,
  TechnicalDetails,
} from "@/components/document-detail/DocumentDetailHelpers";

import { useTranslation } from "react-i18next";
export interface MetadataEditorProps {
  doc: any;
  onSave: (updated?: any) => void;
}

const DOC_TYPE_OPTIONS = [
  "invoice",
  "prescription",
  "specialist_report",
  "surgical_report",
  "discharge",
  "lab_test",
  "vaccination",
  "medical_certificate",
  "imaging_report",
  "other",
] as const;

/**
 * Document Info card on the Document Detail page: status / error block,
 * type + dates + provider + specialty editable rows, plus the OCR/LLM
 * technical details disclosure.
 *
 * Renders the SAME fields for every document, including imaging studies
 * (DICOM bundles) — the user wanted full metadata parity. Fields that
 * never make sense for a given doc_type are gated below: Issued Date,
 * Specialty, Language, and the OCR/LLM technical block are hidden for
 * ``imaging_dicom`` because that pipeline does not produce them.
 */
export default function MetadataEditor({ doc, onSave }: MetadataEditorProps) {
  const { t } = useTranslation();

  const { toast } = useToast();
  const [markingReviewed, setMarkingReviewed] = useState(false);
  // Both ``imaging_dicom`` and ``imaging_report`` are imaging documents —
  // the metadata editor hides the same fields for both.
  const isImaging =
    doc.doc_type === "imaging_dicom" || doc.doc_type === "imaging_report";

  const markReviewed = async () => {
    setMarkingReviewed(true);
    try {
      await api.post(`/documents/${doc.id}/mark-reviewed`);
      // The parent's ``onSave`` is a merge — pass the fields the
      // backend just changed so the local state updates immediately
      // and the red banner disappears without a page refresh.
      onSave({ status: "done", error_message: null });
      toast({
        title: t("metadataEditor.markedAsReviewed"),
        description: t("metadataEditor.statusSetToDoneReview"),
        variant: "success",
      });
    } catch (e: any) {
      toast({
        title: t("metadataEditor.failedToMarkAsReviewed"),
        description: getErrorMessage(e),
        variant: "error",
      });
    } finally {
      setMarkingReviewed(false);
    }
  };

  return (
    <Section title={t("metadataEditor.documentInfo")} sectionId="document-info">
      <InfoRow label={t("common.status")} value={formatStatus(doc.status)} />
      {(doc.status === "failed" || doc.status === "needs_review") &&
        doc.error_message && (
          <div className="rounded-md bg-destructive-soft border border-destructive/25 p-3 space-y-2">
            <p className="text-xs font-semibold text-destructive">
              {doc.status === "failed"
                ? t("metadataEditor.processingError")
                : t("metadataEditor.reviewRequired")}
              {doc.retry_count > 0 && (
                <span className="font-normal ml-2 text-destructive/80">
                  {t("metadataEditor.retries", {
                    retry_count: doc.retry_count,
                  })}
                </span>
              )}
            </p>
            <pre className="text-xs text-destructive font-mono whitespace-pre-wrap break-all leading-relaxed">
              {doc.error_message}
            </pre>
            <div className="flex justify-end pt-1">
              <button
                onClick={markReviewed}
                disabled={markingReviewed}
                className="rounded-md border border-destructive/40 bg-card px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
                title={
                  doc.status === "failed"
                    ? t("metadataEditor.dismissTheErrorBannerFix")
                    : t("metadataEditor.confirmYouVeReviewedThe")
                }
              >
                {markingReviewed
                  ? t("metadataEditor.marking")
                  : doc.status === "failed"
                    ? t("metadataEditor.dismissMarkDone")
                    : t("metadataEditor.markAsReviewed")}
              </button>
            </div>
          </div>
        )}
      <EditableSearchableSelect
        label={t("common.type")}
        value={doc.doc_type}
        field="doc_type"
        docId={doc.id}
        onSave={onSave}
        options={[...DOC_TYPE_OPTIONS]}
        formatLabel={(v) => t(`docType.${v}` as never)}
        placeholder={t("metadataEditor.searchType")}
      />
      <EditableField
        label={t("metadataEditor.eventDate")}
        value={doc.event_date}
        field="event_date"
        type="date"
        docId={doc.id}
        onSave={onSave}
      />
      {!isImaging && (
        <EditableField
          label={t("metadataEditor.issuedDate")}
          value={doc.issued_date}
          field="issued_date"
          type="date"
          docId={doc.id}
          onSave={onSave}
        />
      )}
      <EditableCombobox
        label={t("metadataEditor.doctor")}
        value={doc.doctor_name}
        field="doctor_name"
        docId={doc.id}
        onSave={onSave}
        normType="doctors"
        currentEntityId={doc.doctor_id}
      />
      <EditableCombobox
        label={t("metadataEditor.facility")}
        value={doc.facility_name}
        field="facility_name"
        docId={doc.id}
        onSave={onSave}
        normType="facilities"
        currentEntityId={doc.facility_id}
      />
      {!isImaging && (
        <EditableCombobox
          label={t("metadataEditor.specialty")}
          value={doc.specialty_display || doc.specialty_original}
          field="specialty_original"
          docId={doc.id}
          onSave={onSave}
          normType="specialties"
          currentEntityId={doc.norm_specialty_id}
        />
      )}
      {!isImaging &&
        (doc.ocr_engine ||
          doc.ocr_confidence != null ||
          doc.llm_provider ||
          doc.language_source) && (
          <TechnicalDetails
            ocrEngine={doc.ocr_engine}
            ocrConfidence={doc.ocr_confidence}
            llmProvider={doc.llm_provider}
            language={doc.language_source}
          />
        )}
    </Section>
  );
}
