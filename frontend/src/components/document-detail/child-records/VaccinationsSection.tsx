import { Syringe } from "lucide-react";
import { Section } from "@/components/document-detail/DocumentDetailHelpers";
import Badge from "@/components/ui/Badge";
import { useBreakpoint } from "@/hooks/useMediaQuery";

import { useTranslation } from "react-i18next";
export function VaccinationsSection({ vaccinations }: { vaccinations: any[] }) {
  const { t } = useTranslation();

  const { isMobile } = useBreakpoint();
  if (!vaccinations?.length) return null;
  return (
    <Section
      title={t("vaccinationsSection.vaccinations")}
      icon={Syringe}
      sectionId="vaccinations"
      defaultOpen={!isMobile}
      headerExtra={<Badge size="sm">{vaccinations.length}</Badge>}
    >
      {vaccinations.map((vax) => (
        <div key={vax.id} className="text-sm">
          <span className="font-medium">{vax.vaccine_name}</span>
          {vax.date_administered && (
            <span className="text-muted-foreground">
              {" "}
              \u2014 {vax.date_administered}
            </span>
          )}
          {vax.dose_number && (
            <span className="text-muted-foreground">
              {t("vaccinationsSection.dose", { dose_number: vax.dose_number })}
            </span>
          )}
        </div>
      ))}
    </Section>
  );
}
