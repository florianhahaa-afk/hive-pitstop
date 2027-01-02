# HIVE · Pit Stop

**See who’s working without streaming anyone’s terminal.** A local dashboard for one to seven agents, scripts or jobs. Idle teammates gather in a lounge. When work starts, a bridge and a project office appear. Open an office to see the current step and recent changes.

[Deutsche Anleitung](ANLEITUNG.md) · [Set up with Hermes](#building-hive-agent) · [Local status format](#connect-your-own-tools) · [Privacy](#privacy)

![Two project offices connected to the central lounge, with five idle robots](docs/daf_tools-overview.png)

## Try it in a minute

1. On GitHub choose **Code → Download ZIP** and extract the whole folder.
2. Open **`index.html`** in a modern browser. Keep `app.js`, `extras.js`, `bar.js`, `gestures.js`, `style.css` and `art/` beside it. No build, account, model, install or network connection is needed for the demo.
3. Click **+** or **−** to change the number of offices. **All back** sends everyone to the lounge. **Subagent** shows a temporary helper room. **Pause** freezes speech, gestures and updates. Click a room or name for details, **Esc** to return, **DE** for German. The app respects reduced motion.

These are fictional examples. The buttons only change the demo; they never start or stop real processes.

| Between assignments | All seven at work |
| --- | --- |
| ![Seven robots in the lounge](docs/daf_tools-lounge.png) | ![Seven themed offices](docs/daf_tools-team.png) |

## What the room shows

- **Subagents get their own room.** They walk out of their parent's office, work beside it and leave when they are done. A row needs a `parent`, see [Snapshot contract](#snapshot-contract).
- **Blocked work keeps a room open.** With `blocked` above zero an office stays, even at `idle`, until a fresh snapshot reports zero. Missing data shows **NO DATA**, never "resolved".
- **Speech bubbles** repeat only the public labels: step, project and blocked count. Demo bubbles say "Demo".
- **Lamps and idle gestures** are decoration, short and staggered. They stop with **Pause**, in a hidden tab and with reduced motion.
- **The bar monitor plays music.** Click it, paste a YouTube link and press Play. Click the monitor again to shrink the player onto the wall while the song continues. Sound, volume and your links are remembered in this browser only. Nothing connects to YouTube before you press Play or Switch on; **Switch off** removes the player. YouTube refuses playback in pages opened directly from disk, so use the local server for music.

## Building HIVE Agent

Want someone to walk you through setup? This optional **Hermes Agent profile** asks one question at a time, checks the board, helps resolve errors and waits for you to confirm what you see. Choose the **offline demo**, **explicit Hermes reports**, or **a live feed from your own tool**. You can still use the viewer without Hermes.

With Hermes 1.1.0+ and Git installed, run these commands one at a time. Review the [profile instructions](SOUL.md) and [package contents](distribution.yaml) first. Confirm the installation, then choose your model in your own terminal. The chat uses your model provider; the viewer itself does not.

```sh
hermes profile install github.com/florianhahaa-afk/hive-pitstop
hermes -p building-hive-agent model
hermes -p building-hive-agent chat
```

Start with **“Set up HIVE with me.”** The profile includes the viewer. No second checkout, automatic worker creation or background monitoring. If already installed, start the chat again rather than forcing a reinstall.

**Already have Hermes and the extracted ZIP?** Open the folder in your existing Hermes session. Say: “Read SOUL.md in this folder and guide me through HIVE setup, one step at a time.” No new profile needed.

<details>
<summary>Live checks, restarting and stopping</summary>

Run these from the extracted folder or the profile path shown by `hermes profile show building-hive-agent`. Live mode requires Python 3.10+. Use `python3` or `py -3` if needed.

```sh
python building_hive.py doctor
python building_hive.py serve
```

Keep the terminal open. Open `http://127.0.0.1:8765/#live` on the same computer. In a second terminal in the same folder, try a public test label:

```sh
python building_hive.py report --member Builder qa Setup test
python building_hive.py check
```

Look for **LIVE** and the Builder office. Repeat the report with `idle` instead of `test` to return to the lounge. A report replaces `local/hive-report.json` completely; repeat `--member NAME ROOM PROJECT STEP` in the same command for up to seven members. **NO DATA after 30 seconds** means no new observation, not idle. Reports are explicit, not automatic tracking. The last file remains on disk.

For an existing writer add `--source "board.local.json"` (your own snapshot path) to **both** `serve` and `check` instead. Do not use `report` for that feed. Confirm an actual change from the writer in the browser. `doctor` uses a temporary test board; `check` compares local assets and the fresh snapshot with the running viewer, not the browser display. Stop with **Ctrl+C**; repeat the same `serve` command to restart.

</details>

## Connect your own tools

Optional. Use Python 3.10+ and a trusted personal computer. There are no pip dependencies. The viewer **does not discover agents**. Your tool writes a dedicated JSON file; a read-only server on the same computer displays it. The field names and values are independent of any agent framework.

In a terminal in the extracted folder:

```sh
python -c "from shutil import copyfile; copyfile('example.json', 'board.local.json')"
python server.py board.local.json
```

Use `python3` on systems where `python` is not available, or `py -3` on Windows. The copy command replaces `board.local.json`: use it only for the initial example. Open this address **in a new tab**:

```text
http://127.0.0.1:8765/#live
```

The badge switches to **LIVE**. Save the file with a different `step` to see an update. With no fresh write for 30 seconds the board clears to **NO DATA**. This is intentional. Save a valid snapshot again to recover. Stop the server with **Ctrl+C**. Opening the page without `#live` starts the offline demo; reload after changing modes.

### Snapshot contract

```json
[
  {"name":"daf_tools", "room":"code", "project":"Lunar Atlas", "step":"test"},
  {"name":"Kite", "room":"kanban", "project":"Mission Board", "step":"idle"}
]
```

- Write a complete UTF-8 array, 1–7 members plus subagents, at most 12 rows and 16 KiB, the four keys above in every row. See [example.json](example.json).
- `name`: unique ignoring case. Use stable aliases and order to keep seats consistent. `project`: a public display label. Both are 1–32 ASCII characters, starting with a letter or digit; letters, digits, spaces, `_` and `-` only, no trailing space.
- `room`: `code`, `research`, `lead`, `write`, `qa`, `kanban` or `vault`. These are visual themes, not connections to other apps.
- `step`: `idle` for the lounge; `read`, `plan`, `build`, `write`, `test`, `review`, `sort` or `link` for work.
- Optional `parent`: the `name` of a regular member. Marks a subagent. At `idle`, or once the row is gone, its room closes.
- Optional `blocked`: whole number 0–999 of blocked tasks. Keep sending it until the blocker is really gone.
- Optional `info`: keeps the office open and adds a day plan and figures to its detail view. `line` and `note` are text (up to 140 characters). `plan` holds up to 8 rows of `time` (`HH:MM`), `text` and `state` (`done`, `running`, `next`, `open`, `missed`, `failed`). `stats` and `top` hold up to 8 rows of `label` and `value`. All values are printable strings, up to 90 characters in rows.
- Use one writer. Replace the file atomically on changes and refresh it every 10 seconds **only while the source can confirm the state**. The browser polls roughly every two seconds. Invalid, stale or future-dated snapshots do not count as work. Times are local observation times, not task start times. The detail view keeps the last five observed step changes for the current project in memory.

![A detail view with a public project alias and a test step](docs/daf_tools-detail.png)

### Privacy

The demo uses bundled art and synthetic data. Live mode requests only this local server. The one exception is the optional music player: after you press Play, your browser loads `youtube-nocookie.com` and YouTube sees that request. No telemetry, notebooks, raw prompts, keystrokes or command output are collected. **Display labels are not a secret filter.** Never use real credentials, confidential titles or personal information as labels. Only supply a dedicated regular file you control, outside version control. Do not select logs or config files. The server has no local-user authentication. Do not forward the port or use it on an untrusted shared machine. Review your own screenshots before sharing them.

### Troubleshooting and tests

- **No pictures:** extract the ZIP first and check that `art/` sits next to `index.html`.
- **NO DATA:** check the file path, modification time, unique names and spelling of the four fields. Use the exact numeric address above, not a LAN address. If the port is occupied, do not stop an unfamiliar process.
- **Backend tests:** `python -m unittest -v` runs against temporary files and a temporary loopback port. To check the UI, switch from two offices to zero, then seven, open a room and press Esc. No other services are needed.
