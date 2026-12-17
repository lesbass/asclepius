import { useState } from "react";
import { Check, ChevronsUpDown, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LANGUAGES, setLanguage, type Language } from "@/i18n";
import { cn } from "@/lib/utils";
import PickerShell, { PickerOption } from "@/components/ui/PickerShell";

/** Per-browser interface language picker, styled like the patient selector. */
export default function LanguageSelect({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const current = i18n.resolvedLanguage as Language;

  return (
    <PickerShell
      open={open}
      onOpenChange={setOpen}
      title={t("language.label")}
      searchable={false}
      panelClassName="w-[248px]"
      trigger={
        <button
          type="button"
          aria-label={t("language.label")}
          title={t("language.label")}
          className={cn(
            "flex w-full items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <Languages className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate text-left">
            {LANGUAGES[current]?.name}
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
        </button>
      }
    >
      {Object.entries(LANGUAGES).map(([code, { name }]) => (
        <PickerOption
          key={code}
          selected={code === current}
          onClick={() => {
            setLanguage(code as Language);
            setOpen(false);
          }}
        >
          <span className="flex-1">{name}</span>
          {code === current && <Check className="h-3.5 w-3.5 text-primary" />}
        </PickerOption>
      ))}
    </PickerShell>
  );
}
