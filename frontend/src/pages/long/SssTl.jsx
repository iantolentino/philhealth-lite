import { Fold } from "../../ui.jsx";

export default function SssTl() {
  return <>
    <h1 tabIndex={-1}>SSS at Pag-IBIG</h1>
    <p className="lead">Dalawa pang programa ng gobyerno para sa mga manggagawa. Pindutin ang kailangan mo.</p>
    <section><h2>SSS (Social Security System)</h2>
      <p>Perang tulong kapag hindi ka makapagtrabaho, at pensyon sa pagtanda.</p>
      <Fold keep="1" title="May sakit at hindi makapagtrabaho"><div className="answer"><ul className="plain">
        <li>Bayad sa bawat araw: 90% ng average mong arawang sahod na nakatala sa SSS, hanggang 120 araw sa isang taon.</li>
        <li>Kailangan: hindi nakapagtrabaho nang 4 na araw o higit pa, at may hulog na 3 buwan o higit pa sa loob ng 12 buwan bago ang semester ng pagkakasakit.</li>
        <li>Sabihan ang employer sa loob ng 5 araw. Kung walang employer, sa SSS mismo.</li>
      </ul></div></Fold>
      <Fold keep="2" title="Nanganak o nakunan"><div className="answer"><ul className="plain">
        <li>105 araw na bayad sa panganganak, 120 araw kung solo parent, at 60 araw kung nakunan.</li>
        <li>Kailangan: may hulog na 3 buwan o higit pa sa loob ng 12 buwan bago ang semester ng panganganak, at naabisuhan ang employer o SSS na buntis ka.</li>
        <li>Employer ang unang magbabayad kung empleyado ka. SSS ang direktang magbabayad kung self-employed, voluntary, OFW o walang trabaho.</li>
      </ul></div></Fold>
      <Fold keep="3" title="Nawalan ng trabaho"><div className="answer"><ul className="plain">
        <li>50% ng average mong buwanang sahod na nakatala sa SSS, hanggang 2 buwan.</li>
        <li>Para lang sa nawalan ng trabaho nang hindi kagustuhan, gaya ng nagsarang kumpanya o nagbawas ng tao.</li>
        <li>Kailangan: hindi lampas 60 taong gulang, may 36 na buwang hulog, at 12 sa mga iyon ay nasa huling 18 buwan. Isang beses lang sa loob ng 3 taon.</li>
      </ul></div></Fold>
      <Fold keep="4" title="Nagkaroon ng kapansanan"><div className="answer"><ul className="plain">
        <li>Buwanang pensyon kung may 36 na buwang hulog o higit pa. Kung mas kaunti, isang bagsakan.</li>
        <li>Para sa permanenteng kapansanan, buo man o bahagi lang.</li>
      </ul></div></Fold>
      <Fold keep="5" title="Magreretiro"><div className="answer"><ul className="plain">
        <li>Pensyon habambuhay kung may 120 buwang hulog o higit pa. Kung kulang, ibabalik ang hulog mo kasama ang kita nito, o puwede mong ituloy ang paghulog.</li>
        <li>Edad 60 kung wala nang trabaho, o 65 kahit nagtatrabaho pa.</li>
      </ul></div></Fold>
      <Fold keep="6" title="Namatay ang miyembro"><div className="answer"><ul className="plain">
        <li>Buwanang pensyon para sa asawa at mga anak na umaasa sa miyembro kung may 36 na buwang hulog siya o higit pa. Kung mas kaunti, isang bagsakan.</li>
        <li>Tulong sa libing para sa gumastos: ₱20,000 hanggang ₱60,000 kung may 36 na buwang hulog o higit pa, o ₱12,000 kung 1 hanggang 35.</li>
      </ul></div></Fold>
      <Fold keep="7" title="Paano kumuha ng SS number"><div className="answer"><ol className="steps">
        <li>Mag-apply sa <a href="https://www.sss.gov.ph/become-an-sss-member/" target="_blank" rel="noopener noreferrer">sss.gov.ph</a>. Libre ito at online.</li>
        <li>Buksan ang link na ipadadala sa email sa loob ng 5 araw, at tapusin ang form.</li>
        <li>Magsumite ng PSA birth certificate para maging permanente ang number. Hindi ka makakakuha ng benepisyo o loan kapag temporary pa ito.</li>
        <li>Ibigay ang number sa employer mo. Kung self-employed, ikaw ang maghuhulog.</li>
      </ol></div></Fold>
      <p className="actions"><a className="button" href="https://member.sss.gov.ph/" target="_blank" rel="noopener noreferrer">Buksan ang My.SSS</a></p>
    </section>
    <section><h2>Pag-IBIG Fund</h2>
      <p>Ipon na kumikita, pautang sa bahay, at pautang na cash.</p>
      <Fold keep="8" title="Pautang sa bahay"><div className="answer"><ul className="plain">
        <li>Hanggang ₱10 milyon mula 2026, at babayaran nang hanggang 30 taon. Depende sa kita mo at sa halaga ng bahay ang aprubadong halaga.</li>
        <li>Para sa pagbili, pagpapatayo o pagpapaayos ng bahay.</li>
      </ul></div></Fold>
      <Fold keep="9" title="Pautang na cash"><div className="answer"><ul className="plain">
        <li>Multi-Purpose Loan: hanggang 90% ng naipon mo sa Pag-IBIG, para sa anumang pangangailangan.</li>
        <li>Kailangan: may hulog na 12 buwan o higit pa.</li>
        <li>May Calamity Loan din kapag nasa state of calamity ang lugar mo. Itanong sa Pag-IBIG ang halaga at huling araw ng pag-apply.</li>
      </ul></div></Fold>
      <Fold keep="10" title="Ipon"><div className="answer"><ul className="plain">
        <li>Regular na ipon: ang buwanang hulog mo. Kumita ito ng 6.62% noong 2025.</li>
        <li>MP2: dagdag na ipon, ₱500 pataas, sa loob ng 5 taon. Kumita ito ng 7.12% noong 2025.</li>
        <li>Nagbabago ang kita taon-taon.</li>
      </ul></div></Fold>
      <Fold keep="11" title="Magkano ang hulog"><div className="answer"><ul className="plain">
        <li>Empleyado: 2% ng sahod, hanggang ₱200 bawat buwan. Hanggang ₱200 din ang dagdag ng employer.</li>
        <li>1% lang ang sa empleyado kung ₱1,500 o mas mababa ang sahod.</li>
        <li>Self-employed o voluntary: itanong sa Pag-IBIG ang tamang halaga para sa iyo.</li>
      </ul></div></Fold>
      <Fold keep="12" title="Paano magparehistro"><div className="answer"><ol className="steps">
        <li>Buksan ang Virtual Pag-IBIG at piliin ang pagpaparehistro, o pumunta sa branch na may dalang valid ID.</li>
        <li>Itago ang MID number mo. Ito ang permanenteng numero mo sa Pag-IBIG.</li>
      </ol></div></Fold>
      <p className="actions"><a className="button" href="https://www.pagibigfundservices.com/virtualpagibig/" target="_blank" rel="noopener noreferrer">Buksan ang Virtual Pag-IBIG</a></p>
    </section>
    <p className="note">Sinuri noong Disyembre 27, 2026. Galing sa SSS website at batas ang SSS. Hindi mabuksan ang karamihan ng Pag-IBIG website, kaya galing ang ibang detalye sa balita ng gobyerno. Kumpirmahin muna bago mag-apply.</p>
    <p className="sub">Pinagmulan: <a href="https://www.sss.gov.ph/benefits/" target="_blank" rel="noopener noreferrer">SSS</a>, <a href="https://lawphil.net/statutes/repacts/ra2019/ra_11199_2019.html" target="_blank" rel="noopener noreferrer">RA 11199</a>, <a href="https://www.pagibigfund.gov.ph/documents/SLF065_MultiPurposeLoanApplicationForm.pdf" target="_blank" rel="noopener noreferrer">Pag-IBIG MPL form</a>, <a href="https://www.pagibigfund.gov.ph/documents/Circular%20No.%20460%20-%20Guidelines%20on%20the%20Pag-IBIG%20Fund's%20Implementation%20of%20Increase%20in%20the%20MFS%20Effective%20February%202024.pdf" target="_blank" rel="noopener noreferrer">Pag-IBIG Circular 460</a>, <a href="https://pia.gov.ph/news/pag-ibig-now-offers-p10m-housing-loan-cap/" target="_blank" rel="noopener noreferrer">PIA</a>, <a href="https://www.pna.gov.ph/articles/1270003" target="_blank" rel="noopener noreferrer">PNA</a></p>
  </>;
}
