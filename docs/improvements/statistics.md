# Order statistics

These checks use synthetic orders in the admin statistics workspace. Run `node --test scripts/test-statistics-dashboard.cjs scripts/test-admin-chart-ui.cjs` for the calculation and rendering fixtures. Run `node scripts/test-statistics-browser.cjs` with Chrome available and playwright-core on NODE_PATH for an offline preview with a simulated store. It never requests the private admin page. Manual checks below can also be repeated in an authorized test workspace.

- Label the order register as shared across brands and separate it from Taurus receipts and reservations. Check the source description in the English and Dutch previews.
- Freeze the calculation cutoff at the last successful data load. Check the fixture’s Amsterdam timestamp in a browser set to Los Angeles.
- Jump directly to yesterday or the last seven complete days. Run the calendar shortcut test over a New Year boundary.
- Add month-to-date and year-to-date selections. Verify both starts with the calendar shortcut test.
- Suppress results while dates are incomplete, reversed, impossible, pre-epoch or in the future. Run the invalid range test and clear one date in the preview.
- Compare an unfinished day through the same local time in the prior period. Run the spring time change test at the millisecond cutoff.
- Compare matching weekdays with the nearest non-overlapping window. Verify the 30-day selection shifts by 35 calendar days in the comparison test.
- Hide prior values and percentage changes when available records begin after the comparison starts. Choose year to date in the short-history preview.
- Count both repeated autumn hours and calendar days with only 23 hours. Run the two Amsterdam time change fixtures.
- Separate payment conflicts from valid totals and explain the customer grouping exception. Run the conflicting flags fixture with both paid and unpaid contradictions.
- Expose missing IDs, duplicate IDs, invalid timestamps, future dates and invalid amounts in a review panel. Run the malformed data fixture and expand the quality panel.
- Retain order totals even if item rows are invalid. Run the broken-line test and verify the source array stays unchanged.
- Compare both mean and median order value. Check the even and odd sample sizes and the empty selection fixture.
- Show paid order counts, paid share of booked value and the number of active dates. Compare the summary against the daily rows in the midnight fixture.
- Split outstanding company balances by invoice sent flag. Verify the two separate amounts in the cent totals test.
- Inspect booked, paid or outstanding company value with matching order counts. Switch the metric in the browser and run the trend series test.
- Group daily points into Monday-based weeks and calendar months while retaining partial edges. Run the week and month boundary fixture.
- Replace arbitrarily colored threshold points with separate labeled scales and solid and dashed lines. Review the trend screenshots at mobile and desktop widths.
- Keep the chart within the available width and limit the plotted window to 90 points. Select all time and daily grouping in the long-history browser fixture.
- Inspect chart values by clicking the plot or using the range control and arrow buttons. Verify Home and ArrowRight in the browser fixture.
- Jump to the highest selected value and return to the newest point. In the preview use both shortcuts and compare the selected readout.
- Drill into a chart interval and restore the original period in one action. Run the weekly drill-down browser check.
- Explore cumulative paid value over the entire loaded history with per-interval paid amounts. Run the cumulative series test and inspect the all-history panel.
- Compare average weekday demand using only completed dates within the observed history. Verify sample days and the exclusion of today in the grouping test.
- Rank order creation hours by volume or value. Check the Amsterdam midnight order in the hourly fixture and switch the ranking in the preview.
- Show order share and average ticket for delivery and pickup, retaining unexpected fulfillment codes separately. Check the channel breakdown in the midnight fixture.
- Filter the daily table to inactive days or dates with unpaid balances and sort by order count or value. Select the zero-order filter after the seven-day test.
- Export all filtered days with the paid split, average ticket and partial-day marker. Inspect the CSV header, row count and date filename in the browser test.
- Isolate Shah item sales inside mixed-brand orders without assigning other items to Shah. Run the mixed basket fixture and select Shah only in the preview.
- Show category shares and disclose when a missing saved category uses the current catalogue. Run the category fallback fixture.
- Rank products by distinct orders containing them, counting repeated lines in a basket once. Run the repeated-item fixture and check the latest recorded product name.
- Paginate matching items and export matching product quantities, order counts and gross values. Search for Naan in the preview and inspect the item CSV.
- Provide direct navigation between date controls, trends, item analysis, customers and till sales. Check the links at 320, 390, 720 and 1180 pixels in both languages.

## Interpretation

These statistics describe the loaded order snapshots. Paid flags refer to the current status by order creation date. Settlement dates, profit, restaurant attendance and marketing conversion cannot be inferred. Item values use recorded gross lines before basket-level adjustments. A missing day in the loaded history can represent either inactivity or incomplete coverage. The separate customer grouping view keeps its existing payment-flag rules. The isolated browser preview substitutes the store and external till panel, so live integrations require separate validation.
