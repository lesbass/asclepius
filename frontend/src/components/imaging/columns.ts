/** Column registry for the Imaging list view. Mirrors
 * components/documents/columns.ts so SettingsPage can drive both with
 * the same code path (useColumnPrefs + the shared ColumnPrefsSection). */

export type ImagingColumnKey =
  | "modality"
  | "body_part"
  | "study_date"
  | "facility"
  | "doctor"
  | "report_status"
  | "date_added";

import { tx } from "@/i18n/useT";
export interface ImagingColumnDef {
  key: ImagingColumnKey;
  label: string;
  defaultVisible: boolean;
  width: string;
}

export const IMAGING_COLUMNS: ImagingColumnDef[] = [
  {
    key: "modality",
    get label() {
      return tx("common.type");
    },
    defaultVisible: true,
    width: "12%",
  },
  {
    key: "body_part",
    get label() {
      return tx("columns.bodyPart");
    },
    defaultVisible: true,
    width: "16%",
  },
  {
    key: "study_date",
    get label() {
      return tx("rowsTable.date");
    },
    defaultVisible: true,
    width: "10%",
  },
  {
    key: "facility",
    get label() {
      return tx("metadataEditor.facility");
    },
    defaultVisible: true,
    width: "20%",
  },
  {
    key: "doctor",
    get label() {
      return tx("metadataEditor.doctor");
    },
    defaultVisible: false,
    width: "16%",
  },
  {
    key: "report_status",
    get label() {
      return tx("imagingStudiesSection.report");
    },
    defaultVisible: true,
    width: "12%",
  },
  {
    key: "date_added",
    get label() {
      return tx("columns.added");
    },
    defaultVisible: false,
    width: "10%",
  },
];

export const IMAGING_DEFAULTS = {
  visible: IMAGING_COLUMNS.filter((c) => c.defaultVisible).map(
    (c) => c.key as string,
  ),
  order: IMAGING_COLUMNS.map((c) => c.key as string),
};
