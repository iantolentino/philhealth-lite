import { Head } from "../ui.jsx";
import { useTitle, useWords } from "../words.js";

export default function NotFound() {
  const { t } = useWords();
  useTitle(t("lostTitle"));
  return <><Head title={t("lostTitle")} lead={t("lostText")} /><a className="button main" href="#/">{t("lostButton")}</a></>;
}
