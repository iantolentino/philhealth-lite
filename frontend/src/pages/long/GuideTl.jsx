import Calculator from "../../Calculator.jsx";
import { Fold } from "../../ui.jsx";

export default function GuideTl() {
  return <>
    <h1 tabIndex={-1}>Gabay sa PhilHealth</h1>
    <p className="lead">Pindutin ang tanong para makita ang sagot.</p>

    <Fold id="g-sino" title="Miyembro na ba ako?"><div className="answer">
      <p>Oo. Sa batas (RA 11223), bawat Pilipino ay miyembro at puwedeng gumamit ng benepisyo agad, kahit may kulang sa hulog. Kailangan mo pa ring magparehistro para may PhilHealth number (PIN) ka.</p>
      <h2>Nagbabayad ng hulog</h2>
      <ul className="plain">
        <li>Empleyado, kasama ang gobyerno at kasambahay</li>
        <li>Self-employed, freelancer, OFW, at mga Pilipinong nakatira sa ibang bansa</li>
        <li>Senior citizen na may trabaho o kita</li>
      </ul>
      <h2>Hindi nagbabayad ng hulog</h2>
      <ul className="plain">
        <li>Indigent at 4Ps</li>
        <li>Senior citizen na walang trabaho o kita</li>
        <li>Lifetime member: 60 taong gulang pataas at may 120 buwang hulog</li>
        <li>Solo parent na may valid na Solo Parent ID. Kung empleyado ka, babayaran ng employer ang kalahati nito at gobyerno ang magbabayad ng kalahati mo</li>
        <li>Mga taong pinatunayan ng social worker ng gobyerno na walang kakayahang magbayad</li>
      </ul>
    </div></Fold>

    <Fold id="g-rehistro" title="Paano magparehistro?"><div className="answer">
      <p>Libre ito. Punan ang <a href="https://www.philhealth.gov.ph/downloads/membership/pmrf_012020.pdf" target="_blank" rel="noopener noreferrer">Member Registration Form (PMRF)</a>, 2 kopya.</p>
      <h2>Empleyado</h2><p>Ibigay ang form sa HR. Sila ang magpapasa sa PhilHealth.</p>
      <h2>Self-employed, freelancer o walang trabaho</h2><p>Dalhin ang form sa PhilHealth office o PhilHealth Express, o magparehistro sa <a href="https://memberinquiry.philhealth.gov.ph/member/" target="_blank" rel="noopener noreferrer">Member Portal</a>.</p>
      <h2>Senior citizen</h2><p>Isang kopya ng form lang. Ipasa ito sa OSCA ng munisipyo o sa PhilHealth office, kasama ang 1x1 na litrato at senior citizen ID o ibang government ID.</p>
      <h2>Solo parent</h2><p>Kumuha o mag-renew ng Solo Parent ID sa munisipyo o city hall. Isulat ang "Solo Parent" at ang ID number sa Part IV ng form, at ipasa ito kasama ang kopya ng harap at likod ng ID sa PhilHealth office, o sa HR kung empleyado ka. Ulitin ito tuwing magre-renew ng ID, dahil kung hindi, pagbabayarin ka ulit ng hulog. <a href="https://www.philhealth.gov.ph/advisories/2026/PA2026-0056.pdf" target="_blank" rel="noopener noreferrer">Advisory 2026-0056</a></p>
    </div></Fold>

    <Fold id="g-hulog" title="Magkano ang hulog ko?"><div className="answer">
      <p>5% ng buwanang kita. Pinakamababa ang ₱500 at pinakamataas ang ₱5,000 bawat buwan. Hati ang empleyado at employer.</p>
      <Calculator who="Ako ay" income="Buwanang kita (₱)" hint="Halimbawa: 25000" options={{ employed: "Empleyado", self: "Self-employed, freelancer o OFW", kasambahay: "Kasambahay" }} />
      <p className="sub">Para sa kasambahay na mas mababa sa ₱5,000 ang sahod, ang amo ang nagbabayad ng lahat (RA 10361). Tantiya lang ito. Tingnan ang eksaktong halaga sa payslip o Member Portal.</p>
      <h2>Pareho lang ang benepisyo</h2><p>Hindi lumalaki ang benepisyo kapag mas mataas ang hulog. <a href="#/benepisyo/tapat">May dagdag na 20%</a> para sa regular na naghuhulog, simula Enero 1, 2027.</p>
    </div></Fold>

    <Fold keep="4" title="Saan magbabayad ang self-employed?"><div className="answer">
      <ol className="steps">
        <li>Kunin ang Statement of Premium Account (SPA) sa <a href="https://spagen.philhealth.gov.ph" target="_blank" rel="noopener noreferrer">spagen.philhealth.gov.ph</a>, sa Member Portal, o sa PhilHealth office. Kailangan ito mula Abril 1, 2026.</li>
        <li>Magbayad sa Member Portal gamit ang card, GCash o Maya, o sa <a href="https://www.philhealth.gov.ph/partners/collecting/" target="_blank" rel="noopener noreferrer">accredited na bayad center o bangko</a>.</li>
        <li>Itago ang resibo at tingnan sa Member Portal kung pumasok ang bayad.</li>
      </ol>
    </div></Fold>

    <Fold id="g-kulang" title="May kulang akong hulog. Puwede ko pa bang gamitin?"><div className="answer">
      <p>Oo. Hindi na kailangan ng tiyak na dami ng hulog bago magamit ang PhilHealth. Pero utang pa rin ang mga buwang hindi nabayaran.</p>
      <p>Kung self-paying ka, puwedeng mabura ang interest sa utang mula Nobyembre 2019 hanggang Disyembre 2025. Hindi mabubura ang mismong hulog, pero puwede itong hulugan nang walang interest. Kailangan mong:</p>
      <ul className="plain">
        <li>magbayad ng hulog para sa 2026 at sa mga susunod na buwan</li>
        <li>pumili ng YAKAP clinic, pati para sa mga dependent</li>
        <li>i-update ang record mo sa PhilHealth</li>
      </ul>
      <p>Mag-apply sa PhilHealth office hanggang Disyembre 31, 2027. <a href="https://www.philhealth.gov.ph/circulars/2026/PC2026-0010.pdf" target="_blank" rel="noopener noreferrer">Circular 2026-0010</a></p>
    </div></Fold>

    <Fold id="g-dependent" title="Sino ang puwede kong isama bilang dependent?"><div className="answer">
      <p>Walang dagdag na bayad. Dapat nakalista sila sa Member Data Record (MDR) mo.</p>
      <ul className="plain">
        <li>Asawa na hindi miyembro ng PhilHealth</li>
        <li>Anak na wala pang 21 taong gulang, walang asawa at walang trabaho</li>
        <li>Anak na 21 pataas na may kapansanan at umaasa sa iyo</li>
        <li>Foster child</li>
        <li>Magulang na 60 pataas, hindi miyembro at mababa ang kita</li>
        <li>Magulang na may permanenteng kapansanan</li>
      </ul>
    </div></Fold>

    <Fold id="g-claim" title="Paano gamitin sa ospital?"><div className="answer">
      <ol className="steps">
        <li>Itanong kung accredited ng PhilHealth ang ospital. <a href="#/ospital?t=hosp">Hanapin dito</a>.</li>
        <li>Ibigay ang PhilHealth number at valid ID. Kung dependent ang pasyente, ibigay ang number ng miyembro.</li>
        <li>Pirmahan ang mga form na ibibigay ng ospital.</li>
        <li>Bago magbayad, tingnan sa bill kung nabawas ang PhilHealth. <a href="#/">Hanapin ang sakit</a> para malaman ang halaga.</li>
      </ol>
      <p>Kung hindi nabawas sa bill, mag-file sa PhilHealth office sa loob ng 60 araw mula paglabas ng ospital, o 180 araw kung sa ibang bansa na-ospital.</p>
    </div></Fold>

    <Fold id="g-tawag" title="Saan magtatanong o magrereklamo?"><div className="answer">
      <ul className="plain">
        <li>Hotline, 24 oras: <a href="tel:+63286622588">(02) 8662-2588</a></li>
        <li>Smart: <a href="tel:+639988572957">0998-857-2957</a>, <a href="tel:+639688654670">0968-865-4670</a></li>
        <li>Globe: <a href="tel:+639171275987">0917-127-5987</a>, <a href="tel:+639171109812">0917-110-9812</a></li>
        <li>Email: <a href="mailto:actioncenter@philhealth.gov.ph">actioncenter@philhealth.gov.ph</a></li>
        <li>Tungkol sa YAKAP: <a href="mailto:yakaptugon@philhealth.gov.ph">yakaptugon@philhealth.gov.ph</a></li>
        <li><a href="https://memberinquiry.philhealth.gov.ph/member/" target="_blank" rel="noopener noreferrer">Member Portal</a>: record, hulog at YAKAP clinic</li>
      </ul>
    </div></Fold>
    <ul className="tiles">
      <li><a className="tile" href="#/listahan"><span><strong>Buong opisyal na listahan</strong><span className="sub">9,210 halaga, puwedeng i-download</span></span></a></li>
      <li><a className="tile" href="#/pinagmulan"><span><strong>Saan galing ang datos</strong><span className="sub">Mga dokumento, pagsusuri at privacy</span></span></a></li>
      <li><a className="tile" href="#/sss-pagibig"><span><strong>SSS at Pag-IBIG</strong><span className="sub">Benepisyo at pagpaparehistro</span></span></a></li>
    </ul>
  </>;
}
