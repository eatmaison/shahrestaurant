# Planning a visit

These changes extend the table and menu from b95cbe0. Run `node --test scripts/test-booking-ui.cjs` for schedule and URL rules. With a local production preview and playwright-core on NODE_PATH, run `node scripts/test-guest-planner-browser.cjs 3360` using the preview port. It simulates the week before Christmas and serves a small example menu. The remaining checks can be repeated manually as described below.

## From the 3D table to a reservation

- A date picker beside the animated table offers the next seven dates. Compare the list with the current date in Amsterdam, including near midnight.
- The picker keeps closed Mondays in view and explains why they cannot be selected. Check 28 December in the simulated week.
- Dates with no remaining arrival time have a separate ended state. Advance the clock to 21:30 Amsterdam time.
- The two festive evenings stand out from regular service in the same list. Check the labels for 24 and 25 December.
- The selected day shows the remaining arrival window beside the guest count. Check that the start advances after each slot passes.
- A live status explains when a selection expires while the page is open. Leave the last arrival behind and verify the link no longer carries that day.
- A regular visit link preselects the day and party without choosing a time for the guest. Follow the link for five on 23 December.
- Choosing Christmas from the table opens the seasonal form for that evening. Compare the date in the link with the date picked on the table.
- An invalid, repeated or stale regular date shows guidance instead of silently assigning a new date. Open the booking page with an old visit parameter.
- Editing a preselected date removes the stale suggestion while preserving unrelated URL parameters. Change the date and reload.

## Exploring dishes together

- The home search covers the full Shah catalogue beyond the initial six dishes. Find the seventh item in the browser fixture.
- Search matches several terms across a dish’s name, description and ingredient information. Use words from separate fields in a different order.
- Search tolerates accents, capitalization and punctuation. Try a plain uppercase spelling of a word containing an accent.
- The translated category name is searchable as well as the catalogue name. Try a localized category in the search box.
- Category filters can refine a typed query. Switch categories and verify that the search text stays in place.
- A clear action removes the query and returns focus to the search field. Use the keyboard to continue typing immediately.
- An empty-result action restores the default selection while retaining saved dinner ideas. Try an unmatched term and reset.
- Guests can save dishes to a temporary shortlist without modifying a shopping basket. Toggle a heart and compare both counts.
- The dish dialog can add or remove a selection and reflects changes made on the cards. Reopen the dialog to compare the pressed state.
- At eight dishes the page explains the limit and still allows removals. Remove one dish and try saving another.
- A running estimate prices one of each selected item in cents. Compare two prices that add up to €17.58 in the browser fixture.
- The list reads current product information by ID. Refresh the catalogue with a changed price or unavailable item and inspect the estimate.
- Saved dishes link straight to the localized menu detail. Inspect the dish query on the Dutch, English and Russian routes.
- An individual removal leaves other choices intact. Remove the first of two dishes.
- Clear list starts again in one action. Open the list with several picks and clear it.
- Undo restores the previous order after an individual or bulk removal. Check the order of the links after restoring.
- Copy list builds a dinner suggestion with prices and direct menu links. Check the mock clipboard for the selected dish URL.
- When clipboard access fails, a selectable text field allows manual copying. Deny the clipboard and repeat the action.
- Compatible devices can open the system share sheet. Cancel it and verify that the list remains available.

## Arrival and recovery

- A keyboard-operable selector prepares routes by transit, car, bicycle or on foot on the home and reservation pages. Compare the four destination links.
- Each travel mode supplies a matching hint, announced on change. Move through the options with the arrow keys.
- Bus, parking and accessibility details can be expanded together. Check the route references and direct phone contact in that section.
- A plain directions link remains usable when scripts are disabled. Disable JavaScript and check the visit section.
- Missing pages read the language from a broken English or Russian path. Check a missing address under each language prefix in a fresh browser.
- A 404 page offers direct routes back to booking, the menu and the restaurant. Verify the localized links, phone and directions.
- A failed page now advises guests to check a transaction before resubmitting and links to the account. Inspect the recovery panel in error mode.
- The retry button indicates a pending reload and is disabled during the transition. Verify that a second click cannot start a second pending retry.
