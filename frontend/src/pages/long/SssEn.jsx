import { Fold } from "../../ui.jsx";

export default function SssEn() {
  return <>
    <h1 tabIndex={-1}>SSS and Pag-IBIG</h1>
    <p className="lead">Two more government programs for workers. Tap what you need.</p>
    <section><h2>SSS (Social Security System)</h2>
      <p>Cash help when you cannot work, and a pension when you are older.</p>
      <Fold keep="1" title="Sick and cannot work"><div className="answer"><ul className="plain">
        <li>Daily pay: 90% of your average daily salary on record with SSS, up to 120 days a year.</li>
        <li>You need: 4 or more days unable to work, and 3 or more months of contributions in the 12 months before the semester you got sick.</li>
        <li>Tell your employer within 5 days. If you have no employer, tell SSS.</li>
      </ul></div></Fold>
      <Fold keep="2" title="Gave birth or had a miscarriage"><div className="answer"><ul className="plain">
        <li>105 days of pay for childbirth, 120 days for solo parents, and 60 days for a miscarriage.</li>
        <li>You need: 3 or more months of contributions in the 12 months before the semester you give birth, and to have told your employer or SSS that you are pregnant.</li>
        <li>If you are an employee, your employer pays you first. SSS pays you directly if you are self-employed, voluntary, an OFW or out of work.</li>
      </ul></div></Fold>
      <Fold keep="3" title="Lost your job"><div className="answer"><ul className="plain">
        <li>50% of your average monthly salary on record with SSS, for up to 2 months.</li>
        <li>Only if you did not choose to leave, such as when the company closed or cut jobs.</li>
        <li>You need: to be 60 or younger, with 36 months of contributions, 12 of them in the last 18 months. Only once every 3 years.</li>
      </ul></div></Fold>
      <Fold keep="4" title="Became disabled"><div className="answer"><ul className="plain">
        <li>A monthly pension with 36 or more months of contributions. With fewer, a one-time payment.</li>
        <li>For permanent disability, total or partial.</li>
      </ul></div></Fold>
      <Fold keep="5" title="Retiring"><div className="answer"><ul className="plain">
        <li>A lifetime pension with 120 or more months of contributions. With fewer, you get back your contributions plus what they earned, or you can keep paying.</li>
        <li>Age 60 if you no longer work, or 65 even if you still work.</li>
      </ul></div></Fold>
      <Fold keep="6" title="A member died"><div className="answer"><ul className="plain">
        <li>A monthly pension for the husband or wife and dependent children if the member had 36 or more months of contributions. With fewer, a one-time payment.</li>
        <li>Funeral help for the person who paid: ₱20,000 to ₱60,000 with 36 or more months of contributions, or ₱12,000 with 1 to 35.</li>
      </ul></div></Fold>
      <Fold keep="7" title="How to get an SS number"><div className="answer"><ol className="steps">
        <li>Apply at <a href="https://www.sss.gov.ph/become-an-sss-member/" target="_blank" rel="noopener noreferrer">sss.gov.ph</a>. It is free and online.</li>
        <li>Open the link sent to your email within 5 days and finish the form.</li>
        <li>Submit your PSA birth certificate to make the number permanent. You cannot get benefits or loans while it is temporary.</li>
        <li>Give the number to your employer. If you are self-employed, you pay the contributions yourself.</li>
      </ol></div></Fold>
      <p className="actions"><a className="button" href="https://member.sss.gov.ph/" target="_blank" rel="noopener noreferrer">Open My.SSS</a></p>
    </section>
    <section><h2>Pag-IBIG Fund</h2>
      <p>Savings that earn, home loans and cash loans.</p>
      <Fold keep="8" title="Home loan"><div className="answer"><ul className="plain">
        <li>Up to ₱10 million since 2026, paid over up to 30 years. The approved amount depends on your income and the value of the house.</li>
        <li>For buying, building or repairing a house.</li>
      </ul></div></Fold>
      <Fold keep="9" title="Cash loan"><div className="answer"><ul className="plain">
        <li>Multi-Purpose Loan: up to 90% of your Pag-IBIG savings, for any need.</li>
        <li>You need: 12 or more months of savings.</li>
        <li>There is also a Calamity Loan when your area is under a state of calamity. Ask Pag-IBIG for the amount and the deadline.</li>
      </ul></div></Fold>
      <Fold keep="10" title="Savings"><div className="answer"><ul className="plain">
        <li>Regular savings: your monthly contribution. It earned 6.62% in 2025.</li>
        <li>MP2: extra savings, ₱500 and up, for 5 years. It earned 7.12% in 2025.</li>
        <li>Earnings change every year.</li>
      </ul></div></Fold>
      <Fold keep="11" title="How much is the contribution"><div className="answer"><ul className="plain">
        <li>Employees: 2% of your salary, up to ₱200 a month. Your employer adds up to ₱200 too.</li>
        <li>Employees who earn ₱1,500 or less pay only 1%.</li>
        <li>Self-employed or voluntary: ask Pag-IBIG for the right amount for you.</li>
      </ul></div></Fold>
      <Fold keep="12" title="How to register"><div className="answer"><ol className="steps">
        <li>Open Virtual Pag-IBIG and choose registration, or go to a branch with a valid ID.</li>
        <li>Keep your MID number. It is your permanent Pag-IBIG number.</li>
      </ol></div></Fold>
      <p className="actions"><a className="button" href="https://www.pagibigfundservices.com/virtualpagibig/" target="_blank" rel="noopener noreferrer">Open Virtual Pag-IBIG</a></p>
    </section>
    <p className="note">Checked on December 27, 2026. SSS details come from the SSS website and the law. Most of the Pag-IBIG website could not be opened, so some details come from government news. Confirm before you apply.</p>
    <p className="sub">Sources: <a href="https://www.sss.gov.ph/benefits/" target="_blank" rel="noopener noreferrer">SSS</a>, <a href="https://lawphil.net/statutes/repacts/ra2019/ra_11199_2019.html" target="_blank" rel="noopener noreferrer">RA 11199</a>, <a href="https://www.pagibigfund.gov.ph/documents/SLF065_MultiPurposeLoanApplicationForm.pdf" target="_blank" rel="noopener noreferrer">Pag-IBIG MPL form</a>, <a href="https://www.pagibigfund.gov.ph/documents/Circular%20No.%20460%20-%20Guidelines%20on%20the%20Pag-IBIG%20Fund's%20Implementation%20of%20Increase%20in%20the%20MFS%20Effective%20February%202024.pdf" target="_blank" rel="noopener noreferrer">Pag-IBIG Circular 460</a>, <a href="https://pia.gov.ph/news/pag-ibig-now-offers-p10m-housing-loan-cap/" target="_blank" rel="noopener noreferrer">PIA</a>, <a href="https://www.pna.gov.ph/articles/1270003" target="_blank" rel="noopener noreferrer">PNA</a></p>
  </>;
}
