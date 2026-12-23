# Tomato (siyuan-tomato)

[简体中文](./README.zh-CN.md)

A pomodoro / focus timer for SiYuan Note. It lives in the left dock and offers a **countdown** and a **count-up** timer, keeps track of every focus session, and can write focus records into your daily note or a **chosen document**, or insert them into any note as block-reference links.

## Features

- **Countdown & count up**: the countdown finishes by itself at zero with a chime; the count-up timer works like a stopwatch. Pause, resume and finish at any time.
- **Quick durations**: a row of preset minute chips (15 / 25 / 45 / 60 by default) for one-click switching, plus any default duration between 1 and 600 minutes.
- **Task name & linked note**: add an optional task label; when a session starts the currently open document is captured automatically and linked to the record — open it from the panel or the history.
- **Where focus records go**: when a session ends you can **ask / write automatically / don't write** (configurable). The record is appended as a **callout** to your daily note or a chosen document:
  - **Today's daily note** (default): appended to today's daily note, or to the daily note of the day the session belongs to;
  - **Target document**: appended to the end of the chosen document.
  Failed writes show the reason in the history and can be retried.
- **History**: grouped by date (time range, duration, task, linked note, and whether it has been written). From each row you can:
  - insert a **block-reference link** to the record at the caret of the current note;
  - open the record block;
  - write a record that hasn't been written yet ("Write to daily note / Write to document"), or retry a failed write;
  - edit the session title: the record block already written to the daily note / document is updated via the kernel API;
  - delete the record (asks for confirmation first; only the plugin's stats are removed — anything already written to the daily note or a document stays).
- **Focus stats**: today's / this week's focused minutes and session count, a last-7-days bar chart (today highlighted) that rolls over automatically at midnight.
- **Detailed stats**: open "Details" at the top right of the Last 7 days chart:
  - **All-time focus**: total sessions, total time, daily average (per focus day) and the number of focus days;
  - **Focus time distribution**: switch between `Day / Week / Month / Custom` (navigate periods; custom ranges up to 31 days) with a bar chart — the day view shows twelve 2-hour time slots, week / month / custom show one bar per day. A summary line shows sessions and time, and "View focus records" expands every session in the period;
  - **Focus by time of day**: a month view of when you focus across the day (2-hour slots), with the peak slot highlighted.
- **Settings**: default mode, default countdown, quick durations, finish sound, write mode, write target, target document (searchable document picker), record border style and record accent (see below), daily-note notebook.
- **Persistent timer**: hiding the dock or switching tabs doesn't stop the timer; reloading the plugin or restarting SiYuan restores it; a countdown that expired while closed is finalized when it is restored.
- **Commands & hotkey**: start / pause / resume (default `⌥⇧T`) and "finish current session".
- **UI**: uses only SiYuan theme variables plus a single tomato accent, adapts to light and dark themes, respects reduced-motion, and is keyboard accessible with aria labels.

## What a record looks like

Records are appended to the daily note (or the target document) as a **callout**:

```markdown
> [!TIP] 🍅 **Dec 23 14:05–14:30 · 25 min**
> **写周报**
```

- The icon reflects the outcome: 🍅 countdown finished, ⚡ ended early, ⏱️ count up (ended-early / count-up sessions also get `（提前结束）` / `（正向计时）` after the duration);
- The title line starts with the focus date (month and day, no year, attributed by end time and localized), then the bold time range and duration; the body bolds the task name, or shows `（未填写任务）` when no task was entered;
- No block reference to the linked note is attached; the linked note is still stored and can be opened from the history.

### Record appearance (mix and match)

Record callouts carry a block-attribute marker, so the plugin can restyle them. In settings you can combine a **border style** with an **accent color**; changes apply immediately to records already written to your daily note or documents, and the settings dialog shows a live preview:

| Border style | Look |
| --- | --- |
| Card (default) | Tinted rounded card with a thin border; the border deepens on hover |
| Side bar | Tinted card with a thick accent bar on the left |
| Dashed | No fill, dashed rounded outline |
| Underline | No border or fill, just a thin line underneath |
| Minimal | No border or fill — icon and text only |
| Native (theme default) | Leaves the callout to the current theme |

Accents: Tomato (default) / Amber / Teal / Blue / Violet / Theme primary, each with a light-theme and a dark-theme shade. The accent colors the icon, the title and the border line.

"Insert into current note" in the history inserts a block reference `((recordBlockId "🍅 …"))` at the caret of the active editor.

## Usage

1. Enable "Tomato / 番茄钟" in `Settings → Marketplace → Downloaded` (or `Settings → Plugins`).
2. Click the tomato icon at the bottom of the left dock to open the panel.
3. Pick "Countdown" or "Count up" (only while idle); in countdown mode choose a quick duration chip or use the default duration from settings.
4. Optionally type what you're focusing on.
5. Click "Start focus" (or press Enter in the task field).
6. Click "Finish" or let the countdown reach zero. By default a confirm dialog asks whether to write the record (the write target is configurable in settings).
7. In the history, use the insert button to put a block reference into the current note, the pencil icon to edit the session title, or "Write to daily note / Write to document" to add it later; the trash icon deletes that record.
8. To write records into a fixed document, open `Settings → Tomato`, set "Write to" to "Target document", then pick the target document with the searchable picker.
9. For more detail, click "Details" at the top right of the Last 7 days chart; the back arrow at the top left returns to the timer.

> Switching the mode or picking a duration in the panel is remembered as the default for next time.
> Manually finishing a session shorter than 1 minute shows "Under a minute — not recorded" and creates no record.

## Settings

| Setting | Description |
| --- | --- |
| Default mode | Countdown or count up when the timer is idle |
| Default countdown (minutes) | 1–600 minutes |
| Quick durations (minutes) | Comma separated, e.g. `15, 25, 45, 60` |
| Finish sound | Plays a short WebAudio chime when a session ends (no audio files) |
| Write mode | `Ask when finished` (default) / `Write automatically` / `Don't write (kept in history, write manually)` |
| Write to | `Today's daily note` (default) / `Target document` |
| Target document | The document used when Write to is Target document; click to search by title and pick one, or clear it |
| Record border style | `Card` (default) / `Side bar` / `Dashed` / `Underline` / `Minimal` / `Native (theme default)` for callouts written to a daily note or document |
| Record accent | `Tomato` (default) / `Amber` / `Teal` / `Blue` / `Violet` / `Theme primary` — the callout's accent color |
| Style preview | Live preview of the current border + accent combination |
| Daily note notebook | `Auto`: follow the daily-note notebook chosen in SiYuan; or pick a specific notebook |

## Commands

| Command | Default hotkey |
| --- | --- |
| Tomato: start / pause / resume | `⌥⇧T` |
| Tomato: finish current session | none (assign one in `Settings → Keymap`) |

## Install

### Manual (development)

1. Install dependencies: `npm install` (or `pnpm i`).
2. Copy `.env.example` to `.env` and set `VITE_SIYUAN_WORKSPACE_PATH` to your SiYuan workspace.
3. Run `npm run dev`; the plugin is watched and built into `<workspace>/data/plugins/siyuan-tomato`.
4. In SiYuan open `Settings → Plugins`, enable "Tomato", then reload the UI or restart SiYuan.
5. Click the tomato icon at the bottom of the left dock.

### Build a release package

```bash
npm run typecheck   # Vue / TypeScript type check
npm run build       # build dist/ and package.zip
```

`dist/` contains `index.js`, `index.css`, `plugin.json`, `i18n/`, `asset/`, `icon.png`, `preview.png` and the READMEs. To publish: bump `version` in `plugin.json` and push a `v*` tag (the GitHub Action creates a Release with `package.zip`), or create a Release manually and upload `package.zip`.

## Data storage

Plugin data lives in `<workspace>/data/storage/petal/siyuan-tomato/` in three files: `settings`, `timer` (the session in progress) and `records` (history). They are plain JSON; delete a file to reset that part.

## Compatibility

- SiYuan Note **3.8.8+** (requires plugin APIs such as `getActiveEditor` / `insertContent`).
- Frontends: desktop, desktop-window, browser desktop.

## License

MIT
