# Search, photos and navigation

Run `node --test scripts/test-photo-seo.cjs` offline to reproduce the checks. The tests use static photographs and synthetic dishes. Search impressions and reservations require separate measurement after publication.

- Home links preview the dining room and its teal banquette year-round. Check each locale’s home preview against the first interior gallery picture.
- Menu links preview the food served at the table. Check the image URL against the kitchen JPEG delivered by the menu.
- Reservation links show window booths in daylight. Check the preview and translated caption against the dining photograph.
- Social previews carry accurate dimensions and media types for the selected photograph. Check all 16 core and legal previews with Sharp.
- Twitter cards include translated image descriptions, including the Christmas preview. Check that the Twitter and Open Graph alternatives match in every locale.
- The homepage dining photograph now describes the basket of naan, salad and tall orange drink. Compare the three translations with the dining JPEG.
- The food inset describes the hand reaching for rice so readers can distinguish it from the wider dining photograph. Compare the kitchen JPEG with each language’s alternative text.
- The bar photograph describes the hanging glasses and gold-coloured shelving. Compare each description with the bar photograph.
- The gallery distinguishes the pink chairs by the window from the booths and the teal banquette. Compare those photographs with their translated captions and alternatives.
- The restaurant’s structured data now references three current, captioned photographs. Check the three distinct image IDs, URLs, captions and dimensions in the restaurant graph.
- Each translated website identifies Shah Restaurant as its subject. Check that the website’s about link resolves to the same restaurant ID as its offers.
- The restaurant’s map link opens the listed coordinates. Check that its query exactly matches the latitude and longitude in the graph.
- Each restaurant record links directly to the correct booking language. Check the reservation URL against both the locale table and the reservation action.
- The restaurant and the visible menu now share a localized menu identity. Check the menu ID and URL against the restaurant’s hasMenu reference.
- Menu sections use the translated category names displayed to guests. Render the sample bread section in Dutch, English and Russian and compare its label and language code.
- Structured dishes link to the menu’s existing dish selection. Round-trip a synthetic ID with punctuation and Cyrillic characters through the localized URL.
- Menu offers identify Shah as the seller while retaining the visible euro price. Check the seller ID and the two-decimal price on a synthetic dish.
- Dish data includes permanent public image references and omits embedded, signed or private links. Run the synthetic URL acceptance and rejection cases.
- Menu data excludes duplicate or incomplete entries and keeps valid sections in input order. Render mixed valid and malformed dishes and check section and item counts.
- The image sitemap includes edited food and bar photos on the home pages and the kitchen photo on each menu. Check 14 home image URLs in season and 11 after the festive cutoff, plus one per menu.
- The gallery sitemap now covers all 19 built-in images using the delivered fallback files. Check uniqueness and local file existence for both gallery languages.
- Breadcrumbs use an ordered list, a visible keyboard focus outline and wrapping labels on narrow screens. Check the rendered two-step trail against each localized canonical URL, then tab through the home link at mobile width.
