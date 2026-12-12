# Acquisition insights in the customer workspace

The dashboard uses only the consented observations already loaded for an administrator. A record describes the latest available account or guest browser context. Anonymous coverage generally ends after one day, with longer visibility for linked records and a fixed 30-day observation lifetime. Comparisons across dates describe retained samples. They cannot establish changes in traffic, keyword rankings, purchases or completed reservations.

Reproduce the calculation checks with `node --test scripts/test-acquisition.cjs`. The offline browser check uses `.next-review-browser/acquisition-preview.cjs` with synthetic fixtures and a mocked store. Its screenshots contain invented data. The interaction checks can also be repeated in an authorized test workspace.

- Keep source analysis independent of visitor searches and contact filters. Check that searching for a nonexistent contact leaves the headline counts unchanged.
- Limit source counts to loaded observations with analytics permission, excluding admin accounts and standalone historical order contacts. Check the first context fixture.
- Prevent identities, order history, booking counts and legacy activity counters from entering the analysis. Check the serialized synthetic snapshot for planted private values.
- Distinguish unavailable tracking data from a measured zero. Switch the mock store to unavailable and unconfigured and verify the source panel disappears while the register remains.
- Reject invalid and reversed timestamps, future observations and expired records. Check the malformed-time fixture and verify the exclusion counts.
- Separate a rolling 24-hour view from the current Amsterdam calendar day. Check the exact cutoff and midnight in the date-window test.
- Review seven calendar days or the full retained sample with an explicit warning about shorter anonymous coverage. Check the calendar strip and the loaded-at note in both languages.
- Switch between the first recorded source date and latest observed activity date. Check a browser first recorded 25 hours ago with activity in the last hour.
- Compare account and guest browser records without linking identities between them. Check the audience and language intersection fixture.
- Exclude possible automation by default and disclose its count. Check that the flagged synthetic record is absent from headline totals.
- Isolate reported interactions, unclassified signals and possible automation for diagnostic review. Check all signal selections against the mixed fixture.
- Distinguish tagged links from recognized Google referrers even when a campaign calls itself Google. Check the tagged newsletter and misleading hostname fixtures.
- Show Google’s share of the selected sample alongside the broader search count, with an explicit organic attribution limitation. Check that the search fixture counts two Google and three search contexts.
- Compare search engines and drill directly into an engine’s last observed public pages. Select Google in the engine ranking and verify the new grouping and filters.
- Contrast social networks independently from search and other referrals. Check the Instagram subdomain in the network ranking fixture.
- Review normalized external hosts as text without opening untrusted referral URLs. Check the browser fixture for the referral label and absence of external anchors.
- Separate campaign source, medium and campaign name for reviewing shared links. Check the three groupings against the tagged Christmas fixture.
- Flag partial campaign tags before comparing channels. Check that an invalid medium and a malformed campaign name leave an incomplete source record.
- Group low-frequency tags and referral hosts together, applying the privacy threshold again after filtering. Check the two-record, three-record and narrowed samples.
- Suppress identifier-like codes even when repeated. Check that a repeated campaign containing a long number produces a pooled label.
- Keep unknown origins separate from missing observations. Check a recorded context lacking a valid referrer alongside an account with no observation.
- Filter by the last observed homepage, menu, Christmas, booking or event section across localized routes. Check each group with the mixed-path fixture.
- Compare the languages of the latest public pages and inspect the channel composition of a chosen language. Check Russian and English paths against the locale fixture.
- Surface Christmas and reservation pages as separate last-page counts without assuming a funnel. Check the dashboard against synthetic orders and reservation counters unrelated to those paths.
- Offer review links only to recognized public pages. Check query strings, account, checkout, admin, hash and external paths against the rejection fixture.
- Display daily sample totals with the search subset and preserve dates with zero observations. Check the seven-day fixture across the autumn clock change.
- Narrow the results to one date while retaining surrounding days as context. Select a date using Space and restore all dates in the browser fixture.
- Rank channels, pages and sources by record volume, last reservation page, last Christmas page or reported interactions. Check each winning category in the ranking fixture.
- Give each breakdown its own attribute-coverage count and use all selected records as the percentage denominator. Check an empty referral breakdown and the complete channel breakdown.
- Move from a channel ranking directly to a last-page breakdown. Select Search and verify that the page links are scoped to that channel.
- Reveal additional ranked groups without truncating totals. Expand the eight initially visible public destinations to eleven in the browser test.
- Remove one filter without losing the remaining selection, including while the panel is collapsed. Remove the Google chip and verify the search channel remains.
- Restore the default observation window and filters without changing the existing visitor register. Apply several simultaneous filters and compare the reset summary with the original snapshot.
- Tailor next steps to the selected evidence, including Search Console comparison, campaign labeling, language and Christmas date checks. Review the search, campaign and seasonal selections.
- Keep the panel operable at narrow widths with a horizontally scrollable date strip, labeled counts and keyboard selection. Check the English and Dutch previews at 320, 390, 720 and 1180 pixels.
