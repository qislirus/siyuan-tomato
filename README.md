# Tomato (siyuan-tomato)

[简体中文](./README.zh-CN.md)

A pomodoro / focus timer for SiYuan Note. It lives in the left dock and offers **countdown** and **count-up** timers, records every focus session, writes focus records as **callouts** to today's daily note or a chosen document, and provides focus statistics.

| Idle · pick a duration | Focusing |
| :---: | :---: |
| ![Idle](docs/screenshots/panel-idle.png) | ![Focusing](docs/screenshots/panel-running.png) |

*(Screenshots show the Chinese UI.)*

## Features

### Focus timer

- **Countdown / count up**: the countdown finishes by itself at zero with a chime; the count-up timer works like a stopwatch. Pause, resume or finish at any time.
- **Quick durations**: one-click preset minute chips (15 / 25 / 45 / 60 by default); the default duration is adjustable between 1 and 600 minutes in settings. Switching the mode or picking a duration is remembered as the new default.
- **Task & linked note**: add an optional task label; when a session starts the currently open document is captured and linked, and can be opened from the panel or the history.
- **Hotkey**: `⌥⇧T` starts / pauses / resumes; "finish current session" can be bound in `Settings → Keymap`.
- **Persistent timer**: hiding the dock, switching tabs, reloading the plugin or restarting SiYuan doesn't stop the timer; a countdown that expired while closed is finalized when restored.

### Focus records

When a session ends, the record is appended as a **callout** to the daily note or the chosen document:

- **Write mode**: ask when finished (default) / write automatically / don't write (kept in history, write manually later).
- **Write target**: **today's daily note** (default; notebook selectable) or a **chosen document** (searchable document picker, e.g. a fixed "Focus log" document).
- **Record content**: the icon reflects the outcome — 🍅 countdown finished, ⚡ ended early, ⏱️ count up; the title line holds the focus date, time range and duration, and the body holds the task name.

```markdown
> [!TIP] 🍅 **Dec 23 14:05–14:30 · 25 min**
> **Write weekly report**
```

Failed writes show the reason in the history and can be retried.

![Focus records written to a document](docs/screenshots/records-doc.png)

### History

Grouped by date, showing the time range, duration, task and linked note of every session. From each row you can:

- insert a **block reference** to the record at the caret of the current note;
- open the record block, or open the linked note;
- **write / retry** a record that hasn't been written yet;
- **edit the title** — the record block already written to the daily note or document is updated in sync;
- **delete** the record (removes the plugin's data only; anything already written to the daily note or a document stays).

![History](docs/screenshots/history.png)

### Focus statistics

- **Overview**: today's and this week's focused minutes and session count, a last-7-days bar chart (today highlighted) that rolls over at midnight.
- **Details** (open "Details" at the top right of the Last 7 days chart):
  - **All-time focus**: total sessions, total time, daily average and the number of focus days;
  - **Focus time distribution**: switch between day / week / month / custom (up to 31 days) with a bar chart, and expand every session in the period;
  - **Focus by time of day**: a month view of when you focus across the day, with the peak slot highlighted.

![Details](docs/screenshots/stats.png)

### Record appearance

Callout records written to the daily note or a document can be styled with a **border style** and an **accent color**; changes apply immediately to records already written, with a live preview in settings:

| Border style | Look |
| --- | --- |
| Card (default) | Tinted rounded card with a thin border |
| Side bar | Tinted card with a thick accent bar on the left |
| Dashed | No fill, dashed rounded outline |
| Underline | No border or fill, just a thin line underneath |
| Minimal | Icon and text only |
| Native (theme default) | Leaves the callout to the current theme |

Accents: Tomato (default) / Amber / Teal / Blue / Violet / Theme primary, with light- and dark-theme shades.

![Settings](docs/screenshots/settings.png)

## Usage

1. Enable "Tomato" in `Settings → Marketplace → Downloaded` (or `Settings → Plugins`) and click the tomato icon at the bottom of the left dock.
2. Pick "Countdown" or "Count up", choose a quick duration, optionally type what you're focusing on, and click "Start focus".
3. When the session ends (or you click "Finish"), the record is written to the daily note or the chosen document according to settings.
4. To write records into a fixed document: open `Settings → Tomato`, set "Write to" to "Target document", then pick a document with the searchable picker.
5. Click "Details" at the top right of the Last 7 days chart for more statistics; the back arrow at the top left returns to the timer.

> Manually finishing a session shorter than 1 minute creates no record.

## Settings

| Setting | Description |
| --- | --- |
| Default mode | Countdown or count up when the timer is idle |
| Default countdown (minutes) | 1–600 |
| Quick durations (minutes) | Comma separated, e.g. `15, 25, 45, 60` |
| Finish sound | Plays a chime when a session ends |
| Write mode | Ask when finished / Write automatically / Don't write |
| Write to | Today's daily note / Target document |
| Target document | The document used when Write to is Target document; searchable and clearable |
| Record border style | Card / Side bar / Dashed / Underline / Minimal / Native (theme default) |
| Record accent | Tomato / Amber / Teal / Blue / Violet / Theme primary |
| Style preview | Live preview of the current border + accent combination |
| Daily note notebook | Follow SiYuan's daily-note notebook, or pick a specific notebook |

## Commands

| Command | Default hotkey |
| --- | --- |
| Tomato: start / pause / resume | `⌥⇧T` |
| Tomato: finish current session | none (assign one in `Settings → Keymap`) |

## Development

```bash
npm install
npm run dev        # watch-build into <workspace>/data/plugins/siyuan-tomato
npm run typecheck  # type check
npm run build      # build dist/ and package.zip
```

Copy `.env.example` to `.env` and set `VITE_SIYUAN_WORKSPACE_PATH` to your SiYuan workspace before developing; enable the plugin in `Settings → Plugins` and reload the UI. To release, bump `version` in `plugin.json` and push a `v*` tag — the GitHub Action creates a Release with `package.zip`.

## Data storage

Plugin data lives in `<workspace>/data/storage/petal/siyuan-tomato/` in three JSON files: `settings`, `timer` (the session in progress) and `records` (history). Delete a file to reset that part.

## Compatibility

SiYuan Note **3.8.8+**; desktop, desktop-window and browser desktop.

## License

MIT
