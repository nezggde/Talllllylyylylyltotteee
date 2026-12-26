TALLY TOTE — FUTURE-CLEAR PURCHASE INTELLIGENCE RELEASE

GITHUB PAGES DEPLOYMENT

1. Create a new public or private GitHub repository.
2. Extract this ZIP and upload the CONTENTS of the extracted folder to the repository root. Do not upload only the ZIP itself and do not put the files inside an extra nested folder.
3. Keep index.html, discount.js, purchase-intelligence.js, purchase-model.json, sw.js, manifest.webmanifest, the icon files, .nojekyll and .well-known in their original locations.
4. In the repository's Settings > Pages, select deployment from the main branch and the root folder, then save.
5. Open the published HTTPS URL once while online. Reload once after the first service-worker installation so the updated offline shell and model are cached.

ENTRY AND STATIC ASSETS

- index.html — app entry point and existing Tally Tote interface.
- discount.js — discount and total calculations.
- purchase-intelligence.js — local text normalisation, number-role prediction, product-name cleanup, unit interpretation, and purchase parsing.
- purchase-model.json — trained static model weights, vocabulary, product lexicon, and known spelling aliases.
- sw.js — offline application-shell and model cache.
- manifest.webmanifest and icon files — updated futuristic Tally Tote PWA identity and install metadata.
- tests and browser-smoke.html — development checks. The shipped model is already trained; no separate training folder, Python installation, API key, or build step is needed to deploy it.

WHAT THE PURCHASE PARSER UNDERSTANDS

- Natural English, shorthand, imperfect grammar, number words and common misspellings.
- Product-first and quantity-first entries, such as "milk 3 packets 28" and "3 kg apples at 50/kg".
- Price-first and spoken spending phrases such as "₹35 for 2 kg rice" and "spent 120 on 3 apples".
- Common fractional quantities such as "1/2 kg", "3/4 litre", and "1 and a half kg".
- Item counts, metric measurements, unit prices, totals, and common pack forms including "2 packs of 500 g" and "2x500g".
- Multiple products in one entry, including separate quantities, missing punctuation and shared per-item prices.
- Combined bill totals across multiple products are kept separate; the app will not guess which item owns a combined total.
- Known numeric product names such as 5 Star and 7 Up.
- A curated grocery / household product vocabulary and conservative typo correction. Unknown product or brand names are kept rather than aggressively rewritten.
- Ambiguous or incomplete entries remain visible for review instead of inventing missing prices.

MODEL SCOPE AND HONEST LIMITATIONS

The shipped classifier predicts the role of numeric tokens: quantity, per-unit rate, total price, or other/product/pack number. The surrounding parser uses explicit commerce rules, a unit dictionary, product vocabulary, spelling aliases, product-name cleanup and arithmetic. The product-name component is dictionary/alias based; it is not a neural named-entity model and the complete app is not a general-purpose conversational LLM.

The training corpus contains 200,000 unique synthetic English sentences and a separate 12,000-sentence template holdout. There are 416,673 labelled numeric slots in training and 25,637 in the holdout. The recorded held-out numeric-role accuracy is 88.969%. This is a synthetic benchmark, not a measured real-user accuracy guarantee. In particular, RATE and OTHER roles remain more difficult than QTY and TOTAL. Clear price cues are resolved by deterministic rules, but the preview should still be checked before saving.

NO INFERENCE API OR API KEY

The parser performs inference in the browser. The only purchase-intelligence asset request is purchase-model.json served from the same GitHub Pages origin; there is no Gemini, OpenAI, third-party inference endpoint, API key, login, or paid backend. Typed purchase text is not sent to a model provider. The speech-to-text controls use the browser's Web Speech API and may have browser/service-specific network or privacy behaviour; that is separate from the local purchase parser.

UNITS AND ESTIMATED MILK CONVERSION

A kilogram measures mass; a litre measures volume. The app therefore never treats those units as exactly interchangeable. For recognised liquid milk only, it may show a labelled estimate using an assumed density of 1.03 kg/L, while retaining the original entered mass in conversion metadata and the item display. Real milk density varies with composition and temperature, so this is only an approximate convenience conversion. Milk powder, condensed milk and similar products are not converted. Other products retain their original units unless a reliable conversion is explicitly supported.

PRESERVED APP FEATURES

The release retains the existing Home and History views, purchase editing and deletion, saved local purchase records, charts, voice input and read-aloud controls, discount selection and calculation, PWA install flow, four-second launch screen, and offline shell. The discount selector remains below the purchase entry area. Items without a detected price remain unpriced and are not silently included in totals or discount calculations.

RUN TESTS

Install Node.js 20+ and run from the extracted project root:

    node --test test-startup.cjs test-discounts.cjs tests/smoke-parser.cjs tests/test-purchase-intelligence.cjs

The browser-smoke.html page provides an additional manual check after deployment. The automated Node tests do not replace testing in the target mobile browser.

PWABUILDER / ANDROID NOTE

.well-known/assetlinks.json is a placeholder containing an empty array. A real Digital Asset Links statement requires the Android package name and signing-certificate SHA-256 fingerprint from the generated Android build. Replace the placeholder only with the exact statement generated for that app. This file is not required for ordinary GitHub Pages browser use.
