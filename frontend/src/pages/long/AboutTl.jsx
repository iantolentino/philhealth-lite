export default function AboutTl() {
  return <>
    <h1 tabIndex={-1}>Saan galing ang datos</h1>
    <p className="lead">Lahat ng halaga at listahan dito ay kinuha sa philhealth.gov.ph. Hindi konektado ang app na ito sa PhilHealth o sa gobyerno.</p>
    <section><h2>Ano ang kinuha</h2>
      <ul className="plain">
        <li>9,210 halaga ng sakit, operasyon at package, mula sa <a href="https://www.philhealth.gov.ph/circulars/2024/PC2024-0037.pdf" target="_blank" rel="noopener noreferrer">Circular 2024-0037</a> at mga mas bagong circular. Mula Enero 1, 2025 ang karamihan.</li>
        <li>135 gamot at 396 na klase nito, mula sa <a href="https://www.philhealth.gov.ph/circulars/2026/PC2026-0022.pdf" target="_blank" rel="noopener noreferrer">Circular 2026-0022</a>. Magsisimula ang listahang ito sa Enero 1, 2027.</li>
        <li>29,982 na nakalista sa 29 <a href="https://www.philhealth.gov.ph/partners/providers/facilities/accredited/" target="_blank" rel="noopener noreferrer">listahan ng ospital, clinic at botika</a>. Puwedeng nasa higit sa isang listahan ang isang ospital. Nobyembre 30, 2026 ang listahan ng YAKAP at GAMOT, Oktubre 31 ang may kontrata, at Setyembre 30 ang iba.</li>
      </ul></section>
    <section><h2>Paano sinuri</h2>
      <ul className="plain">
        <li>8,898 halaga ang ikinumpara sa case rates search ng PhilHealth. Walang nagkaiba.</li>
        <li>Scanned ang listahan ng presyo ng gamot, kaya mano-mano itong isinulat at binasa ulit.</li>
        <li>Binilang ang bawat listahan ng ospital at clinic para masigurong walang nawala.</li>
      </ul></section>
    <section><h2>Ano ang hindi galing sa PhilHealth</h2>
      <ul className="plain">
        <li>Ang mga paliwanag sa Tagalog at English, ang pagpili kung aling code ang ipapakita sa bawat sakit, at ang maikling gamit ng bawat gamot</li>
        <li>Ang mga brand name na ginagamit lang sa paghahanap</li>
        <li>Ang mga gamot na nasa ilalim ng “Ginagamit din dito”. Doktor ang dapat magpasya.</li>
      </ul></section>
    <section><h2>Privacy</h2><p>Walang account at walang database ang app. Sa browser mo lang ginagawa ang paghahanap. Ang napiling wika, ang huling lugar na hinanap, at kung nabasa mo na ang paalala ay naka-save lang sa device mo. Google ang nagbibigay ng font, kaya nakikita nila ang IP address mo. Kapag pinindot mo ang “Mapa”, sa Google Maps ka pupunta.</p></section>
  </>;
}
