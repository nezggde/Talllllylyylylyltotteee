# Tally Tote — Future-Clear Intelligence + Visual Refresh

## New in this build

- Rebuilt visual system with a clean futuristic palette, higher contrast, clearer hierarchy and larger touch targets.
- New app identity and freshly generated PWA icons for home-screen install, favicon and maskable display.
- Simplified entry area with clearer helper text and an explicit local-engine status.
- Improved parsing for adjacent item phrases without punctuation (for example, “4 apples 2 bananas 50 each”).
- Improved one-number quantity interpretation after natural introduction words such as “I got 2 bread”.
- Supports price-first and spoken spending wording such as “₹35 for 2 kg rice” and “spent 120 on 3 apples”.
- Adds fractional/mixed quantities, nested count packs and common packet shorthand/typos.
- Detects combined bill totals and keeps them separate from per-item prices.
- Combined bill totals are kept separate from product prices; when allocation is unknown the app asks for item-level prices instead of silently assigning the bill total to the final item.
- Preserved the 200K English synthetic model, discounts, history, charts, edit/delete flows, voice tools, local storage and offline PWA shell.

## Validation

- Existing automated regression suite plus new cases for product adjacency, price-first phrasing and combined bill totals.
- Browser smoke page remains available for manual mobile-browser verification.
- The 88.969% synthetic numeric-role accuracy is the previous model-card benchmark, not a measured real-world accuracy guarantee.

## Deployment

Upload the contents of this ZIP to the root of the new GitHub repository and enable GitHub Pages from `main` / root.
