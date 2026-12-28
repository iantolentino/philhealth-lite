# PhilHealth Lite

Search an illness, operation or medicine and see whether PhilHealth pays for it, how much, which medicines you can get, and where to go. Everything is in Tagalog and English, with a switch at the top. It works on phones, tablets and computers. Pages slide left and right, and on a phone you can swipe between them.

**Live site:** https://philhealth-lite.vercel.app

![Three phone screens: the search page, the dengue page showing that PhilHealth covers it, and the list of GAMOT pharmacies in Cebu](docs/screenshots.png)

> This is not an official PhilHealth website. Amounts, rules and accredited places can change, so confirm with PhilHealth or the hospital before you rely on them.

## Why it exists

PhilHealth publishes its benefits across many circulars, PDF lists and search pages. This project puts them in one place so that any Filipino can answer four questions:

1. Is my illness covered, and how much does PhilHealth pay?
2. Which medicines can I get?
3. Where can I go?
4. What can I use even if I am not sick?

## What it does

- Search 118 common illnesses in Filipino or English, even with a small typo
- 27 benefits, including those you can use when you are not sick, with filters for each page
- 135 medicines with their uses and prices
- 29 lists of hospitals, clinics and pharmacies. Type a town, city or province, on the first page too, and see what is there: how many hospitals, clinics and pharmacies, each one a button that opens the list. People can also choose a region or type the name of a hospital.
- The full official list of 9,210 amounts, with a CSV download for Excel
- Guide to membership, registration, contributions and claims, with a calculator
- SSS and Pag-IBIG page

## Run it

You need [Node](https://nodejs.org) 22.12 or newer.

```
cd frontend
npm install
npm run dev
```

Then open the address it shows. The app is built with React and Vite. There is no server and no database: everything runs in the browser.

## Publish it

Vercel reads `vercel.json` and publishes every push to `main`. For any other static host, run `npm run build` in `frontend` and upload the `frontend/dist` folder.

## Where the data comes from

All PhilHealth data comes from philhealth.gov.ph and was checked on December 27, 2026. It does not update by itself.

| Data | Source | In effect or as of |
|---|---|---|
| Illness and procedure amounts | Circular 2024-0037 and newer circulars | Mostly January 1, 2025 |
| Medicines and prices | Circular 2026-0022, Annex A.2 | January 1, 2027 |
| What each medicine is for | Circular 2026-0007 | 2026 |
| YAKAP clinics and GAMOT pharmacies | Accredited facilities page | November 30, 2026 |
| Contracted hospitals (Z Benefits, mental health, rehab) | Contracted facilities page | October 31, 2026 |
| Other facilities | Accredited facilities page | September 30, 2026 |

The Tagalog and English explanations, the choice of codes for each illness, and the brand names used for search were written for this project. The SSS details come from sss.gov.ph and RA 11199. The Pag-IBIG details come from its loan form, Circular 460 and government news (PIA and PNA), because most of its website could not be opened.

## Limits

- The 118 illnesses are common ones, not every illness. The full official list covers the rest by code and description.
- The hospital and pharmacy lists show who was accredited on the dates above. Call before you go.
- The amounts are what PhilHealth pays the hospital or clinic. The app does not know your total bill.
- For the Pag-IBIG Calamity Loan amount and the self-employed contribution, the app says to ask Pag-IBIG, because these could not be confirmed.

## Privacy

There are no accounts, cookies, ads or tracking code. Searches stay in the browser. The app saves only the chosen language, the last place searched and whether the notice was read, on the user's own device. The font is loaded from Google Fonts.

## Change the data

| To change | Edit | Then run |
|---|---|---|
| An illness, benefit or medicine | Files in `data/source`. English is in `english.mjs`. | `node backend/build_app_data.mjs` |
| Buttons, labels and messages | `frontend/src/text.js`, both languages on one line | `npm test` in `frontend` |
| Guide, sources, SSS and Pag-IBIG text | `frontend/src/pages/long`, one file per language | `npm test` in `frontend` |
| Hospital, clinic and pharmacy lists | Download the new PDFs into a folder | `python backend/build_providers.py <folder>`, then `node backend/build_places.mjs` |
| Official amounts | Save the case rate search results and circular annexes into a folder | `python backend/build_rates.py <folder>` |

The Python tools need `pip install pymupdf`. The start of each file says which files it expects and which dates to update. `build_app_data.mjs` stops if a code, amount, medicine or list no longer matches the official data, or if a translation is missing or has a different number.

## Tests

```
cd frontend
npm test
```

The tests open every page in both languages and check the links, the search, the calculator, the CSV, that no translation is missing, and that every amount shown equals the official list.

## Folders

```
frontend/           the app people see (React)
  src/pages/        one file per page
  src/pages/long/   guide, sources, SSS and Pag-IBIG, one file per language
  src/text.js       words on the screen in both languages
  src/logic.js      search, calculator and CSV rules
  src/spelling.js   finds the right word when it is typed wrong
  src/Notice.jsx    the notice people read on their first visit
  src/router.js     addresses, going back, and which way a page slides
  src/swipe.js      finger swipes
  tests/            tests
backend/            scripts that turn PhilHealth's files into data. They run on your computer, not online.
data/               everything gathered from PhilHealth
  app.json          illnesses, benefits and medicines (made by a script)
  rates.json        the full official list of amounts (made by a script)
  providers/        hospitals, clinics and pharmacies (made by a script)
  places.json       how many of each there are in every town (made by a script)
  source/           texts and lists edited by hand
docs/               picture used in this README
vercel.json         how Vercel builds the app
```

## Design rules used

| Rule | From |
|---|---|
| The main menu is always visible, not behind a menu button | [Nielsen Norman Group](https://www.nngroup.com/articles/hamburger-menus/) |
| Three to five menu items, at the bottom on phones | [Android design guide](https://developer.android.com/develop/ui/compose/components/navigation-bar) |
| Language switch in the top corner, at every size | [Nielsen Norman Group](https://www.nngroup.com/articles/language-switching-ecommerce/) |
| One main column and plain words | [Nielsen Norman Group](https://www.nngroup.com/articles/writing-for-lower-literacy-users/) |
| Avoid long dropdowns | [GOV.UK Design System](https://design-system.service.gov.uk/components/select/) |
| Everything a swipe does can also be done with a tap | [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html) |
| No slide animation when the phone is set to reduce motion | [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) |
| No sideways scrolling at 320px | [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) |

## Report a mistake

[Open an issue](https://github.com/iantolentino/philhealth-lite/issues) with the page, what is wrong, and a link to the official source if you have one. Please do not include your PhilHealth number or medical details, because issues are public.

## License

For educational and informational use only.
