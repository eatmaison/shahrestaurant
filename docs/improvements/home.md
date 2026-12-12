# Homepage and interactive table

The existing full-screen opening film is still the first scene. Checks refer to the public Dutch, English and Russian pages. Use a local test build with the APIs intercepted. The table illustrates party size and has no access to the seating plan.

Run `node scripts/test-home-ux-browser.cjs 3360` against a local test build on port 3360, with Chrome available and playwright-core on NODE_PATH. The test mocks API data and blocks requests to external hosts.

## The journey through the page

- The opening chapter has a Shah medallion on an independent perspective plane. Scroll beyond the film and watch its angle change behind the heading.
- The introduction links directly to the interactive table. Activate the link and check the table title is below the site header.
- The chapter navigator includes the party planner and practical questions. Check the two new destinations and return with the browser Back command.
- Navigation targets now accept focus after an in-page jump. Activate a chapter by keyboard, then tab into the selected section.
- The active chapter follows the section crossing the reading line. Scroll back through two adjacent sections slowly in either direction.
- Short windows and mobile layouts keep the six chapter links accessible by horizontal scrolling. Check keyboard navigation to the last link at 320 pixels.
- A gold reading indicator shows progress below the header. Check that the film and static reading mode stay clear of this extra layer.
- Guests can turn off scroll choreography, depth and gallery pinning together. Toggle motion, reload and verify that the choice persists.
- Action buttons have a raised brass edge and a pressed state. Check hover, pointer down and keyboard focus.
- Menu rows and celebration links respond to focus and pointer movement with a shallow perspective lift. Verify that the effect disappears with reduced motion.
- Story, evening and directions photographs respond to the pointer with moving light and depth. Move the pointer off a photo, then scroll and verify the highlights reset.
- The story picture and quote now sit in coordinated offset frames. Check the frame stays inside the page at phone width.
- The three evening options keep their actions aligned when descriptions wrap to different heights. Compare the desktop cards in each language.

## The room gallery

- The first card is visible as soon as the gallery enters the viewport. Start at the top of the sticky section and inspect the first caption and photo.
- The remaining cards turn into view along the depth axis. Check both scroll directions and ordinary document scroll with reduced motion.
- The shorter gallery track releases visitors sooner. Check the scene occupies at most 1.4 extra viewports and that the continue link skips the remaining transitions.
- A progress rule follows the continuous gallery position. Inspect the rule at the beginning, midpoint and end of the pinned sequence.
- The counter follows the dominant photo and uses the actual number of pictures. Check the three positions in both directions.
- Inactive mobile captions stay out of overlapping transitions. Stop between two pictures at phone width and check only one title is visible.
- The gallery reserves space for the mobile booking dock and falls back to a normal grid when the scene cannot fit. Check the gallery footer on a tall and a short phone.

## A party of one to eight

- A perspective table with a raised lantern and separate place settings illustrates the selected party size. Check its geometry in a desktop and a phone viewport.
- Plus and minus controls rearrange the settings evenly and stop at one and eight. Count the plates and inspect the disabled button at each boundary.
- The camera changes elevation with scroll. Check that it holds still under the operating system’s reduced motion setting.
- Horizontal dragging turns the table with a mouse or touch. Check that a vertical swipe still scrolls the page.
- A labelled degree slider and a reset button make the same rotation possible from the keyboard. Test arrow keys and reset.
- The date action opens the localized booking form for the chosen party. Follow it in all three languages and compare the input against the plate count.
- A separate link takes larger parties to the regular booking form. Check that it carries no eight-person preset.

## Arrivals, reviews and questions

- Guest quotes show the latest written reviews even when the feed is unordered. Supply four out-of-order dated entries and check the three newest.
- The displayed rating uses the reader’s decimal separator. Compare the same synthetic rating in Dutch and English.
- Visitors can copy the full street address and postcode with one action. Check the status message and the exact clipboard text.
- If clipboard access is unavailable, the address is selected for manual copying. Simulate a rejected clipboard request.
- The question finder searches both questions and answers in any word order. Try two uppercase words from one answer in reverse order.
- A live result count reports how many questions remain. Filter, then clear the field and verify focus returns and all questions reappear.
- A search with no match offers a direct call to Shah. Search for a random code and inspect the telephone link.
- Question numbers retain their original positions after filtering and display 10 correctly. Check the final entry before and after a search.
- Open answers have an inset rule for easier scanning. Open two different questions by keyboard and compare the highlighted answer.
- Without JavaScript, the new script-dependent controls are hidden while the full questions, address and booking links remain available. Disable scripts and reload the page.
