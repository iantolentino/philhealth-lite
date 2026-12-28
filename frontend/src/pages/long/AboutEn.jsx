export default function AboutEn() {
  return <>
    <h1 tabIndex={-1}>Where the data comes from</h1>
    <p className="lead">All amounts and lists here were taken from philhealth.gov.ph. This app is not connected to PhilHealth or the government.</p>
    <section><h2>What was taken</h2>
      <ul className="plain">
        <li>9,210 amounts for illnesses, operations and packages, from <a href="https://www.philhealth.gov.ph/circulars/2024/PC2024-0037.pdf" target="_blank" rel="noopener noreferrer">Circular 2024-0037</a> and newer circulars. Most are in effect since January 1, 2025.</li>
        <li>135 medicines in 396 forms, from <a href="https://www.philhealth.gov.ph/circulars/2026/PC2026-0022.pdf" target="_blank" rel="noopener noreferrer">Circular 2026-0022</a>. This list starts on January 1, 2027.</li>
        <li>29,982 entries in 29 <a href="https://www.philhealth.gov.ph/partners/providers/facilities/accredited/" target="_blank" rel="noopener noreferrer">lists of hospitals, clinics and pharmacies</a>. One hospital can be in more than one list. The YAKAP and GAMOT lists are dated November 30, 2026, the contracted lists October 31, and the others September 30.</li>
      </ul></section>
    <section><h2>How it was checked</h2>
      <ul className="plain">
        <li>8,898 amounts were compared with PhilHealth's case rates search. None were different.</li>
        <li>The medicine price list is a scan, so it was typed by hand and read again.</li>
        <li>Every hospital and clinic list was counted to make sure nothing was lost.</li>
      </ul></section>
    <section><h2>What does not come from PhilHealth</h2>
      <ul className="plain">
        <li>The explanations in Tagalog and English, the choice of codes shown for each illness, and the short use of each medicine</li>
        <li>Brand names, used only for searching</li>
        <li>Medicines marked “Also used for this”. A doctor should decide.</li>
      </ul></section>
    <section><h2>Privacy</h2><p>The app has no accounts and no database. Searching happens only in your browser. Your chosen language, the last place you searched, and that you have read the notice are saved only on your device. Google provides the font, so it can see your IP address. If you tap “Map”, you go to Google Maps.</p></section>
  </>;
}
