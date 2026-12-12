# Guest navigation

Run `node --test scripts/test-guest-navigation.cjs` for offline route, timetable, contact and rendering tests. Interaction checks use a local browser with intercepted API calls and synthetic booking data.

- Event detail links highlight the correct translated page in both navigation layouts. Check Gallery on the English and Dutch events sites.
- Active account and admin links match complete path segments. Check that /account/settings selects Account while /accounting does not.
- Opening the mobile menu on an events page expands its relevant submenu. Open the English gallery at phone width and find Gallery marked current.
- Guests can reach the home visit section directly from the header. Check each locale’s Visit link ends at its own #visit section.
- The seasonal dinner page is discoverable in the header, mobile menu and footer. Check December 24 and the final eligible minute on December 25 in the simulated restaurant clock.
- Expired dinner links disappear from open tabs, including tabs restored from the background. Advance the clock to the final arrival cutoff and restore visibility.
- Booking stays available to signed-in guests alongside their account. Render the menu with a synthetic signed-in visitor and verify both destinations.
- Repeat clicks on a reservation call to action focus the visible booking date instead of resetting selections. Click Reserve on a populated reservation page and check field focus and URL.
- Phone users get a direct reservation control beside the cart where space permits. Check the calendar control at 390px and the full-width booking action in the 320px menu.
- Mobile guests can call Shah without scrolling through the site. Check the Call action resolves to the same telephone number as the footer.
- Mobile directions open the restaurant address in Google Maps with an announced new tab. Inspect the external destination and accessible name without opening Maps.
- The mobile schedule uses the Amsterdam weekday and explains Monday closure and Tuesday reopening. Compare the Monday and Tuesday clock fixtures.
- Compact tablet menus distribute links into two columns and bound long lists to the visible height. Inspect a short landscape viewport and tab to the last submenu item.
- Changing to desktop width dismisses open mobile panels. Resize an expanded gallery menu past 1280px and verify it stays closed on return.
- Escape closes a focused mobile events submenu before the whole navigation. Press Escape twice and check focus returns first to Events and then the main toggle.
- Keyboard users can move through native disclosures with arrows, Home and End. Focus Events, press ArrowDown and End, and check the first and last destinations.
- The language disclosure now returns focus to its trigger on Escape. Check focus after selecting a language with the keyboard and dismissing the list.
- Open disclosures close when focus or a pointer moves elsewhere. Open Languages followed by Events, then move focus outside the header.
- The mobile language list is inline and remains scrollable at the bottom of short menus. Check all three native language names at 320px.
- Translated links preserve booking dates, party size, menu searches and fragments when opened in another tab. Check regular dates and Christmas parties of 9, 12 and 20.
- Russian readers are warned when a language switch returns home and unrelated route parameters are removed. Check the Russian destination from a filtered gallery.
- Russian navigation identifies English-only events and legal content. Inspect language attributes and visual indicators in the Russian footer.
- An empty cart announces that it opens the menu. Render an empty cart and inspect its localized accessible name and destination.
- A populated cart exposes the full count to assistive technology while bounding the visual badge. Render 102 items and compare the accessible name with the 99+ indicator.
- Opening the cart in another tab uses a direct localized destination without leaving a stale session flag. Inspect the synthetic cart query and verify same-menu activation still uses the modal event.
- A footer navigation row gives guests another route to reservations, the menu, events, photos and practical FAQs. Check all targets in localized server markup.
- A downloadable contact card saves Shah’s phone, email, street address and localized site. Decode the generated vCard and compare the public fields.
- The street address can be copied with accessible confirmation. Activate the footer control using a synthetic clipboard and compare the captured address.
- If clipboard access fails, the address becomes a selectable text field. Reject the simulated write and verify the full address remains available.
- Opening hours are structured as day and time pairs with the local day highlighted. Inspect the two time elements and alternate Monday and Tuesday fixtures.
- Social links reject malformed or credential-bearing URLs. Test invalid addresses alongside a valid public HTTPS link.
- The footer identifies contact, address and legal navigation through named landmarks and headings. Inspect the accessible names and cookie-preferences button.
- Back to top restores keyboard access to the site navigation and respects reduced motion. Activate it from the visible footer, then check focus on the brand link.
- The footer reorganizes phone, email and directions into full-width groups on narrow screens. Compare the footer at 320px, tablet and desktop widths in both themes.
- Expanded menus and secondary footer links avoid speculative route prefetching. Inspect their prefetch settings while keeping standard menu and booking links available.
