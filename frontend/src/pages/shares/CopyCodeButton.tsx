import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { useTranslation } from "react-i18next";
export default function CopyCodeButton({ code }: { code: string }) {
  const { t } = useTranslation();

  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // older browsers may block navigator.clipboard outside HTTPS
    }
  };
  return (
    <button
      onClick={onCopy}
      className="rounded p-0.5 hover:bg-accent flex-shrink-0"
      title={copied ? t("copyCodeButton.copied") : t("copyCodeButton.copyCode")}
    >
      {copied ? (
        <Check className="h-3 w-3 text-success" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </button>
  );
}
