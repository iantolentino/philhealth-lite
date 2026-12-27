import Calculator from "../../Calculator.jsx";
import { Fold } from "../../ui.jsx";

export default function GuideEn() {
  return <>
    <h1 tabIndex={-1}>PhilHealth guide</h1>
    <p className="lead">Tap a question to see the answer.</p>

    <Fold id="g-sino" title="Am I already a member?"><div className="answer">
      <p>Yes. By law (RA 11223), every Filipino is a member and can use the benefits right away, even with missed contributions. You still need to register to have a PhilHealth number (PIN).</p>
      <h2>Pays contributions</h2>
      <ul className="plain">
        <li>Employees, including government workers and kasambahay (household workers)</li>
        <li>Self-employed people, freelancers, OFWs, and Filipinos living abroad</li>
        <li>Senior citizens with a job or income</li>
      </ul>
      <h2>Does not pay contributions</h2>
      <ul className="plain">
        <li>Indigents and 4Ps members</li>
        <li>Senior citizens without a job or income</li>
        <li>Lifetime members: 60 years old and up with 120 months of contributions</li>
        <li>Solo parents with a valid Solo Parent ID. If you are an employee, your employer pays its half and the government pays yours</li>
        <li>People a government social worker has certified as unable to pay</li>
      </ul>
    </div></Fold>

    <Fold id="g-rehistro" title="How do I register?"><div className="answer">
      <p>It is free. Fill out the <a href="https://www.philhealth.gov.ph/downloads/membership/pmrf_012020.pdf" target="_blank" rel="noopener noreferrer">Member Registration Form (PMRF)</a>, 2 copies.</p>
      <h2>Employees</h2><p>Give the form to your HR. They will submit it to PhilHealth.</p>
      <h2>Self-employed, freelancer or no job</h2><p>Bring the form to a PhilHealth office or PhilHealth Express, or register on the <a href="https://memberinquiry.philhealth.gov.ph/member/" target="_blank" rel="noopener noreferrer">Member Portal</a>.</p>
      <h2>Senior citizens</h2><p>One copy of the form is enough. Submit it to the OSCA at your city or town hall or to a PhilHealth office, with a 1x1 photo and your senior citizen ID or another government ID.</p>
      <h2>Solo parents</h2><p>Get or renew your Solo Parent ID at your city or town hall. Write "Solo Parent" and your ID number in Part IV of the form, and submit it with a copy of both sides of the ID to a PhilHealth office, or to your HR if you are an employee. Do this again each time you renew the ID, or you will be asked to pay contributions again. <a href="https://www.philhealth.gov.ph/advisories/2026/PA2026-0056.pdf" target="_blank" rel="noopener noreferrer">Advisory 2026-0056</a></p>
    </div></Fold>

    <Fold id="g-hulog" title="How much is my contribution?"><div className="answer">
      <p>5% of your monthly income. The lowest is ₱500 and the highest is ₱5,000 a month. Employees and employers split it in half.</p>
      <Calculator who="I am" income="Monthly income (₱)" hint="e.g. 25000" options={{ employed: "An employee", self: "Self-employed, a freelancer or an OFW", kasambahay: "A kasambahay (household worker)" }} />
      <p className="sub">For kasambahay who earn less than ₱5,000, the employer pays everything (RA 10361). This is only an estimate. Check the exact amount on your payslip or the Member Portal.</p>
      <h2>The benefits are the same</h2><p>Paying more does not give you bigger benefits. <a href="#/benepisyo/tapat">There is an extra 20%</a> for people who pay regularly, from January 1, 2027.</p>
    </div></Fold>

    <Fold keep="4" title="Where do self-employed people pay?"><div className="answer">
      <ol className="steps">
        <li>Get a Statement of Premium Account (SPA) at <a href="https://spagen.philhealth.gov.ph" target="_blank" rel="noopener noreferrer">spagen.philhealth.gov.ph</a>, on the Member Portal, or at a PhilHealth office. This is required since April 1, 2026.</li>
        <li>Pay on the Member Portal by card, GCash or Maya, or at an <a href="https://www.philhealth.gov.ph/partners/collecting/" target="_blank" rel="noopener noreferrer">accredited payment center or bank</a>.</li>
        <li>Keep the receipt and check on the Member Portal that the payment was posted.</li>
      </ol>
    </div></Fold>

    <Fold id="g-kulang" title="I missed some contributions. Can I still use it?"><div className="answer">
      <p>Yes. You no longer need a certain number of contributions before you can use PhilHealth. But you still owe the months you did not pay.</p>
      <p>If you are self-paying, the interest on your debt from November 2019 to December 2025 can be removed. The contributions themselves are not removed, but you can pay them in installments without interest. You need to:</p>
      <ul className="plain">
        <li>pay your contributions for 2026 and the months after</li>
        <li>choose a YAKAP clinic, also for your dependents</li>
        <li>update your PhilHealth record</li>
      </ul>
      <p>Apply at a PhilHealth office until December 31, 2027. <a href="https://www.philhealth.gov.ph/circulars/2026/PC2026-0010.pdf" target="_blank" rel="noopener noreferrer">Circular 2026-0010</a></p>
    </div></Fold>

    <Fold id="g-dependent" title="Who can I add as a dependent?"><div className="answer">
      <p>There is no extra payment. They must be listed in your Member Data Record (MDR).</p>
      <ul className="plain">
        <li>A husband or wife who is not a PhilHealth member</li>
        <li>Children under 21 years old, unmarried and without a job</li>
        <li>Children 21 and up with a disability who depend on you</li>
        <li>Foster children</li>
        <li>Parents 60 and up who are not members and have low income</li>
        <li>Parents with a permanent disability</li>
      </ul>
    </div></Fold>

    <Fold id="g-claim" title="How do I use it in a hospital?"><div className="answer">
      <ol className="steps">
        <li>Ask if the hospital is accredited by PhilHealth. <a href="#/ospital?t=hosp">Search here</a>.</li>
        <li>Give your PhilHealth number and a valid ID. If the patient is a dependent, give the member's number.</li>
        <li>Sign the forms the hospital gives you.</li>
        <li>Before you pay, check that PhilHealth was taken off the bill. <a href="#/">Search the illness</a> to see the amount.</li>
      </ol>
      <p>If it was not taken off the bill, file at a PhilHealth office within 60 days after leaving the hospital, or 180 days if you were hospitalized abroad.</p>
    </div></Fold>

    <Fold id="g-tawag" title="Where do I ask or complain?"><div className="answer">
      <ul className="plain">
        <li>Hotline, 24 hours: <a href="tel:+63286622588">(02) 8662-2588</a></li>
        <li>Smart: <a href="tel:+639988572957">0998-857-2957</a>, <a href="tel:+639688654670">0968-865-4670</a></li>
        <li>Globe: <a href="tel:+639171275987">0917-127-5987</a>, <a href="tel:+639171109812">0917-110-9812</a></li>
        <li>Email: <a href="mailto:actioncenter@philhealth.gov.ph">actioncenter@philhealth.gov.ph</a></li>
        <li>About YAKAP: <a href="mailto:yakaptugon@philhealth.gov.ph">yakaptugon@philhealth.gov.ph</a></li>
        <li><a href="https://memberinquiry.philhealth.gov.ph/member/" target="_blank" rel="noopener noreferrer">Member Portal</a>: records, contributions and YAKAP clinic</li>
      </ul>
    </div></Fold>
    <ul className="tiles">
      <li><a className="tile" href="#/listahan"><span><strong>Full official list</strong><span className="sub">9,210 amounts, can be downloaded</span></span></a></li>
      <li><a className="tile" href="#/pinagmulan"><span><strong>Where the data comes from</strong><span className="sub">Documents, checks and privacy</span></span></a></li>
      <li><a className="tile" href="#/sss-pagibig"><span><strong>SSS and Pag-IBIG</strong><span className="sub">Benefits and registration</span></span></a></li>
    </ul>
  </>;
}
