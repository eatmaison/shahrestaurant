# Booking experience

Scope covers the Dutch, English and Russian reservation pages. Run `node --test scripts/test-booking-ui.cjs` for the seven offline tests, including the rendered review. Browser checks use a local Next.js server, an isolated Chrome session, synthetic data and mocked API responses. Block all external requests and intercept the reservation endpoint before checking the success screen.

## Finding a table

- A direct calendar shortcut lets guests skip the holiday offer. In Chrome, open the form without a holiday selection and check that the shortcut focuses the date field.
- A single valid home-page party size from 1 to 8 prefills the form once. The party-link test covers all eight values and rejects duplicates and malformed values.
- Guest edits survive a date change without a stale party count in the address. In Chrome, edit a prefilled party and switch Christmas evenings, then check the date, party and remaining query parameters.
- Three regular dinner date shortcuts skip Mondays, elapsed service and special-menu days. The calendar test covers month changes, New Year and leap day.
- A closed or unavailable date offers another service without changing the booking automatically. The calendar test checks a Monday followed by Tuesday. In Chrome, choose the suggestion and check focus moves to the time field.
- A party too large for one Christmas evening can explicitly choose the other when reported capacity allows. Mock two seats on 24 December and fifteen on 25 December, then choose the alternative for three guests.
- Time selection explains when a date is required. In Chrome, start without a date and check the disabled selector, then choose a date to enable it.
- Arrival shortcuts give one-tap choices while keeping all half hours in the selector. The quick-times test checks every remaining service window for duplicates and out-of-range values.
- Guests receive an explanation when their chosen time passes while the page is open. In Chrome, advance the Amsterdam clock to the selected slot and trigger a visibility refresh.

## Guests and contact details

- The party picker supports every size from one through eight in one tap, including solo diners and groups of seven. In Chrome, select one guest and check the pressed state and review.
- Plus and minus buttons adjust custom party sizes with limits for ordinary service, Christmas and known capacity. In Chrome, test the lower boundary and a partially booked evening.
- An invalid party size has an inline explanation and no misleading Christmas amount. In Chrome, enter 21 guests for Christmas, then correct the count and check the total.
- Guest counts use the correct singular and plural forms in the picker, review, ticket and reservation history. The language test includes Russian teens and larger groups.
- Name, phone and email corrections appear beside the affected field and clear on correction. The contact test and a Chrome blur check cover blank names, incomplete phones and malformed addresses.
- Phone guidance reflects the existing difference between ordinary tables and online Christmas payment. The contact test compares both paths with the same input.
- Long special requests are easier to inspect with a vertically resizable notes field and remaining-character guidance. Enter 480 characters in Chrome and check the remaining count.
- A disabled field group protects the details displayed while a submission is pending. With a delayed local response, verify date and party controls cannot change until the request resolves.

## Review and confirmation

- Numbered headings and a named form separate table selection, contact details and review. Inspect the heading order and form name in Chrome.
- A live, localized review retains the date, Amsterdam arrival time, party size and occasion even while other fields are incomplete. The review test checks ordinary and festive markup.
- The itemized holiday review separates the per-person price, total, payment timing and cocktail inclusion. The review test compares both plans and suppresses prices when unavailable.
- Edit controls return keyboard focus from the review to the date, time, party size or chosen payment option. In Chrome, activate each control and verify the focused field.
- Christmas guidance replaces ordinary cancellation and large-party copy when the festive menu is selected. Compare the practical information for 22 and 25 December in Chrome.
- The pay-later button explicitly names payment at the restaurant. Switch the selected radio by keyboard and compare the button with the review.
- The result heading uses the returned booking status. The restaurant-payment ticket also states the menu total and drinks exclusion. Check a simulated result for three guests.
- The confirmation screen links directly to directions for Klaprozenweg 36a. Inspect the destination of the link without opening it.
- A second booking resets the date, party size, occasion and note while retaining contact details. Check the reset and calendar focus after a synthetic confirmation.
- The raised date, time and guest controls respect reduced motion and provide a non-colour selected state in forced colours. Check emulated contrast and motion settings in Chrome.
- The mobile layout gives long occasion names more space and keeps controls within the form. Check 320, 390 and desktop widths with full-size localized text and both festive photographs.
