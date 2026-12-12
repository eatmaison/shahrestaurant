# Events and gallery

Run `node scripts/test-events-ux.cjs` for offline rendering. Run `node scripts/test-event-locales.cjs` for localized metadata and routing. For an existing loopback Next.js server, make playwright-core available on NODE_PATH and run `node scripts/test-events-ux-browser.cjs 3362` with its local port. Chrome runs headless, API responses are fixtures and the test blocks external requests.

- Each event and story page opens with a different restaurant photograph beside its introduction. Check the six unique frames per language in the offline test.
- The hero uses restrained perspective on precise pointers. Check mouse hover and reduced-motion mode on the events overview.
- Each lead photograph links to its corresponding gallery frame. The offline test resolves all twelve localized fragment links against real figures.
- The hero action jumps to the first relevant section and moves keyboard focus there. The browser test checks focus on all twelve event and story pages.
- The overview puts four event formats before the story and gallery. Inspect the numbered directory at 320 and 1366 pixels.
- The dining room capacity and the option of catering elsewhere appear together on the overview. Check the Dutch and English introductions against the wedding page.
- The family story identifies the former name so visitors arriving through older listings can recognize the restaurant. Read the opening paragraph under About.
- The family quotation is presented without an implied five-star rating. Inspect the About quotation and its attribution.
- Birthday guests can narrow the packages by party size while retaining the custom quote option. The browser test exercises 4, 20 and 100 guests.
- Each birthday package has a direct enquiry with its name in the email subject. The offline test checks all four links per language.
- The birthday FAQ distinguishes discussing dietary requirements from a guarantee about allergens. Open the first FAQ in each language.
- Visible plus and minus signs show the disclosure state on the birthday FAQ. The browser test opens the first disclosure.
- Each wedding planning action includes its occasion in the accessible name. Inspect the six links in the accessibility tree and run the locale test.
- Corporate organisers can compare event types for their own headcount. The browser test checks the overlapping options at 20 and 100 guests.
- Guest-count controls announce matches, flag out-of-range sizes and reset to show all options. Test 101 guests and reset on both pages in Chrome.
- Business menu prices wrap within narrow screens. The browser test checks the page width at 320 pixels.
- The executive office lunch retains its price and asks guests to confirm the course count. The offline test rejects the previous two-versus-three contradiction.
- The event enquiry opens a draft with the relevant topic, date, location and group size prompts. The offline test decodes the draft links without sending email.
- Office lunch enquiries request the office address, delivery date and frequency. The offline test checks for the localized address prompt.
- The shared contact section offers directions, telephone, plain email and a separate table reservation. Check every route with the offline and browser tests.
- Visitors can filter the gallery by subject and see how many photos match. The browser test selects the interior filter and checks the result count.
- Photographs preserve their full frame with reserved space and a separate caption. Inspect the three-column gallery and narrow mobile view.
- Each gallery frame has a direct JPEG fallback. The offline test verifies the 19 local files and their links in both languages.
- The modal viewer supports previous and next, arrow keys, Home, End and Escape with focus restoration. Exercise both viewport sizes and the expand icon in the browser test.
- The gallery embeds localized ImageObject descriptions, captions, dimensions and public URLs for all built-in photos. The offline test compares these to the actual images.
- The gallery keeps local content available during upload loading and ignores duplicate or unsupported URLs. The browser test injects local, duplicate and malformed upload fixtures.
- Gallery visitors can reach the menu and booking form before browsing the full collection. Check the two localized actions next to the gallery introduction.
- The nine older gallery photos have distinct descriptions in Dutch and English. Compare the window seating, bar and dish descriptions with the corresponding JPEGs.
