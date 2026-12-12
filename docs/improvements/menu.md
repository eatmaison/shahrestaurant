# Menu discovery and ordering

Checks use synthetic data. Run `node scripts/test-menu-ux.cjs` for the offline checks and `node scripts/test-menu-upgrades.cjs` for the existing cart and pricing regressions. For browser checks, use an isolated local Next server with no remote database and run `node scripts/test-menu-ux-browser.cjs`. It expects Chrome and Playwright Core, defaults to loopback port 3362, and accepts a different port through `MENU_TEST_PORT`. Browser requests to the API use fixtures and requests to other origins are blocked.

## Discovery

- Search by ingredient, dish description or allergen with accents and punctuation normalized once per catalogue while searching. The offline test covers crème, cumin, melk and mixed terms.
- Search Dutch and Russian category labels alongside English keys. The browser test searches for curry in all three languages.
- Find a restaurant by its display name or a dish by its subcategory. The offline test checks both fields, and the browser test searches for the second restaurant.
- Rank exact names ahead of prefixes, partial names and description matches. The offline test compares the order of four naan matches.
- Browse all restaurants and categories in one list. The offline test checks that the original catalogue order is retained.
- Explore popular dishes, new additions and two-for-one offers using the restaurant’s catalogue flags. Browser tests select each collection and verify the corresponding dish.
- Sort by listed price in either direction, by name or by the original order. Offline tests verify stable ties and unchanged source data.
- Clear stale search parameters without dropping unrelated URL values. Browser tests submit, clear and use Back and Forward. Offline tests also cover the cart and fragment.
- Use Escape to clear a query and return focus to search. Browser tests verify the resulting URL and visible category.
- Recover from an empty search with a single action that restores the category and focuses the search field. Browser tests exercise the no-match view.
- Switch from a search result to a category and then a subcategory without retaining the search. Browser tests move from the partner restaurant to Dal.
- See translated category labels and per-category counts before choosing a section. Browser tests select the curry category in each language.
- Read the current scope and correct singular or plural dish count in a live status line. The offline test checks English, Dutch and Russian number forms.

## Layout and access

- Reach search and table reservations from the menu header. Browser tests check search focus and the localized reservation link.
- Use a compact photographic header on phones with a perspective frame and a wider composition on desktop. Checked mobile screenshots, hero image decoding and viewport overflow.
- Keep a search shortcut beside the horizontally scrolling categories on mobile. Browser tests exercise it at 320 and 390 pixels.
- Bring the first results into view after switching categories or submitting a search while accounting for the sticky navigation. Checked the filtered mobile view.
- Keep prices and controls steady while the dish image tilts on pointer hover. Checked the scoped motion rules and ran the 320-pixel browser case with reduced motion.
- Show a clear selected state on category and collection controls using pressed semantics. Checked the mobile active state and the category switch in Chrome.
- Prevent wrapping issues in narrow price and side-choice controls. Browser tests add a grill side at four viewport widths and check for page overflow.

## Dish details and basket

- Open details from the entire photo even when a dish has no rich description. Browser tests open the first dish, then verify Escape and focus restoration.
- Show the dish photo, restaurant, translated category and listed price in the detail sheet. Browser tests decode the full-size image and check the sheet at mobile widths.
- Expose ingredient and allergen information plus a direct restaurant phone link. Browser tests verify both fixture lists and the phone destination.
- Distinguish paid portions from complimentary portions in the basket. Browser tests add a two-for-one dish and check the extra portion, while the existing upgrade suite checks pricing.
- Give add and remove controls accessible names that include the dish and selected side. Browser tests check the separate labelled grill choices.
- Show how much remains to meet the current delivery minimum and format zero-cost delivery in the visitor’s locale. Checked both cart layouts against the existing minimum and fee branches.
- Announce the basket count and total to assistive technology. Checked the dedicated status element and labelled mobile cart trigger in the component.
- Keep the mobile cart understandable after removing its final dish. Browser tests remove the last line and verify that checkout is disabled.
