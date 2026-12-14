import { Download } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { ICON_PROPS } from "@/components/ui/icon";

export function ExportLink(): React.ReactElement {
  return (
    <a href="/api/export?format=md" className={buttonClasses("plain", "small")} download>
      <Download {...ICON_PROPS} size={16} aria-hidden />
      Export data
    </a>
  );
}
