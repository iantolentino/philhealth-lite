// What people must know before they use the data. Shown on the first visit, and again from the bottom of every page.
import { useLayoutEffect, useRef } from "react";
import { remember } from "./device.js";
import { useWords } from "./words.js";

export default function Notice({ onClose, languages }) {
  const { t } = useWords(), box = useRef(null), title = useRef(null);
  useLayoutEffect(() => { if (!box.current.open) box.current.showModal(); title.current.focus(); }, []);
  // Closing with the Esc key does not count as reading, so it shows again on the next visit
  const read = () => { remember("notice", "1"); box.current.close(); };
  return <dialog ref={box} className="notice" aria-labelledby="notice-title" onClose={onClose}>
    {languages}
    <h2 id="notice-title" ref={title} tabIndex={-1}>{t("noticeTitle")}</h2>
    <ul className="plain">
      <li><strong>{t("footNot")}</strong> {t("noticeNot")}</li>
      <li>{t("noticeData")}</li>
      <li>{t("noticeConfirm")}</li>
      <li>{t("noticeDoctor")}</li>
    </ul>
    <button type="button" className="button main wide" onClick={read}>{t("noticeRead")}</button>
  </dialog>;
}
