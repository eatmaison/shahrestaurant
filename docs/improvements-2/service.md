# Reservation service desk

This change builds on b95cbe0. Use `node --test scripts/test-service.cjs scripts/test-admin-christmas.cjs` for the focused synthetic checks. The local offline harness `.next-review-browser/service.cjs` uses the real desk components, simulated store actions, an intercepted print dialog, inert guest records and a blocked network. The checks below can also be repeated against an isolated test snapshot. No messages or production changes are needed.

## Find a table

- Multiword name lookup accepts omitted accents and reordered words. Check that “TEST elodie” finds Élodie Test.
- The desk accepts a Dutch local number for a stored international phone number. Check both formatted +31 and 020 variants against RSV-502.
- Exact reference search handles the RSV prefix and a leading hash. Check that #502 matches RSV-502 and RSV-50 misses it.
- Email lookup distinguishes similar account names. Search for example1@example.invalid and check that example10 is excluded.
- Search can locate a written request across note text. Search for “private note” in the synthetic snapshot and inspect RSV-503.
- Location filtering separates Shah from sibling venues on ordinary service dates. Select The Maison and verify only RSV-511 remains.
- The main list can isolate any reservation status across the requested period. Select cancelled on 24 December and verify RSV-510.
- A single active-status filter brings pending, confirmed and checked-in tables together. Verify the nine active Shah reservations on 24 December.
- A notes-only switch gives the team a preparation checklist. Combine it with the active Shah date filter and check RSV-503.
- Today and tomorrow shortcuts open full service dates across statuses. Choose Today, then Tomorrow, and check the date field in the Amsterdam fixture.
- An arbitrary service date can be inspected without scrolling through months. Enter 30 December 2026 and check RSV-513.
- Arrival time bounds support a partial shift down to the minute. Verify 17.30 and 18.00 are both included within that interval.
- Minimum and maximum party size filters help plan the room for larger groups. Combine parties of four to five with the 17.30–18.00 interval and verify three bookings.
- Inverted time windows and invalid party sizes produce visible correction prompts. Try 19.00–18.00 and a fractional minimum.
- One reset returns to the upcoming queue without switching off the staff privacy display. Select a date and a time band, enable privacy and reset.
- Christmas package selection follows staff when changing evenings. Select pay later, then the second evening and verify the pay-later option remains selected.

## Plan service

- Arrival order can be reversed independently of the selected date and location. In the Shah fixture compare RSV-501 first to RSV-517 first.
- Recently created bookings can be found independently of the scheduled meal time. Sort by recently booked and check the newest creation timestamp.
- Largest-party-first sorting helps prioritise table joins. In the active Shah fixture verify the six-person RSV-506 appears first.
- Guest-name sorting supports an alphabetical check-in list. Verify the name-sort fixture and compare against arrival order.
- A selection summary separates booked guests, pending guests and inactive reservation counts across every matching page. Verify 29 booked, four pending and three inactive for Shah on 24 December.
- The largest active party is shown even when a larger cancelled group appears in the results. Check that the summary shows six despite RSV-510 having 12 guests.
- Half-hour arrival bars show confirmed and tentative demand for the chosen day. Check the 18.00 slot has four booked and four pending guests.
- Clicking a time band focuses the list on that interval while keeping the other bands available. Click 18.00 twice and verify two matches then the original list.
- The month calendar aligns dates to a Monday-first week and keeps weekday labels on compact screens. Check December 2026 starts on Tuesday and February 2028 has 29 days.
- Month cells compare booked and tentative guest loads without exposing guest names. Verify the 24 December cell and inspect the calendar in privacy mode.
- Staff can jump to a month directly and return to the current month. Set the month picker to January 2027, then select This month.
- Any populated calendar cell opens the full filtered day list by keyboard. Press Enter on 25 December and verify RSV-512 in the offline preview.

## Work safely during a rush

- The reservation list now pages results with selectable page size and direct page navigation. Load the fixture at ten per page and compare the first and last pages.
- Jump links bypass long filter panels and return from the bottom of the booking list. Check keyboard focus on the results and reservation headings.
- Shared-screen mode suppresses contact links, names, personal occasions and note contents on the desk. Enable the switch and inspect the rendered cards for private strings.
- Each card offers reference-only copying for a handoff without contact data. Use the copy button for RSV-504 and check the clipboard contains just its reference.
- Cancellation, decline and no-show actions require confirmation with location, date, time and booking reference. Inspect the mocked cancellation dialog for RSV-512.
- Permanent deletion is separated from routine arrival actions under More. Open More and dismiss the confirmation to keep the record.
- Each card blocks duplicate submissions in flight and reports rejected cancellations or thrown requests. Simulate a failed cancellation and inspect the recovery alert.
- The print action prepares all active matches in arrival order, across pages, in an isolated document. Inspect the print fixture for meal options and note flags, with no contact details, note text, inactive bookings or other dashboard sections.
