# Bug log

| # | Complaint(s) | Symptom (what people saw) | Root cause (file, function, why it was wrong) | Fix | Test that proves it |
| --- | --- | --- | --- | --- | --- |
| 1 | C1, C8 | Two customers could believe they had booked the same slot; tapping Confirm twice could also produce two references. | `src/holds.js`, `createHold()` and `confirmHold()`, checked and wrote in separate operations and confirmation did not consistently reuse an existing booking. The database had no uniqueness guard for a slot booking. | Serialize hold and confirm operations with SQLite transactions, return the existing booking on retries, and add unique booking indexes in `002_slot_integrity.sql`. | `test/holds.test.js`: "twenty people press Hold on the same slot at the same moment: exactly one wins"; "confirming twice returns the same booking (safe to retry)" |
| 2 | C2 | The Saturday 23:00 slot was missing even though the venue stays open until midnight. | `src/slots.js`, `openHours()`, always used the regular closing time and ignored the venue's `lateClose` schedule. | Use the late closing time on the configured weekdays. | `test/slots.test.js`: "VN-C1 on a Saturday also has the late 23:00 slot" |
| 3 | C3 | A Thursday 17:00 game received the off-peak price. | `src/pricing.js`, `priceFor()`, used `hour > 17`, leaving the 17:00 start hour off-peak. | Apply peak pricing starting at 17:00. | `test/pricing.test.js`: "weekday box cricket: off-peak before 17:00, peak from 17:00" |
| 4 | C4 | Weekday/weekend prices changed depending on the test server's timezone. | `src/pricing.js`, `priceFor()`, derived the weekday with local-time `Date` methods, so a date could be interpreted as the previous day on a US server. | Determine the weekday using the timezone-independent IST helper. | `test/pricing.test.js`: "a Monday is not a weekend"; "Saturday adds Rs 200 to every slot" |
| 5 | C4 | The 3 December finals date did not receive its surcharge. | `src/pricing.js`, `priceFor()`, searched `special.dates` for a string, but the JSON entries are objects containing a `date` property. | Match the requested date against each entry's `date` field. | `test/pricing.test.js`: "a special date on a weekday adds Rs 200" |
| 6 | C5 | Valid Indian numbers with `+91`, `91`, or a leading `0` were rejected. | `src/phone.js`, `normalisePhone()`, only removed spaces and then required exactly ten digits. | Remove spaces and hyphens, normalize the supported country-code and trunk-prefix forms, then validate and store ten digits. | `test/holds.test.js`: "one phone number may hold at most 2 slots at a time, however it is written" |
| 7 | C6, C7, C8 | Expired holds continued to appear held or count against a customer's limit; a later confirmation could return the wrong error. | `src/slots.js`, `gridFor()`, and `src/holds.js`, `createHold()`/`confirmHold()`, did not consistently distinguish active, expired, and released holds. | Ignore expired holds in availability and hold-limit checks; preserve expiry so confirmation returns `HOLD_EXPIRED`. `003_allow_expired_holds.sql` removes the time-blind active-hold index. | `test/holds.test.js`: "when a hold expires, the slot is free again"; "confirming at or after expiry gives 410 HOLD_EXPIRED" |
| 8 | C9 | The page displayed paise as whole rupees, e.g. Rs 160,000 instead of Rs 1,600. | `public/format.js`, `formatRupees()`, formatted the paise integer directly without dividing by 100. | Convert paise to rupees and format with Indian digit grouping, showing paise only when nonzero. | `test/format.test.js`: "paise are shown as rupees"; "large amounts use Indian grouping"; "paise are shown only when they are not zero" |
| 9 | C10 | On a US server, slots that had started still appeared available and could be held. | `src/slots.js`, `slotStartMs()`, parsed the slot time in the server's local timezone instead of IST. | Convert the slot's IST date and hour with the timezone-independent `istMs()` helper. | `test/holds.test.js`: "a slot that has already started cannot be held"; `test/slots.test.js`: "slots that start in less than 60 minutes show as closed" |

## Migrations

`db/migrations/002_slot_integrity.sql` adds unique indexes enforcing at most one booking per slot and per hold. It also adds a unique index for active holds; `003_allow_expired_holds.sql` drops that index because it cannot account for hold expiry. A JavaScript availability check alone is not enough: two requests can both see a slot as free before either inserts. The transaction serializes hold creation, and the unique booking index is the final safeguard against duplicate bookings.

## Replay results

- Self-check day 2026-11-28: `fingerprint 43ce276db1`
- Proof day 2026-12-05: `fingerprint c81cc53bd3`

## One thing I learned

Timezones affect more than how a time is displayed: they can change which day a date belongs to and whether a slot has started. Database constraints and transactions are both needed to keep concurrent booking requests consistent.
