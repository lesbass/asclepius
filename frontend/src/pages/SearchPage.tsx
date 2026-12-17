import { formatDocType } from "@/lib/utils";
import { useState } from "react";
import { Link } from "react-router-dom";
import api from "@/api/client";
import { usePatient } from "@/contexts/PatientContext";
import { Search, FileText } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

import { useTranslation } from "react-i18next";
export default function SearchPage() {
  const { t } = useTranslation();

  const { selectedPatient } = usePatient();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [searched, setSearched] = useState(false);

  const doSearch = async () => {
    if (!query.trim()) return;
    const params: Record<string, any> = { q: query, limit: 50 };
    if (selectedPatient) params.patient_id = selectedPatient.id;

    const res = await api.get("/documents", { params });
    setResults(res.data.items || []);
    setTotal(res.data.total || 0);
    setSearched(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doSearch()}
            placeholder={t("searchPage.searchAcrossAllDocumentsLab")}
            className="pl-9"
            autoFocus
          />
        </div>
        <Button size="md" className="h-10" onClick={doSearch}>
          {t("common.search")}
        </Button>
      </div>

      {searched && (
        <p className="text-sm text-muted-foreground">
          {t("searchPage.resultFound", { count: total })}
        </p>
      )}

      <div className="space-y-2">
        {results.map((doc) => (
          <Link
            key={doc.id}
            to={`/documents/${doc.id}`}
            className="block rounded-lg border p-4 transition-colors hover:bg-accent/50"
          >
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <span className="font-medium">{doc.original_filename}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatDocType(doc.doc_type)} |{" "}
              {doc.event_date || t("linksSection.noDate")} |{" "}
              {doc.patient_name || t("nav.unclassified")}
            </p>
            {doc.ocr_text && (
              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                {doc.ocr_text.substring(0, 200)}
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
