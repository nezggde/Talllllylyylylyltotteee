# Tally Tote Purchase Intelligence — Model Card

## Purpose

Interpret short English purchase descriptions into product name, quantity, unit, pack size and price fields. The model predicts numeric-token roles; a deterministic parser handles item structure, product-name cleanup, unit interpretation and arithmetic.

## Runtime architecture

- Static GitHub Pages application.
- `purchase-intelligence.js` performs local text normalisation and inference in the browser.
- `purchase-model.json` contains the classifier vocabulary and weights, product lexicon and spelling aliases.
- The model is fetched from the same site origin and cached by the service worker.
- No third-party inference endpoint, hosted LLM, API key, account or paid backend is used.
- The existing local-storage flow remains responsible for saved purchase records.

## Training data

- 200,000 synthetic English-only purchase sentences were used for model training.
- 12,000 separate held-out template sentences were used for evaluation.
- The saved training run records 416,673 labelled numeric slots in training and 25,637 in the holdout.
- The model uses 22,228 retained numeric-context features.
- Four classes: `QTY`, `RATE`, `TOTAL`, and `OTHER`.
- Sentence families include product-first and quantity-first formats, number words, abbreviations, grammar variation, common misspellings, product numerals, pack-size numerals, multi-item patterns, unit rates, totals and currency markers.

These are synthetic examples generated from a fixed grammar, not a random sample of actual shoppers. They provide structured coverage and a repeatable development benchmark, but cannot establish real-world accuracy across every writing style. The deployment ZIP contains the trained model and app runtime, not the full synthetic corpus or development trainer.

## Held-out results

The final saved model was evaluated on template families kept separate from the training templates. Numeric-role accuracy was **88.969%** across 25,637 labelled numeric slots.

| Role | Precision | Recall | F1 | Holdout slots |
|---|---:|---:|---:|---:|
| OTHER | 99.60% | 45.69% | 62.65% | 1,637 |
| QTY | 92.84% | 99.92% | 96.25% | 12,000 |
| RATE | 99.87% | 66.14% | 79.58% | 4,592 |
| TOTAL | 78.77% | 94.94% | 86.10% | 7,408 |

The weaker RATE and OTHER recall means the model must not be treated as the sole decision-maker. Deterministic rules handle clear currency, `each`, `per`, unit and pack cues. The UI preview remains the confirmation step. These numbers are synthetic model metrics, not a field-accuracy promise.

## Product-name handling

Product names are not extracted by a separate trained entity model. The parser uses a curated product vocabulary, phrase aliases, explicit spelling aliases and conservative edit-distance correction. This is designed to correct common product misspellings without rewriting unfamiliar brand/custom names. The shipped vocabulary and aliases are maintained in the runtime/model assets. This deployment ZIP does not include a model-training pipeline; changing the trained lexicon requires a separate development-time model rebuild.

## Unit handling

The parser recognises count, packaging and common metric units. It handles compact and nested forms such as `2x500g` and `2 packs of 500 g`. It does not assume that mass and volume are interchangeable. Recognised liquid milk may be converted from kilograms/grams to litres as an explicitly labelled estimate, using 1.03 kg/L; original mass is retained. This value is an approximation because milk density varies with composition and temperature.

## Known limitations

- Real shopping language is much more varied than synthetic templates; unseen punctuation, spelling, syntax and multi-item structures can still be misread.
- Numeric product names, nested packs, incomplete wording, and ambiguous standalone numbers still need preview review.
- A combined bill total across multiple products is shown separately; the app blocks saving until item-level prices are entered or the line-item prices add up to the stated total.
- The current synthetic holdout has lower RATE and OTHER recall than QTY/TOTAL.
- Product-name spelling correction is vocabulary limited. Unknown brand names are preserved, not guaranteed to be understood semantically.
- The app's browser-based speech recognition is provided by the browser and may require network service access; the purchase parser itself runs locally.

## Privacy and safety

Typed purchase text is parsed locally in the browser and is not submitted to an inference provider. The app calculates and displays purchase details; it does not connect to stores, payment systems or bank accounts. Users should review the preview before saving, especially when the entry is ambiguous or includes an estimated unit conversion.
