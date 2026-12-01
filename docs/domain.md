# Domain

Everything here lives in `src/domain` and is covered by tests in the same
folder (`npm test`).

## Conventions

- **Money** is integer cents (`Cents`). `parseEuroInput` turns what a person
  types — "12", "12,5", "1.500", "1.234,56" — into cents, or `null` if it is
  not a positive amount. A dot before groups of three digits is a thousands
  separator, as in Spanish; "12.50" still reads as decimals. `formatEUR` formats for display.
- **Dates** are `YYYY-MM-DD` strings in the local calendar (`ISODate`). An
  expense happens on a day, not at an instant, so there are no time zones in
  the data. Fixed-width strings also compare and sort correctly as text.
- **Months** are `YYYY-MM` (`MonthKey`).

## Entities

| Entity         | Notes                                                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `Category`     | Name, Lucide icon, one of eight hues, and an optional monthly budget (0 = none).                                                    |
| `Expense`      | An amount on a day in a category. `subscriptionId` links a recorded subscription charge.                                            |
| `Subscription` | A recurring price with a cadence (weekly, monthly, yearly), a status (active, trial, cancelled) and the dates that drive reminders. |

The Zod schemas in `schemas.ts` are the source of the types. Anything that
crosses a boundary — a form, a JSON import, the seed — is parsed with them.

## Recurrence

A subscription keeps the day of the month it started on. A plan started on
the 31st charges on the 30th in 30-day months and on the 28th or 29th in
February, then returns to the 31st (`addMonths` with an anchor day).

`chargesBetween` projects **future** charges only, starting at
`nextChargeAt`. Charges that already happened are expenses, so projecting the
past would count them twice. Trials do not charge until `trialEndsAt` has
passed; cancelled subscriptions never charge.

`monthlyEquivalent` puts weekly and yearly prices on a monthly footing
(52/12 weeks a month) so they can sit in the same total.

## Rules the screens rely on

| Module            | What it decides                                                                                                                                                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spending.ts`     | Spend per category and month, budget progress, the month-end projection (shown only after day 7, when the pace means something).                                                                                           |
| `flags.ts`        | Filter flags: over budget, near the limit (≥ 85 %), renewing within 7 days, unused for 60 days.                                                                                                                            |
| `headline.ts`     | The single sentence under the home total, by urgency: ending trial, blown budget, renewal in 3 days, then what is left.                                                                                                    |
| `expenseDraft.ts` | Whether a typed expense can be saved: amount up to 100.000 €, a real date no later than today, a category that exists, merchant ≤ 60 and note ≤ 200 characters. Returns error codes per field; screens supply the wording. |
| `lifecycle.ts`    | Cancelling and restoring. A paid plan keeps working until the day before its next charge; a trial ends today.                                                                                                              |

## Coming next

Insight rules (`insights.ts`) and the _Ideal_ projection arrive in phase 6.
Each rule will be a pure function from the current state to a list of
suggestions with the saving they offer, so adding one is a new function and a
test, nothing else.
