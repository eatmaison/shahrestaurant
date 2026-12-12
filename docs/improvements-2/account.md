# Guest account

Run `node --test scripts/test-account-ui.cjs` for ownership, time, order selection and rendered NL, EN and RU checks. The browser checks below use a local guest session with synthetic data. Intercept all API requests and block external traffic. Inspect outgoing link destinations without following them.

## Finding account information

- Guests can jump to overview, bookings, orders and benefits and return to the overview after a long receipt list. Check each keyboard link reaches its focusable section at phone width.
- The dashboard dates its last successful update in Amsterdam time. Check a browser set to New York against the Amsterdam time for the same fixture.
- Guests can refresh the account in place with a loading state. Check a delayed bootstrap response leaves the active order filters intact.
- A failed refresh warns about stale information while retaining loaded activity. Check a mocked 503 followed by a successful refresh clears the warning.
- The profile now explicitly confirms verified email status. Compare verified and unverified profiles and check that only the latter offers a resend.
- Guests see accepted VIP card photo formats and the size limit before choosing a file. Check the upload button references the guidance through its accessible description.

## Planning visits

- The account shows personal Shah bookings using the existing ownership rules. Check verified email matches, unverified profiles, other guests and other sites in the timeline test.
- The next visit surfaces first with party size, reference and booking status. Check a pending visit today appears above a later confirmation and leaves the upcoming list after its arrival minute.
- Later upcoming visits have their own counted disclosure. Check opening it with Enter reveals the remaining bookings in arrival order.
- Past and cancelled reservations have a separate, newest-first archive. Check cancelled and declined entries stay out of upcoming visits even with future dates.
- A long archive grows four entries at a time. Check keyboard focus moves to the first newly revealed booking action.
- Christmas reservations identify the prepaid and pay-at-restaurant arrangements. Compare both holiday fixtures and check free-form notes stay hidden.
- A calendar download is available from the upcoming booking. Check the local download filename contains the fixture reference.
- Guests can get directions from their visit card. Check the displayed Amsterdam street address agrees with the map link destination.
- A telephone shortcut lets guests discuss their booking. Check the account link uses the restaurant telephone number with the international dialling code.
- A management link goes directly to the existing personal reservations section. Check each localized booking path ends in `#my-reservations`.
- Guests can start another booking using an archived party size. Check four guests transfer through `?guests=4` and nine guests open the unfilled form.
- A first-time visitor can book directly from the empty account. Check an empty ready session shows the booking link and a clear no-upcoming-visits message.

## Finding and reading orders

- Guests can search order references, dishes and sides together with accent-insensitive matching. Check `ETG 602 РИС CAFE` identifies the expected receipt and private notes never match.
- Pickup and delivery can be viewed separately. Check the delivery filter combines with completed orders.
- The in-progress view excludes failed online payments while retaining relevant deferred-payment orders. Check the mixed payment fixture.
- The online unpaid view isolates outstanding online attempts. Check pickup payments and corporate invoices stay out.
- Guests can find completed orders awaiting feedback. Check another guest's review cannot remove a result and the current guest's review does.
- Receipt sorting offers newest, oldest and highest total. Check each sort against known fixture dates and amounts without mutating the source.
- Filtered results announce their count and provide a reset for empty searches. Check clearing a failed search restores the list and returns keyboard focus to search.
- Order history grows in six-order batches with a collapse action. Check keyboard focus moves to the first added receipt and back to the section on collapse.
- Guests can scan totals, schedules and status before opening individual receipts. Check two receipts can be opened independently with Enter.
- Order times follow Amsterdam even when the device is abroad. Check midnight crossings in summer and winter.
- Pickup progress distinguishes ready for pickup and collected. Check pickup fixtures use these terms instead of courier stages.
- The progress tracker identifies the current step for assistive technology and avoids misleading progress for failed payments. Check each eligible receipt has one current step and the failed receipt has none.
- Payment labels distinguish pending, failed, cancelled, expired, pickup and invoiced payments. Check invoice sent appears only with the sent flag.
- Expanded receipts show the dishes, quantities, side choices and recorded unit prices. Check a long dish name at 320 pixels with a two-portion receipt.
- Earned points are shown with eligible receipts. Check positive earnings appear on a paid order and stay hidden for a failed online attempt.

## Giving feedback

- Draft ratings and comments are kept separately by order while guests filter receipts. Check a draft survives filtering out its receipt and bringing it back.
- Review controls expose the selected score as a number and pressed state, with a visible comment length counter. Select four stars and type a comment to check both values.
- Review failures appear beside the affected draft so guests can retry. Check the failure branch retains the text and releases the submission lock.
