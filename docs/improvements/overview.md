# Daily operations overview

These checks use synthetic data. Run `node --test scripts/test-overview.cjs` for the unit and rendering tests. The local offline preview uses the same fixtures, real React components, local fonts and component styles. Run `node scripts/test-overview-browser.cjs` with Chrome available and playwright-core on NODE_PATH. It does not start Next.js or sign in. Screenshots are marked as demos.

## Dining room

- The headline reports only Shah guests even when the shared admin snapshot contains another restaurant. Test the service window fixture with the 10-person sibling booking.
- The service date follows Amsterdam midnight and shows the snapshot time. Test the year rollover at 23.01 UTC on 31 December.
- Confirmed and checked-in guests contribute to booked covers while pending guests stay separate. Check the fixture totals of 29 booked and four pending on 24 December.
- The shift header shows checked-in guests separately for the host. Check that the three-person arrived party contributes three.
- The next hour count includes confirmed guests due this minute and excludes the next hour boundary. Check the 17.30 and 18.30 arrivals against the 17.30 snapshot.
- A seven-day planner switches the service list without leaving the dashboard. Use Enter on day two in the offline preview and check RSV-512.
- The weekly demand summary covers today through day six, including empty days. Verify 39 booked guests and exclusion of the 31 December fixture.
- Pending requests have a visible marker and an accessible guest count on each affected day. Inspect the first day button in Dutch and English.
- The busiest arrival hour is grouped by guest count. Check that 19.00 combines the 19.00 and 19.30 bookings for ten guests.
- The host list orders upcoming confirmed tables by time. Verify six arrivals starting at 17.30 in the meal service test.
- A separate check-in review filter isolates past arrival times still marked confirmed. Click the second filter and verify RSV-502 remains confirmed.
- Pending, checked-in and all-active filters let staff inspect the selected day by service status. Compare their button counts against the synthetic 24 December bookings.
- The selected day reports registered no-shows outside the booked total. Check the single no-show in the meal service test.
- Hosts can spot bookings with notes without exposing the note contents or contact details in the overview. Check the private text exclusion in the rendering test.
- Christmas arrivals distinguish the cocktail package from payment at the restaurant. Verify both meal labels in the bilingual rendering test.
- Long arrival lists reveal more rows on demand. Check that Show more expands four rows to six in the offline preview.
- The dated CSV day sheet includes active booking references, quantities, meal options and note flags while omitting personal details. Inspect the day sheet test and the preview download for 25 December.
- Empty dates disable the day sheet export. Select day three in the offline preview and check the disabled button.

## Workload and exceptions

- The priority list excludes past service dates from pending Shah requests and identifies the oldest valid request time. Check the fixtures for 23 and 24 December.
- A VIP task links to the approval section only when that section exists. Compare the populated and empty rendering tests.
- Open orders are grouped by new, preparing, en route and ready for pickup across the full group. Verify the four distinct stages in the work queue test.
- Scheduled orders stay separate from the unscheduled workload. Verify the recurring company order contributes one to scheduled and none to the four immediate tickets.
- Completed pickup orders still marked unpaid surface for a payment check. Test a delivered pay-on-pickup order.
- Completed unpaid company orders without a sent invoice have a separate billing check. Test a delivered company order with no invoice flag.
- Unsuccessful personal online payments created today are flagged outside paid sales and kitchen work. Test the failed order fixture.
- Invalid dates, malformed party sizes and repeated reservation IDs are reported without inflating the room count. Run the malformed reservation test.
- Duplicate order IDs, invalid amounts, future dates and contradictory payment flags are reported in the data disclosure. Check each exception counter in the payment quality test.

## Sales and usability

- Group sales use paid orders by creation date, with an explicit scope explanation for table payments. Check the three orders totalling EUR 127.50.
- The paid order average appears only when there is a valid denominator. Inspect EUR 42.50 in the English preview and the empty rendering test.
- The comparison uses the same local time on the same weekday one week earlier. Test one second beyond the cutoff and both daylight saving transitions.
- The trend displays absolute euro movement and suppresses the comparison for inadequate history. Compare the EUR 50 increase in the preview with the insufficient history test.
- The order export identifies that customer names are included, adds payment and fulfilment fields and tolerates invalid input. Check the formula-safe CSV test and download orders.csv in the preview.
- The overview waits for the first valid refresh before showing figures. Set the snapshot timestamp to zero in the rendering test.
- The layout adapts to narrow phones, tablet and desktop in light and dark palettes. Check document width before and after interaction in the 320, 390, 768, 1024 and 1280 pixel previews.
- Dutch and English controls announce the selected service day and preserve keyboard access. Render both languages and switch dates with Enter in the preview.
