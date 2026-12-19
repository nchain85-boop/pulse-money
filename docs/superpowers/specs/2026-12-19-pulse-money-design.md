# Pulse Money — design

*2026-12-19 · agreed with Nigel through brainstorming · status: approved by Nigel 2026-12-19*

## 1. Intent and why

Pulse is becoming a **family of apps about taking care of yourself**: Body is Pulse (workouts and meals, live), Mind is Pulse Rest (sleep and mood, live), and Money is **Pulse Money** (this design). The apps are tied together by **branding and product trust**, not shared data: offline in the phone browser, no sign-up, data never leaves the phone. Someone who trusts one Pulse app should feel safe trying the next.

Pulse Money's job is to **take the worry out of day-to-day money**. It does that with one number, **"safe to spend today"**: how much the person can spend today and still cover their bills and plans until next payday. Like Pulse and Rest, it should give people a reason to open it every day, and it should feel encouraging, not like a spreadsheet or a telling-off. (Concept proposed by Claude, agreed by Nigel.)

## 2. Goals

- One clear daily number, **safe to spend today**, shown as a ring on Today.
- **Two-tap spend logging** (amount, category), so logging is faster than thinking about it.
- Spending less today **grows tomorrow's number** (underspend rolls forward), so restraint feels like a reward.
- **Bills** set up once and taken into account automatically; bills due soon shown on Today.
- **Savings goals** ("pots") with progress rings, and a one-tap "put today's leftover in a goal".
- **Trends**: where the money went this pay period by category, compared with the last one, in plain words.
- **Pulse-style motivation**: a streak for days within the daily amount, badges, and a **payday recap** card.
- Feels like a Pulse app: same polish, fluid and interactive, works offline, installable to the home screen.
- Built on a new, tidy, versioned **Pulse kit** that Pulse and Rest can adopt later (see Approaches).

## 3. Non-goals (v1)

- No bank connections, open banking, card or receipt scanning, or SMS parsing.
- No accounts, sync or backend. Data lives on the phone (localStorage).
- No investments, debts/loans tracking, credit scores, or tax.
- No shared or household budgets.
- No irregular-income planning mode. v1 assumes **fixed monthly pay**, plus a simple **"add income"** for extras (Nigel agreed). Weekly/4-weekly pay is a later idea.
- No push notifications (later, for the whole family).
- No changes to Pulse or Pulse Rest apart from what section 9 lists as follow-ups.
- Not financial advice.

## 4. Anti-goals (a failure even if it works)

- Shame or guilt: red "failure" screens, scolding copy, alarming overspend warnings. Overspending is shown calmly with a way forward.
- Any money data leaving the phone: no trackers, analytics, third-party scripts or remote fonts. Share images never show amounts unless the person turns that on.
- Logging that feels like bookkeeping (more than a few seconds for a normal spend).
- A number people can't trust: if the maths is confusing or jumps unexpectedly, the app has failed. The person must always be able to see *why* today's number is what it is.
- Ignoring someone in money trouble (see the support rule).

## 5. Brand and family rules

- Name: **Pulse Money**. Family name Pulse (Nigel's decision).
- Same look as Pulse and Rest: Outfit + Inter fonts self-hosted, cards, bottom tab bar, sheets, rings, rolling numbers, the same motion and "juice".
- Own accent colour: a **calm green** (Claude's proposal), in place of Pulse coral `#ff5a36` and Rest indigo `#5b4bd6`. Exact shades are the builder's call; must pass contrast in light and dark. Green is the accent, not a "good/bad" signal; overspend is never shown in alarm red.
- Promise line on onboarding and in settings: **"Private by design. Your data never leaves your phone."**
- "Part of the Pulse family" line in You, linking to Pulse and Pulse Rest.

## 6. What the person sees and does

Money is shown in the chosen currency (default **£**, en-GB formatting). Amounts are stored as whole pence (integers) to avoid rounding errors.

### Onboarding (first run)
1. Welcome with the promise line.
2. "What's your take-home pay each month?" (after tax).
3. "When are you paid?" Either **a date** (1–31; if it falls on a weekend, or past the end of a short month, pay arrives the working day before) or **the last working day of the month**. UK bank holidays are ignored in v1 (*my call*).
4. "What bills come out every month?" Quick-add chips for common ones (rent/mortgage, council tax, energy, phone, broadband, subscriptions, transport pass), each with amount and day of month. Can skip and add later.
5. "How much money do you have right now, to last until payday?" (Nigel's decision: ask what's left). The app subtracts bills still due before payday and shows "so about £X to spend until {payday}". This sets the first, partial period; normal monthly maths starts from the next payday. *(Asking for the balance and taking off remaining bills is my call: people know their balance, not their balance minus bills.)*
6. Optional: "Want to save a set amount each month?" (goes into goals; see rules).
7. Result: **"You can spend about £X a day until payday on {date}."** with a short "how we worked this out" breakdown. Accept, or go back and change.

### Today (home tab)

```
 Safe to spend today
        ╭─────────╮
        │  £23.40  │     12 days to payday
        ╰─────────╯     🔥 9-day streak
   of £31.00 · how is this worked out? ›

 [ + Spend ]   [ Add income ]

 ─ Today ─────────────────────
  Groceries   £6.10   Tesco
  Coffee      £1.50
        [ No spends today ]  (only shown when nothing logged)

 ─ Bills coming up ───────────
  Phone      £18   Tue 23rd
  Netflix    £11   Fri 26th

 ─ Goals ─────────────────────
  Holiday  ◔ £320 / £900
  [ Put today's £23.40 in a goal ]  (evening, if money left)
```

- **The ring** shows today's amount left out of today's allowance. Tapping "how is this worked out?" opens a plain breakdown: pay + extra income − bills − savings plan − spent so far − moved to goals = left for this period, ÷ days left.
- **+ Spend** opens a sheet: number pad first, then one tap on a category chip saves it (that's the two taps). Optional note and date (defaults to now; can log yesterday's). Rolling number update and a small celebratory touch.
- **Add income**: amount + note (gift, overtime, refund). Adds to this period.
- **No spends today**: one tap to confirm a no-spend day (counts for the streak; see rules).
- Tap any spend to edit or delete (undo toast after delete).
- **Bills coming up**: the next 7 days.
- **Goals** strip with progress and the leftover button in the evening (from about 6 pm) when money is left today.
- **Overspent today**: the ring shows £0 and a calm line, e.g. "£4.20 over today. Tomorrow's amount adjusts, no harm done." If the whole period is over, see the support rule.

### Goals tab
- Pots with name, target amount, optional target date, emoji/colour. Progress ring each.
- Add money (from this period's spare money) or take money out (goes back into this period). History list per pot.
- Reaching a target: celebration overlay, badge.
- If a target date is set, show "£X a week gets you there".

### Trends tab
- **This period by category**: horizontal bars, with last period's amount as a faint marker.
- **Daily spending** against the daily allowance line for the period.
- **Plain-language patterns** once there's enough data (builder sets thresholds, roughly 3+ weeks): e.g. "Eating out is up £34 on last month", "Weekends are your biggest spending days", "You've had 6 no-spend days this period".
- **Payday recap** card (also shown on Today on payday): spent vs plan, top category, saved into goals, streak; share image shows streak and "% of days on plan" only, never amounts unless the person opts in.

### You
- Pay and payday, bills list (add/edit/remove), monthly savings plan, categories, currency, theme, badges, backup and restore (file + copy text, same as Rest), "Help with money worries" (support links), about/privacy, Pulse family links.

## 7. Rules

- **Pay period**: from the most recent payday (inclusive) to the day before the next payday. Payday dates follow the onboarding rule (move to the previous working day on weekends; clamp to month end for 29–31).
- **Period pot** = monthly take-home pay + extra income added this period − bills falling due in this period − monthly savings plan. (Bills count whether or not they've left yet, so the number never drops on bill day.)
- **First (partial) period**: the period pot is the amount the person gave in onboarding step 5 minus bills still due before payday; no savings plan is taken. The "how is this worked out" breakdown says "You told us you had £X left on {date}". *(Nigel's decision.)*
- **Left this period** = period pot − spends this period − net money moved into goals this period.
- **Today's allowance** = (left this period, *before* today's spends and goal moves) ÷ days left in the period including today. Fixed for the day at the start of the day; recalculated the same day only if pay, bills, the savings plan or extra income change. **Today's left** = allowance − today's spends − today's goal moves. Never shown below £0 on the ring.
- **Rollover**: comes naturally from the formula; underspend raises tomorrow's allowance, overspend lowers it.
- **Monthly savings plan**: set aside at the start of each period and added to the chosen goal (or a default "Savings" pot) automatically on payday. *(My call: makes the saving feel real and visible.)*
- **Overspent period**: once "left this period" is below zero, the ring shows £0 and Today switches to a calm "back on track" view showing how much is over and that it resets on payday. The streak is **paused** for those days (they neither count nor break it), so nobody is stuck losing a streak for a week. *(My call.)*
- **Spends in past days** (logged late) change the past day's totals and the current numbers; the past day's allowance stays as it was.
- **Streak**: a day counts if its spends are within that day's allowance **and** the person logged at least one spend or tapped "No spends today" that day (so not opening the app doesn't count as a perfect day). One **streak freeze** per Monday–Sunday week, auto-used on a single missed or over day (same as Pulse/Rest). Kind copy when a streak breaks ("Fresh start today").
- **Badges** (consistency and care, never "spent the least"): first week on plan, 30 days on plan, first no-spend day, first goal reached, 10 spends logged, first payday recap, first backup.
- **Support rule (trust)**: if "left this period" goes below zero, Today shows a calm, dismissible card at most once per period: what happened, what the next days look like, and links to free, impartial help (UK: MoneyHelper, StepChange, Citizens Advice). The same links always live in You under "Help with money worries". Never blocks the app. Copy reviewed for tone.
- **Demo data**: first run shows sample data with a "Start fresh" banner, like Pulse and Rest, so Trends and Goals aren't empty.
- **Backup restore** validates every field (same approach as Rest's `migrate`), since files may come from anyone.

## 8. Constraints

- Plain HTML/CSS/JS, no build step, classic scripts sharing global scope, service worker for offline, web manifest for install. Same structure as Pulse Rest.
- Repo: `nchain85-boop/pulse-money` (public, created by Nigel; needs the Claude GitHub App) → `https://nchain85-boop.github.io/pulse-money/` via GitHub Pages.
- Storage key `pulse-money.v1` with a version field and migration from day one. Never touch `pulse.v1` or `pulse-rest.v1` (same github.io origin).
- Service worker caches named `pulse-money-N`; it only deletes caches starting with `pulse-money-`. (Pulse already only deletes `pulse-v*` and Rest only `pulse-rest-*`, so no changes needed there.)
- Money maths lives in a pure module (e.g. `js/money.js`, global `ML`) with unit tests: pay period boundaries (weekends, short months, last working day, December→January), allowance, rollover, overspend, late-logged spends, extra income, bills in period, savings plan, streak and freeze.
- Accessibility to the Pulse bar: axe-core checks in Playwright journeys, keyboard and screen-reader labels; the ring's amount readable as text.
- OG/Twitter share preview tags like Pulse and Rest.

## 9. Approaches considered

How Money shares code with Pulse and Rest:

1. **Copy again, like Rest.** Fastest, but three apps carry diverging copies; every fix made three times.
2. **One live shared kit loaded from the web by all apps.** One fix updates every app, but one mistake breaks all three at once, and cross-app caching makes offline fragile.
3. **A proper, versioned Pulse kit; each app keeps its own copy** — **chosen by Nigel.** Start from Rest's `js/kit/` and `css/kit.css`, make them app-neutral (no "nights" or moon wording; overlays such as the streak flare and badge flip take their icon and text as parameters), add backup/restore helpers, theme tokens via CSS variables (`--hot`, `--hot2`, …), self-hosted fonts, and a `kit/README.md` that states the version (`1.0.0`) and what the host page must provide (`#sheet`, `#sheetBg`, `#ob`, `#toast`, `#fx`, `ACTIONS`). Money is the first app on it, and **pulse-money's `js/kit/` + `css/kit.css` is the master copy** of the kit (*my call*: no fourth repo to maintain). Each past day's allowance is stored as a snapshot so it never changes later. Pulse and Rest are untouched in v1 and adopt the kit later, one at a time, each tested on its own (follow-up PRs, not part of this build).

### Delivery (*my calls*)
- Spec and plan committed under `docs/superpowers/` in pulse-money. If `main` is empty, v1 goes straight to `main` with Nigel's OK (as with Rest); after that, changes go through PRs.
- Nigel turns on GitHub Pages (Settings → Pages → main, root); the session can't.

## 10. Left to the builder

- Exact greens and dark-mode palette; app icon and share-card visuals in the Pulse style.
- Starter category list (about 8, e.g. groceries, eating out, transport, shopping, fun, health, home, other) and their colours/emoji.
- Number-pad sheet design and the small celebration on logging.
- Pattern thresholds and wording.
- Currency list (at least £, €, $), display only.
- Exactly which kit pieces move from Rest, and what stays app-specific.

## 11. Later (not v1)

Pulse and Rest adopt the kit; "Pulse Money" link added to Pulse and Rest; weekly/4-weekly pay and irregular income; reminders; UK bank holidays for payday; cross-app insights (opt-in, on-device).
