# Christmas dinner planning

Changes from b95cbe0 cover Dutch, English and Russian. Run `node scripts/test-christmas-planner.cjs` to check the rendered planner and date links offline. For the browser checks, point NODE_PATH at the local playwright-core installation and run `node scripts/test-christmas-planner-browser.cjs 3362` with the loopback server port. The browser suite assumes the server still offers both evenings. It uses a simulated clock, mock clipboard, fixture APIs and blocked external traffic. It places no bookings.

- A guest picker covers every online party size from one to twenty. Check the twenty options and select nine in the browser suite.
- A stepper lets diners add or remove a place without reopening the picker. Check both disabled boundaries and the 20 to 19 to 20 transition.
- The planner estimates the whole table’s food cost from the shared per-person price. Check one, four, eight, nine and twenty guests in Chrome.
- Screen readers receive the full updated headcount, rate and total together. Inspect the live atomic output associated with the picker.
- A party size survives a reload or a return from booking through the dinner page URL. Select twenty and reload in the browser suite.
- Links with repeated, decimal or excessive guest values safely use the ordinary two-person example. Run the malformed-query browser cases.
- A selected party travels to the reservation form with either Christmas date. The offline suite checks all sizes against the form’s real URL parser and verifies that unedited links still omit the count.
- Christmas Eve and Christmas Day links now identify the weekday. Check Thursday and Friday in the initial December 2026 HTML.
- On the day itself the relevant date card says today on the Amsterdam calendar. Run the browser test with its simulated Los Angeles timezone.
- The date chooser explains where to check times and which timezone applies. Read the notice immediately below the booking links.
- A page left open through the Christmas Eve cutoff retires that date and updates the dinner offer. Simulate 21.30 Amsterdam time on 24 December and restore the page.
- A background tab returning after the last dinner removes stale prices and offers ordinary reservations. Run the visibility-change case for 25 December.
- A section menu leads directly to the meal, room, group questions and travel details. The browser suite checks focus at all four destinations.
- The dining room’s capacity now accompanies the room photographs. Check the seating description immediately below the thumbnail strip.
- Visitors can explore the existing illustrative 3D table from the room description. Check the localized home route and table fragment in the browser suite.
- The active room photograph now has a visible caption beside its position in the series. Change thumbnails and compare the caption with the image description.
- Previous and next controls cycle through the room without opening the full-screen viewer. Run the first-to-last and last-to-first browser checks.
- A labeled enlarge action makes the full-size view discoverable. Open it from the gallery heading and close with Escape.
- Guests unfamiliar with a thali can read how the small dishes are served. Check the introduction beside the payment comparison.
- A clearly marked serving example opens inline on request with a full-frame zoom option. Check that the example loads only on expansion and that its caption distinguishes it from the final menu.
- A side-by-side comparison explains online payment with a cocktail and restaurant payment with drinks charged separately. Inspect both columns at desktop width and their reading order on a phone.
- The comparison calculates each payment option for the actual group and makes the equal food price clear. The browser suite compares both figures with the estimate on every change.
- Guests can return from the comparison to edit the count or choose an evening without losing the estimate. Check keyboard focus on the picker and date section.
- A copy action prepares a dinner proposal with the address, dates, cost, payment differences and a localized link for the party. Check the simulated clipboard for the twenty-person plan.
- If clipboard access fails, the text is available for manual selection. Deny clipboard access in the visit section and compare the fallback field to the address.
- A larger-group enquiry opens a draft asking for date, arrival, group size and a question. The browser suite decodes the four prompts without sending email.
- A dedicated dietary question explains what to discuss before booking and includes a call action. Expand the second disclosure and inspect its telephone link.
- Guests can check the final arrival time before choosing an evening. Expand the arrival question and compare the Amsterdam cutoff to the booking window.
- The booking explanation distinguishes a price estimate from a held table and describes how to finish. Read the final disclosure in each language.
- The restaurant address can be copied directly for a journey or invitation. Check the visit section with the simulated clipboard.
- The bus guidance has a public transport route and a holiday timetable reminder. Check the transit mode and destination against the displayed street address.
- The parking guidance links to driving directions while retaining the advice to check local restrictions. Check the driving mode and destination in the browser suite.
- Visitors who scroll to ordinary dining can return directly to the seasonal offer and room at the top. Check the final anchor and focus target.
