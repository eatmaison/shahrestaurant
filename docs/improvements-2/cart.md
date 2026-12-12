# Basket, checkout and receipt

Run `node scripts/test-cart-ux.cjs` for offline validation and time checks. Run `node scripts/test-cart-ux-browser.cjs` against the isolated local Next preview on port 3362 with Chrome and Playwright Core. The browser test intercepts every API route and blocks non-local requests. The checks below combine those scenarios with specific manual checks against the same fixtures.

## Basket

- Customers can choose pickup in the mobile basket even below the delivery minimum. Check the €8 soup fixture and continue without adding another dish.
- The two fulfilment options show their respective fees before selection. Check the €26 wrap before and after the €4 upgrade and compare the pickup fee.
- A blocked mobile checkout explains why in the open basket. Try continuing below the delivery minimum and check the alert without leaving the dialog.
- Delivery progress distinguishes reaching the minimum from qualifying for free delivery. Check the €8 minimum prompt and the €26 of €30 progress element with a screen reader.
- The mobile basket shows its position in the two-step process and labels the first action as continuing. Check that the first click opens checkout with zero order writes.
- A return-to-menu action follows the basket totals. Close the sheet with it, reopen it and verify quantities remain unchanged.
- Guests can see that registration is optional alongside the account link. Check that the guest fixture reaches the receipt without signing in.
- Loyalty controls can apply the full permitted balance or reset it without dragging a slider. Check the six-point company fixture in both directions.
- Price changes have a live total and a semantic breakdown of fees, points and discounts. Change points and check the last definition value against the submit amount.
- A collapsed desktop checkout keeps the payable total visible. Collapse the panel and change quantity in the cart above it.
- An empty desktop cart no longer presents a delivery charge or asks for personal information. Remove the last item and expand the panel.

## Checkout

- An edit-basket control returns to step one while retaining the checkout draft. Change steps twice and verify the name, fulfilment method and note.
- The final review expands to show quantities, side choices, included promotional portions and charged line amounts. Check the two-for-one soup and a grill dish with a side.
- Full-menu upgrades are itemized separately with selected drinks and the upgrade charge. Review the wrap and Cola fixture before sending.
- An invalid upgrade moves focus to the affected drink selector, returning from checkout to the basket when necessary. In a fixture remove a selected drink and try to continue.
- The final order button repeats the current payable amount. Toggle pickup and delivery and compare the button with the last receipt row.
- Payment guidance follows the checkout context. Check an unpaid company invoice, a positive personal balance and a personal basket covered by points.
- The desktop checkout repeats the pre-order notice next to the review when applicable. Check with an upcoming opening and an immediate order.
- Contact and delivery sections have separate legends, persistent labels and required markers. Fill every field and inspect the label associations in the accessibility tree.
- The active checkout owns validation when the desktop page and a modal both exist. Open the header basket on desktop, try submitting with an empty name and verify focus stays in the dialog.
- Inline feedback for blank fields, incomplete phone numbers and malformed email addresses clears as the customer corrects them. Blur each invalid field, correct it and inspect its linked hint.
- The keyboard Next action advances through editable fields without submitting. Press Enter in the name field and check the focused input and order write count.
- Postcode feedback waits for a complete Dutch postcode before confirming coverage. Check the partial, lowercase, spaced and outside-area cases against the existing validation helpers.
- Customers outside the area can switch directly to pickup from the postcode warning. Switch back to delivery and check the original address is retained.
- Read-only account email addresses explain their source. Check the signed-in fixture and compare it with an editable guest email.
- The optional note shows the used character count and adapts its example for collection. Type “No onions” and check 9 / 500 in pickup mode.
- Company scheduling previews the chosen calendar day or recurring pattern in Amsterdam time. Check a single date, then switch to workdays and verify that the submitted schedule omits the date.
- Pending mobile checkout protects the draft against edits and accidental dismissal. Delay the mocked response and try Escape, editing a field and submitting twice.
- A completed order leaves a fresh checkout for the next basket. Close a successful receipt, add another item and verify there is no previous success message.

## Receipt

- The order number can be copied by itself with a manual selection fallback. Test a stubbed clipboard and an unavailable clipboard and check that no contact details are copied.
- The receipt shows the creation time in Amsterdam local time. Verify midnight rollover and winter and summer offsets with the offline test.
- The receipt identifies delivery by its submitted destination or pickup by its restaurant location. Compare the delivery and pickup fixtures and check that only pickup offers a map.
- A scheduled order repeats the selected date or weekday pattern and time on its receipt. Check the recurring company fixture for 17:35.
- The receipt includes side selections, per-line amounts, zero-price inclusions and the submitted note. Check the rice, free soup and “No onions” examples.
- Payment and loyalty details use the returned order state. Compare the personal paid receipt with the invoiced company receipt and its earned points.
- A direct restaurant telephone link lets guests ask about their order with the order number in view. Inspect its destination on both guest and account receipts without calling.
