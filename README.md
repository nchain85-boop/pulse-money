# Pulse Money

**Know what's safe to spend today.** Pulse Money is a free phone web app in the Pulse family ("taking care of yourself": Pulse Fitness for body, Pulse Rest for mind, Pulse Money for money). Tell it your take-home pay, payday and bills once; every day it shows one number, **safe to spend today**, that still covers your bills and saving until payday.

Live: https://nchain85-boop.github.io/pulse-money/

**Private by design. Your logs are stored only on this phone.** No bank login, no account, no tracking, no ads. Everything is stored in your browser (`localStorage`, key `pulse-money.v1`). Nothing you log is sent to a server; the only things that leave the phone are links you choose to open (such as a Google Calendar reminder). See the [Pulse privacy notice](https://nchain85-boop.github.io/pulse/privacy.html). Back up from the You tab, optionally locked with a passphrase.

## What it does

- **Today:** the safe-to-spend ring, two-tap spend logging (amount, then category), extra income, a "No spends today" tap, bills coming up, goals, and a "how is this worked out?" breakdown.
- **Goals:** savings pots with progress rings; a monthly saving can go in automatically on payday.
- **Trends:** spending by category against last month, day-by-day against your daily amount, plain-English patterns, and a payday recap with a share image (no amounts unless you choose).
- **You:** pay and payday, bills, categories, currency (changing it relabels amounts and warns first, since nothing is converted), theme, badges, backup and restore, and free money help for your country (MoneyHelper, StepChange, Citizens Advice in the UK).
- A spend saves once even on a double tap, and comes with an Undo.

How the number works: `(pay + extra income − bills − saving − spent so far − moved to goals) ÷ days left until payday`. Spend less today and tomorrow's amount grows. If you start mid-month, setup asks how much money you have now and takes off bills still to come.

## Code

Plain HTML, CSS and JavaScript, no build step. Classic scripts share one global scope, in this order: `js/kit/core.js`, `js/money.js`, `js/kit/ux.js`, `js/kit/fx.js`, `js/store.js`, `js/onboarding.js`, `js/today.js`, `js/goals.js`, `js/trends.js`, `js/you.js`, `js/app.js`.

- `js/money.js` (global `ML`): all money maths, pure and unit-tested (pay periods, weekend paydays, the daily amount, streaks, recap, patterns, badges).
- `js/kit/` and `css/kit.css`: **Pulse kit 1.0.0**. This repo holds the master copy; see `js/kit/README.md`.
- `sw.js`: offline cache `pulse-money-N`; it only ever deletes its own caches, because Pulse and Pulse Rest share the github.io site.

When you change CSS or JS, bump `?v=` in `index.html` and `sw.js` and the `CACHE` number together.

## Tests

```
npm install
npm test          # money engine unit tests
npm run test:e2e  # browser journeys and axe-core accessibility checks (Playwright)
npm run test:all
```

CI: `.github/workflows/test.yml` runs a syntax check, the unit tests and the browser tests on every pull request and push to `main`, and checks that the shared `family.js` is identical to the master copy in [nchain85-boop/pulse](https://github.com/nchain85-boop/pulse/blob/main/js/family.js). To stop a red build from deploying, make the **Tests** check required for `main` (Settings, Branches).

Design and plan: `docs/superpowers/specs/2026-12-19-pulse-money-design.md`, `docs/superpowers/plans/2026-12-19-pulse-money.md`.

Pulse Money helps you plan day-to-day spending. It isn't financial advice.
