import { ClipboardCheck } from "lucide-react";
import { LegalPage } from "./LegalPage";

export default function TermsAndConditions() {
  return <LegalPage translationKey="legal.terms" icon={ClipboardCheck} />;
}
