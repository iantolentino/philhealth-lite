# PhilHealth Lite

A free and simple website that shows Filipinos what PhilHealth covers, how much it pays, and where to go.

Type your illness and see how much PhilHealth pays. Type your town and see the hospitals, clinics and pharmacies there. You can read it in Tagalog or English, on a phone, tablet or computer. You do not need an account.

**Open the website:** https://philhealth-lite.vercel.app

![Three phone screens: the search page, the dengue page showing that PhilHealth covers it and pays 19,500 to 47,000 pesos, and a search for Mabalacat showing 4 hospitals and 10 YAKAP clinics there](docs/screenshots.png)

> **This is not the official PhilHealth website.** The official one is [philhealth.gov.ph](https://www.philhealth.gov.ph/). Amounts, rules and accredited places can change, so please ask PhilHealth or your hospital to be sure.

## Why it exists

Many Filipinos pay PhilHealth every month, but finding out what they get back can be hard, especially for people who are not used to computers. The answers are spread across many circulars, PDF lists and search pages.

This project puts them in one place, in plain words, so that anyone can answer four questions:

1. Is my illness covered, and how much does PhilHealth pay?
2. Which medicines can I get?
3. Where can I go?
4. What can I use even if I am not sick?

## What it does

- Search 118 common illnesses in Filipino or English
- Search a town, city or province and see how many hospitals, clinics and pharmacies are there. Each one is a button that opens the names, addresses and phone numbers.
- Search the name of a hospital, clinic or pharmacy, even with a small typo or only its initials, like "PGH".
- Words typed wrong still work: "diabetis" finds diabetes and "Mabalcat" finds Mabalacat
- 27 benefits, including those you can use when you are not sick, with filters for each page
- 135 medicines with their uses and prices
- 29 lists of hospitals, clinics and pharmacies, covering 1,598 towns and cities. People can also choose a region or type the name of a hospital.
- The full official list of 9,210 amounts, with a CSV download for Excel
- Guide to membership, registration, contributions and claims, with a calculator
- SSS and Pag-IBIG page
- A notice on the first visit that says the app is not official and where the data comes from

## Not official, and not for profit

- One person made this to help the community. It is not connected to or approved by PhilHealth, SSS or Pag-IBIG.
- It does not use the PhilHealth logo, and it never asks for a PhilHealth number, a password or money.
- It is free, with no ads and nothing for sale.
- It gives general information only. It is not medical, legal or financial advice.
- If something here is different from what PhilHealth says, follow PhilHealth.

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

PhilHealth's [website disclaimer](https://www.philhealth.gov.ph/sitemap.html) says its information may be used for educational or informative purposes without written permission.

## Limits

- The 118 illnesses are common ones, not every illness. The full official list covers the rest by code and description.
- The hospital and pharmacy lists show who was accredited on the dates above. Call before you go.
- The amounts are what PhilHealth pays the hospital or clinic. The app does not know your total bill.
- For the Pag-IBIG Calamity Loan amount and the self-employed contribution, the app says to ask Pag-IBIG, because these could not be confirmed.

## Privacy

There are no accounts, cookies, ads or tracking code. Searches stay in the browser. The app saves only the chosen language, the last place searched and whether the notice was read, on the user's own device. The font is loaded from Google Fonts.

## Report a mistake

[Open an issue](https://github.com/iantolentino/philhealth-lite/issues) with the page, what is wrong, and a link to the official source if you have one. Please do not include your PhilHealth number or medical details, because issues are public.

## For developers

### Built with

| Part | Tools |
|---|---|
| App | React 19, Vite 8, JavaScript and plain CSS, with no UI library |
| Data | Python and PyMuPDF to read PhilHealth's PDF lists, Node scripts, and JSON files |
| Tests | The test runner that comes with Node |
| Hosting | Vercel, which publishes every push to `main` |

### Run it

You need [Node](https://nodejs.org) 22.12 or newer.

```
cd frontend
npm install
npm run dev
```

Then open the address it shows. The app is built with React and Vite. There is no server and no database: everything runs in the browser.

### Publish it

Vercel reads `vercel.json` and publishes every push to `main`. For any other static host, run `npm run build` in `frontend` and upload the `frontend/dist` folder.

### Change the data

| To change | Edit | Then run |
|---|---|---|
| An illness, benefit or medicine | Files in `data/source`. English is in `english.mjs`. | `node backend/build_app_data.mjs` |
| Buttons, labels and messages | `frontend/src/text.js`, both languages on one line | `npm test` in `frontend` |
| Guide, sources, SSS and Pag-IBIG text | `frontend/src/pages/long`, one file per language | `npm test` in `frontend` |
| Hospital, clinic and pharmacy lists | Download the new PDFs into a folder | `python backend/build_providers.py <folder>`, then `node backend/build_places.mjs` |
| Official amounts | Save the case rate search results and circular annexes into a folder | `python backend/build_rates.py <folder>` |

The Python tools need `pip install pymupdf`. The start of each file says which files it expects and which dates to update. `build_app_data.mjs` stops if a code, amount, medicine or list no longer matches the official data, or if a translation is missing or has a different number.

### Tests

```
cd frontend
npm test
```

The tests open every page in both languages and check the links, the search, the calculator, the CSV, that no translation is missing, that every amount shown equals the official list, and that the counts for every town equal the lists they open.

### Folders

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
  names.json        the name and town of every hospital, clinic and pharmacy, for the search (made by a script)
  source/           texts and lists edited by hand
docs/               picture used in this README
LICENSE             what others may do with the code
vercel.json         how Vercel builds the app
```

### Design rules used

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

## License

The code and the explanations written for this project are free for anyone to use, copy and change under the [MIT License](LICENSE). They come with no warranty.

The license does not cover the information that comes from PhilHealth, SSS, Pag-IBIG and other sources, or their names. If you want to use that information to make money, ask the agency first.
