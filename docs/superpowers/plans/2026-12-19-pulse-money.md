# Pulse Money Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Pulse Money, an offline, no-account phone web app built around a "safe to spend today" number, as app three of the Pulse family, on a new versioned Pulse kit 1.0.0.

**Architecture:** Same structure as Pulse Rest (`nchain85-boop/pulse-rest`, cloned for reference): plain HTML/CSS/JS, no build step, classic scripts sharing one global scope. Shared UI lives in `js/kit/` + `css/kit.css` (Pulse kit 1.0.0, master copy). All money maths is in a pure UMD module `js/money.js` (global `ML`) unit-tested in Node. Views (`today.js`, `goals.js`, `trends.js`, `you.js`) render HTML strings; buttons declare `data-act` handled via `ACTIONS`.

**Tech Stack:** Vanilla JS (ES2020), CSS custom properties, `node:test` unit tests, Playwright (pre-installed, `require('playwright')`) + axe-core e2e, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-19-pulse-money-design.md`

## Global Constraints

- No backend, accounts, analytics, trackers or runtime third-party requests. Fonts (Outfit 500–800, Inter 400–600) self-hosted in `fonts/` (copy from pulse-rest).
- localStorage key `pulse-money.v1` with `v` field and `migrate()`. Never read or write `pulse.v1` or `pulse-rest.v1`.
- Service worker caches `pulse-money-<n>`; it deletes only caches starting with `pulse-money-`.
- Money stored as integer pence. Display via `Intl.NumberFormat('en-GB',{style:'currency',currency})`; currency `GBP` (default) | `EUR` | `USD`.
- Payday rule: `{type:'date',day:1..31}` (clamped to month end, then moved back to Friday if Sat/Sun) or `{type:'last'}` (last Mon–Fri of month). Bank holidays ignored.
- Pay period = payday (inclusive) to day before next payday.
- Accent: calm green, AA contrast on `--card` light and dark. Overspend never uses red; `--danger` only for destructive buttons.
- Promise line, exact: "Private by design. Your data never leaves your phone."
- You shows "Part of the Pulse family" with links to https://nchain85-boop.github.io/pulse-fitness/ and https://nchain85-boop.github.io/pulse-rest/.
- Help links (exact): MoneyHelper https://www.moneyhelper.org.uk/, StepChange https://www.stepchange.org/, Citizens Advice https://www.citizensadvice.org.uk/debt-and-money/.
- Share images show streak and "% of days on plan" only; amounts only if the person ticks "Show amounts".
- Kind copy: broken streak "Fresh start today"; overspent day "£X over today. Tomorrow's amount adjusts, no harm done."
- axe-core: no serious/critical violations on every tab and main sheet, light and dark.
- Bump `?v=` in `index.html` and `sw.js` and the cache number together whenever CSS/JS change.

## Review Focus

- **Awkward paydays.** Day 31 in February → Fri 27 Feb 2026 (28th is Sat); day 15 on a Sunday → Friday 13th; "last working day" of Jan 2027 → Fri 29 Jan; period from 2026-12-31 crosses into January. Pinned in Task 1.
- **Logging a spend dated in the previous period or before install.** It is saved and shown in history but does not change this period's numbers; past days' allowances never change. Pinned in Task 1.
- **Changing pay or bills mid-period.** Today's allowance recalculates once, past days keep their snapshot, and the streak for past days doesn't change. Pinned in Tasks 1 and 7.
- **Typing amounts.** "4.5", "4,50", "£4", "0", "-3", "abc" and anything over £1,000,000: valid ones parse to pence (450, 450, 400), the rest are refused with a hint and nothing is saved. Pinned in Tasks 1 and 4.
- **Restoring the wrong file.** A Pulse or Pulse Rest backup, or junk text, is refused with a clear message and data is untouched. Pinned in Task 7.

---

### Task 0: Pulse kit 1.0.0 and app shell

**Files:**
- Create: `js/kit/core.js`, `js/kit/ux.js`, `js/kit/fx.js`, `css/kit.css`, `js/kit/README.md` (start from pulse-rest copies), `index.html`, `manifest.webmanifest`, `sw.js`, `.nojekyll`, `package.json`, `README.md`, `css/app.css`, `fonts/*`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/maskable-512.png`, `js/app.js`
- Test: `tests/e2e/helpers.js` (from pulse-rest; key `pulse-money.v1`), `tests/e2e/shell.test.js`

**Interfaces:**
- Produces (kit): `$ $$ esc pad dkey parseKey addDays uid vib icon ACTIONS openSheet closeSheet tryCloseSheet markDirty showLayer hideLayer focusLayer toast ask countUp burst confetti overlay`; generic `streakFlare(n,{icon,title,line})` and `badgeFlip(b,{icon})` (no "nights"/moon text in kit); `KIT_VERSION='1.0.0'`; `kitBackup(appId,state,filename)` → downloads JSON `{app:appId,...state}`; `kitReadBackup(text,appId)` → parsed object or throws `Error('wrong-app'|'bad-file')`. Add icons `coin`, `pot`, `chart`, `user`, `wallet` to `icon`.
- Produces (app): `go(tab)`, `render()`; tabs `today | goals | trends | you` in `#v-today #v-goals #v-trends #v-you`; views supply `rToday rGoals rTrends rYou`.
- Kit README states: version, host must provide `#sheet #sheetBg #ob #toast #toastT #toastU #fx`, global `S.settings.haptics`, theme tokens `--hot --hot2 --hotd --hott --card --well --ink --mute --line --soft --danger`.

- [ ] **Step 1: Write failing tests** in `shell.test.js`: `loads with no errors and no outside requests`; `four tabs switch views` (titles Today/Goals/Trends/You); `works offline after first visit`; `only clears its own caches` (create `pulse-rest-1` and `pulse-v6` in page, activate worker, both remain); `kit version is 1.0.0` (`KIT_VERSION`).
- [ ] **Step 2:** `node --test tests/e2e/shell.test.js` → FAIL (no index.html).
- [ ] **Step 3:** Build shell from pulse-rest structure. Manifest name "Pulse Money", short_name "Money", theme colour = green. `CACHE='pulse-money-1'`, `?v=1`. Make kit app-neutral and add backup helpers (move logic out of Rest's `you.js`).
- [ ] **Step 4:** Test → PASS.
- [ ] **Step 5:** Commit `Pulse kit 1.0.0 and app shell`.

### Task 1: Money engine (`js/money.js`, global `ML`)

**Files:** Create `js/money.js` (UMD like pulse-rest `js/rest.js`). Test `tests/money.test.js`.

**Interfaces (all pure; `state` = saved shape from Task 2; day keys `YYYY-MM-DD`):**
- `parseAmount(str) -> pence|null` (accepts `.` or `,` decimal, optional `£€$`, >0 and ≤100000000)
- `fmt(pence,currency='GBP') -> string`
- `paydayIn(year,month0,rule) -> dayKey`
- `periodFor(dayKey,rule) -> {start,end,next,days}` (`end` inclusive, `next` = next payday)
- `billsDue(bills,fromKey,toKey) -> [{bill,due}]` (bill `{id,name,amount,day,cat}`; due day clamped to month end, no weekend shift)
- `periodPot(state,period) -> pence`: if `state.first && period.start<=state.first.date` → `state.first.balance - sum(billsDue(first.date..period.end))`; else `pay + income in period - sum(billsDue(period)) - savePlan`
- `leftBefore(state,dayKey) -> pence` = pot − spends in period before day − non-auto goal moves (in minus out) in period before day
- `dayInfo(state,dayKey) -> {allow,spent,moved,left,over,daysLeft,period,overPeriod}`; `allow = state.allow[dayKey] ?? floor(max(0,leftBefore)/daysLeft)`; `left = max(0,allow-spent-moved)`; `over = max(0,spent+moved-allow)`; `overPeriod = leftBefore - spent - moved < 0`
- `streak(state,todayKey) -> {cur,todayDone,freezeUsed,paused}`: day counts if `spent+moved<=allow` and (a spend logged that day or `state.confirmed[day]`); overPeriod days are skipped (paused); one freeze per Mon–Sun week for a single failed/missed day between counted days; today not yet done doesn't break it
- `recap(state,period) -> {spent,plan,topCat,saved,daysOnPlan,days}`
- `byCategory(state,period) -> [{cat,amount}]` sorted desc
- `patterns(state,todayKey) -> string[]` (empty below 21 days of data)
- `BADGES` (ids `week`, `month30`, `nospend`, `goal`, `log10`, `recap`, `backup`), `newBadges(state,todayKey) -> id[]`

- [ ] **Step 1: Write failing tests** (exact values):
  - `parseAmount`: `'4.5'→450`, `'4,50'→450`, `'£4'→400`, `'0'`,`'-3'`,`'abc'`,`'1000001'`→`null`.
  - `paydayIn`: `(2026,1,{type:'date',day:31})→'2026-02-27'`; `(2026,10,{type:'date',day:15})→'2026-11-13'`; `(2027,0,{type:'last'})→'2027-01-29'`.
  - `periodFor('2026-12-19',{type:'date',day:25})` → `{start:'2026-11-25',end:'2026-12-24',next:'2026-12-25',days:30}` (bank holidays ignored).
  - `periodFor('2027-01-02',{type:'last'})` → `start:'2026-12-31'`.
  - `dayInfo` with pay 200000, savePlan 20000, bills [100000 on day 1], no spends, period of 30 days, first day → `allow` 2666; after spending 1000 that day `left` 1666; next day allow = floor((80000-1000)/29) = 2724 (rollover).
  - First period: `first={date:'2026-12-19',balance:50000}`, rule day 25, bill 2000 on day 22 → pot 48000, `daysLeft` on 12-19 is 6 → allow 8000.
  - Late spend dated before period start leaves `dayInfo(today)` unchanged; snapshot `state.allow[k]` wins over recalculation.
  - Auto savings move (`auto:true`) is not subtracted twice.
  - `overPeriod` true and streak `paused` when spends exceed pot; streak not broken by those days.
  - `streak`: 5 counted days → 5; a day with no spend and no confirm breaks it unless freeze; freeze used once per week.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement `js/money.js`. Dates via local `Date` with day keys only (no times) to avoid DST issues.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `money engine`.

### Task 2: Saved data, migration, sample data (`js/store.js`)

**Interfaces:**
- State: `{v:1,demo,onboarded,settings:{pay,payRule,savePlan,saveGoal,currency,theme,haptics,cats},first:{date,balance}|null,bills:[],spends:[{id,t,day,amount,cat,note}],income:[{id,day,amount,note}],goals:[{id,name,target,date,emoji,moves:[{id,day,amount,auto}]}],allow:{},confirmed:{},badges:[],lastBackup,backupNag,supportShown,savedPeriods:[]}`
- Produces: `KEY`, `fresh()`, `migrate(o)` (validates every field like pulse-rest `store.js`), `S`, `save()`, `seedDemo()` (6 weeks, seeded random, 2 goals, 5 bills), `startFresh()`, `ensureToday()` (writes `S.allow[today]` snapshot if missing; applies the savings plan once per new period, recording `savedPeriods`), `invalidateToday()` (deletes today's snapshot; called on pay/bill/plan/income change), `renderDemo()`.
- Default cats: groceries 🛒, eating out 🍽️, transport 🚌, shopping 🛍️, fun 🎉, health 💊, home 🏠, other ✨.

- [ ] **Step 1: Failing tests** `tests/e2e/store.test.js`: first run shows sample banner and a ring; junk/partial saved data loads without errors and keeps valid spends; `ensureToday` applied twice adds the savings move once.
- [ ] **Step 2–4:** Run → FAIL; implement; run → PASS.
- [ ] **Step 5:** Commit `saved data and sample data`.

### Task 3: Onboarding (`js/onboarding.js`)

Steps per spec §6: welcome + promise → take-home pay → payday rule → bills (quick-add chips with amount + day, skippable) → "How much money do you have right now, to last until payday?" (prefilled `round(pay*daysLeft/periodDays)`; shows "so about £X to spend until {payday}" after subtracting bills still due) → optional monthly saving + goal name → result "You can spend about £X a day until payday on {date}" with breakdown. Sets `S.first`, `onboarded`, clears demo.

- [ ] **Step 1: Failing tests** `tests/e2e/onboarding.test.js`: full run with pay £2000, day 25, one bill, balance £500 lands on Today showing the engine's allow for that clock (use `page.clock.setFixedTime('2026-12-19T10:00')`); Back keeps entered values; invalid pay is refused with a hint.
- [ ] **Steps 2–5:** FAIL → implement → PASS → commit `onboarding`.

### Task 4: Today (`js/today.js`)

Ring (`left`/`allow`, rolling number, text label for screen readers), days to payday, streak in header, "how is this worked out?" sheet (pot lines, spent, moved, ÷ days), **+ Spend** sheet (number pad → category chip saves; optional note/date), **Add income** sheet, **No spends today** (only when nothing logged), spend list with edit/delete + undo toast, bills next 7 days, goals strip, "Put today's £X in a goal" after 18:00 when `left>0`, overspent-day line, overspent-period "back on track" card, support card once per period (`S.supportShown=period.start`), payday recap card on payday, streak/badge overlays.

- [ ] **Step 1: Failing tests** `tests/e2e/today.test.js`: two taps (amount, category) save a spend and the ring drops by that amount; invalid amounts refused (Review Focus values); delete + undo restores; no-spend tap counts today in streak; leftover button moves `left` into a goal and ring shows £0 without "over" copy; overspending the period shows the support card once and the help links; no element uses the danger colour on overspend.
- [ ] **Steps 2–5:** FAIL → implement → PASS → commit `today`.

### Task 5: Goals (`js/goals.js`)

Pot cards with ring, add/take out (bounded by today's `left` + period left for add; by pot balance for take out), history, create/edit/delete pot (confirm), "£X a week gets you there" when dated, celebration + `goal` badge on reaching target.

- [ ] **Steps:** failing tests `tests/e2e/goals.test.js` (create, add, take out returns money to today, reach target triggers overlay) → implement → PASS → commit `goals`.

### Task 6: Trends and payday recap (`js/trends.js`)

Category bars with last-period marker, daily spending vs allowance chart (inline SVG), patterns, recap card + share image (canvas 1080×1350 PNG via `navigator.share` or download; amounts only with "Show amounts" ticked). Read the `dataviz` skill before the charts.

- [ ] **Steps:** failing tests `tests/e2e/trends.test.js` (empty states with 0 and 1 days; sample data shows categories; share image without amounts by default — inspect canvas text calls via a spy) → implement → PASS → commit `trends and recap`.

### Task 7: You (`js/you.js`)

Pay/payday, bills CRUD, savings plan, categories, currency, theme, badges, backup/restore (kit helpers, `app:'pulse-money'`), "Help with money worries", about/privacy, family links, Start fresh. Changes to pay/bills/plan call `invalidateToday()`.

- [ ] **Steps:** failing tests `tests/e2e/you.test.js` (edit pay changes today's allow but not yesterday's snapshot; restore Pulse and Rest backups refused with message, data untouched; round-trip backup restores identical state; currency switch shows €) → implement → PASS → commit `you`.

### Task 8: Accessibility, share preview, README, go-live

- [ ] `tests/e2e/a11y.test.js`: axe on each tab, spend sheet, onboarding, in light and dark → no serious/critical.
- [ ] OG/Twitter tags (absolute `https://nchain85-boop.github.io/pulse-money/` URLs) and `icons/og-image.jpg` 1200×630 <300 KB; copy also to `/mnt/project-files/pulse-share/pulse-money-og-image.jpg`.
- [ ] README (what it is, privacy, kit, tests, deploy).
- [ ] `npm run test:all` → all PASS. Commit; push per delivery rules in the spec.
