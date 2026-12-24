# Workspace notes

What Ruixin's Herdr workspace is, where each piece lives, and what is still open.
Written on 2026-11-18 as the hand-off from the session that built it.

## Read first

- `~/.config/herdr-app/AGENTS.md` is Herdr's own guide for agents: layouts, mods, commands.
- All of Ruixin's Claude Code sessions run inside the Herdr desktop app. "The panel",
  "the sidebar", "the sprite", "the mountain" always mean Herdr, never the Claude Code terminal.
- This folder (`~/workspace-backup`) is a local git repository. `sh backup.sh` copies the
  live files here, commits and pushes to the private GitHub repo `ruixin-tang/herdr-layout`
  (since 20 November 2026; pushing here never needs asking). A Stop hook in
  `.claude/settings.json` runs it after every turn of a Claude Code session started in this folder; `sh backup.sh restore` copies them back. Herdr runs the
  backup once a day (from the forest sprite). Commits here are automatic and unsigned by
  design; there is no remote. Edit the live files, then run `sh backup.sh`.

## Where things live

Live Herdr files are under `~/.config/herdr-app/`:

| Piece | Live path | What it does |
|---|---|---|
| Layout | `layouts/over9k.json` | Third-party over9k layout, edited. Left sidebar, terminal column with the mountain on top, right panel. |
| Themes | `themes/sheikah*.json` | Zelda look in four variants; the forest sprite switches them by the hour (06:00 dawn, 10:00 day, 14:30 dusk, 17:15 night). |
| `mods/my-work` | right panel, top | Tickets, PRs and Recap tabs. Sections by whose move it is. Trail line per row (PR, CI, comments to answer, branch, live state, agent). Pick-up starts an agent. |
| `mods/support-duty` | right panel | Only shown on a support duty day (since 23 November 2026): the forest sprite hides and shows the block from the calendar's duty flag, because a hidden block does not run; `herdr-app do layout.show '{"id":"support-duty"}'` brings it back by hand. Foldable; links for Sentry triage, dev support, release testing (starts an agent on the `release-testing` skill of the floryn-support-duties plugin, 0.9.0 since 18 November 2026) and its run sheet (the list of all releases), Sentry, checklist. "today" badge from the Dev-support calendar. Under the links the Platform and AIS apart, each with a row for staging and one for production (`deploys.js`, since 19 November 2026): the deployed sha, the state of CircleCI's `build-and-deploy` since the branch's last push, how many commits wait, on staging the newest release issue (the one labelled `staging`) with its ticked boxes, e.g. "#24533 5/15" (a click opens it), and a Deploy button that opens `bin/deploy <env>` in a tab of that repo's space (`~/floryn` or `~/ais`) (the script shows the commits and asks before pushing; the mod itself only reads GitHub through `gh`). On a duty day, or while the block is open, it asks GitHub every 2 minutes (every 20 seconds while a deploy runs) and posts a toast with a sound when a deploy ends: "time to test" for staging, "time to post the deploy messages" for production. A running deploy shows in the folded header. A click on a row opens the job on CircleCI. |
| `mods/weather` | right panel | Den Bosch and Eindhoven. Rain from Buienradar's radar (2 hours, 5-minute bars), temperature from Open-Meteo. Marks the current network as home; shares `my-work.place` and `weather.sky`. |
| `mods/trains` | right panel | NS trains home from Den Bosch, disruptions on the route, one-day other destination, journeys for calendar appointments. Shows 15:00 to 18:30, not at home. Key in `~/.config/my-work/ns-key` (never print it, never copy it into this folder). |
| `mods/agenda` | right panel, bottom | Today's meetings with room and Join link. |
| `mods/crew` | above the terminals | The crew strip, a scene per time of year (since 19 November 2026): December to March the ski resort (`main.js`), April to June the valley, July and August the beach and harbour, September to November the orchard (`scenes.js`; the sky they share is `sky.js`). `herdr-app do crew.season` shows the next scene for a look ahead, round to the calendar's own (not kept over a reload). In the three new scenes: idle on the benches by the house with a drink, done and blocked waiting at the shipping bin / on the pier / at the market stall, working on a lap out and back (field and mine, then back with a sack; sailing to the buoy and back; picking up ladders, then back with a crate), sub-agents as chickens / seagulls / geese behind it. What follows describes the ski resort: every agent is a skier. Real sky, sun, clouds and rain; a clock top left. An agent's running sub-agents are small figures in its colour right behind it (up to 4, then "+n"): Claude Code's from shared `over9k.subs`, Herdr's own from `terminals()` with a `parent`. In the ski season (since 19 November 2026) there are no small figures: an agent with sub-agents running has a folded wing on its back in the chair (`ski-<colour>-pack.svg`) and flies down under a paraglider (`-fly.svg` with `-wing.svg` over it); a hover says how many. Half of the agents snowboard instead of ski (`-<pose>-board.svg`, by their terminal), never under the wing. Idle agents sit on the benches by the hut without names (a hover says who), each with a mug of hot chocolate, tea or coffee and a puff of steam (`ski-<colour>-rest-<drink>.svg`, since 19 November 2026; in summer the glass as before); more than four sit in two rows (since 19 November 2026, every scene): the front row one fewer, lower, and in the gaps of the back row (on the beach without parasols); many sit closer and get smaller (down to 30 px). |
| `mods/forest-sprite` | floating in the sidebar | Pet that reacts to blocked agents, meetings, late trains, the go-home nudge; offers the brief after Morning start ran by itself; also runs the theme switch, the daily backup and the compact layout: a window narrower than 1800 px (the laptop screen) gets the strip at 160 px instead of 260, and the right panel at 312 instead of 368, shared as `compact`: the mountain draws itself smaller, and the weather (a line per place, no bars), trains (the next train I can catch) and agenda (what is on now or next) blocks make themselves one line each; a click on the line shows the whole block, its "less" link folds it again (not kept over a restart). `forest-sprite.compact` switches by hand. Shortcut training (`shortcuts.js`): when I change space or tab, open a tab, split or zoom by clicking, it shows the key for it for 8 seconds and how often I clicked today; done by key, a short cheer with the key. It tells the two apart by a mouse press in the 1.5 seconds before; keys are read from `keys.json`; counts in shared `shortcuts.today`. Going to an agent that needs me, opening My work and starting a stack by clicking are answered with my own keys. |
| `mods/dutch` | dialog | The Dutch lesson. When the calendar's "Dutch" event starts, the sprite opens it nearly as large as the window. **At the office** (weather mod's `my-work.place`): the NOS Journaal in Makkelijke Taal for 8 minutes, then done (train). **At home**: the whole episode, then a quiz of 5 of its words (a wrong one comes back), then 6 minutes of Dutch Today on Xitun. The video opens by itself in a new Chrome window over the dialog; `cover.swift` (built into `data/dutch/cover`) covers every other screen and shows the word list there, large (`cover shot <words.json> <png>` draws that cover into a picture). Word list: `words.sh` (run by the sprite once a day) finds the last episode from before today on npo.nl, reads its public subtitles and asks `claude -p --model haiku` for 16 hard words (minute, English, Chinese) into `data/dutch/words.json`; the helper now and then refuses a text with names in it (Floryn data rule); Ruixin: that is fine. The script tries three times, the sprite three times a day, and without a list the lesson opens the page of episodes and has no quiz. After a lesson the list is copied to `learned.json`: the next morning before 12 the sprite opens a quiz of 8 of them once (`forest-sprite.refresh` again), missed ones first, and every 20 minutes the sprite shows one for a minute (hover: meaning). `forest-sprite.words` shows the list with sentences. Back from a water break, the "+1" click also opens the Xitun word cards. Esc snoozes 5 minutes, "Niet vandaag" asks twice and ends the streak. State in shared `dutch`. Ruixin asked for this to be harsh: "I tend to just SKIP it". |
| `mods/korok` | floating in the sidebar | Cheers when a ticket is done or a PR is merged. |
| `mods/dev-servers` | sidebar | One light per dev stack (Platform :3000, AIS :4000), start/stop, red with "failed: see log" when its `mise start` ended with an error, links to the staging and production remote shells. Also does Morning start: fast-forwards master in `~/floryn` and `~/ais` (only a checkout on master without changes to tracked files), then starts the stacks that are not running. Runs from the "Morning start" row, from `dev-servers.morning`, and by itself on a working day from 06:00 the first time an agent is working. Shares its steps as `morning`. |
| `mods/morning` | dialog | The Morning start brief: the steps above, what changed since 17:00 on the last working day (my PRs merged, reviews asked of me by name, red CI on master or my open PRs), today's meetings and duty. Does no work itself. Sets `morning.seen`. |
| `mods/evening` | dialog | "Conclude my day": today's recap. My PRs merged and opened today, the reviews I gave today, tickets done today (from the ticket cache), the Dutch lesson. Only reads. Opened by the "Conclude my day" button beside "Morning start" in the sidebar, or `herdr-app do mod.open '{"name":"evening"}'`. |
| `mods/over9k*` | sidebar, tabs, usage | Third-party, with small edits (My work button, display-only push/pull, `ALWAYS_LISTED` keeps ais listed, `over9k.subs` shares each agent's running subagents for the mountain, the footer row reads "Workspace help & options", and `over9k/claude-statusline.sh` no longer marks Claude as billed by use while plan limits were seen in the last 8 days: a resumed session made the usage block flip to dollars). |

Outside Herdr:

- `~/.claude/mods/my-tickets` is a Claude Code mod, loaded through `CLAUDE_CODE_PLUGIN_DIRS`
  in `~/.claude/settings.json`. Herdr cannot reach Notion or the calendar, so this mod
  fetches tickets and today's meetings every 10 minutes while a session runs and writes
  `~/.cache/my-work/tickets.json` and `meetings.json`. Changes to it only apply in
  sessions started afterwards.
- `~/.claude/settings.json` also has over9k's status line (silenced with `>/dev/null`);
  it feeds the Claude usage rows in the sidebar.
- `tools/crew-seasons.py <folder>` draws the figures of the valley, the beach and the orchard.
- `tools/crew-gen.py` and `tools/crew-resort.py` draw the figures (`crew-gen.py <folder>` draws the
  idle skiers with their mugs). Usage:
  `python3 tools/crew-resort.py ~/.config/herdr-app/mods/crew`. The mountain itself is
  drawn in `mods/crew/main.js` at the strip's width.

## How to work on it

- After every edit: `herdr-app check <mod folder>` and `herdr-app status` (its `errors`).
- `herdr-app shot <file.png>` saves the window. It catches animation frames, so a quick
  series of shots shows whether something moves.
- A block that is hidden since Herdr started has never run: what it last put in shared state is old.
  The sprite therefore ignores `train.alert` while the trains block is hidden (19 November 2026).
- A picture swapped for another leaves its place empty for a frame: keep the old one underneath
  (the mountain does, `scene.before`).
- A new mod folder gets docked into the layout by Herdr unless `mod.json` with
  `{ "place": "none" }` exists before `main.js` is written.
- Animate natively (`.loop`, `.transition`, `.frames`). An element outside the visible
  area is not animated: start it inside, nearly transparent.
- A picture written under a name Herdr has already shown is not re-read: use a new name.
- Mods cannot read a Wi-Fi name (macOS hides it); the weather mod recognises a network
  by its router address.
- `keys.json` is edited since 18 November 2026 (Ruixin agreed), so Herdr no longer adds its
  own new default shortcuts on upgrades: add those by hand. My keys: `cmd-j` the agent that
  needs me (`forest-sprite.needs-me`), `cmd-shift-m` My work (`forest-sprite.my-work`),
  `cmd-shift-s` start the stacks (`dev-servers.start-all`), `cmd-shift-b` Morning start and
  its brief (`dev-servers.brief`), `cmd-shift-k` compact layout (`forest-sprite.compact`).
  They reach their mod only while the sidebar is shown.
- over9k's "keep up to date" is on and may overwrite edits inside `mods/over9k*`;
  `sh backup.sh restore` brings them back.

## What Ruixin asked for and is not built yet

- A Stardew Valley look (asked 19 November 2026; Ruixin is a fan). Original pixel art only, never the
  game's own sprites or font. A mockup with two directions was shown (A: the ski resort as pixel art,
  B: a valley with café, shipping bin, field, mine, chickens as sub-agents); Ruixin chose on 19 November 2026: winter is A (the ski resort as pixel art), spring is B (the valley); the calendar Ruixin set: December to March the ski resort (sub-agents there: no small figures; an agent that has any running comes down under a paraglider and carries the folded wing as a small backpack in its colour on the lift; how many does not matter to Ruixin), April to June the valley, July and August the beach and harbour, September to November the orchard harvest (working: picking apples up a ladder and carrying crates to the cart; idle: by a fire with a mug; done: at the market stall with a star; blocked: in the pumpkin patch with a "!"; sub-agents: geese or squirrels following). All built on 19 November 2026: winter's wing, backpack and snowboarders, the valley, the beach, the orchard and the calendar. The summer mountain with hikers ("alp") is still in `main.js` and its drawings are still there, but no month shows it. Mockups were shown in the mountain's own style, with the summer hikers standing in for the new poses.
  Ruixin then asked to skip pixel art (19 November 2026): the scenes are drawn in the style the mountain has now.
  The mockup's script is not kept.

## Built but never seen working

- The mascot is a fox since 23 November 2026 (Ruixin found the forest sprite "a bit dumb");
  the mod is still called `forest-sprite`. `tools/fox.py` draws it: five moods in
  `mods/forest-sprite/fox-<mood>.svg` and the heads in front of the My work rows,
  `mods/my-work/fox-<side>.svg`: awake with a "!" (mine), asleep (someone else's), three of
  them (the team), with a star (shipped). Seen in Herdr: busy, mine and asleep.
  The mascot moves (since 23 November 2026, native loops only): its tail is a drawing of its own
  that sways under the body, and with open eyes it blinks (a lid in the fur's colour slides
  down over each eye inside a small window). Seen in a burst of screenshots, busy mood.

- Water (20 November 2026): the forest sprite reads the Mac's idle time every 20 seconds;
  50 minutes at the Mac without 3 minutes away makes water due (never during a meeting):
  the sprite says so and the crew clock's sign turns into a drop, until I have been away for
  3 minutes. Back from such a break the sprite offers "+1 glass" for 5 minutes. The water bar
  beside the clock shows today's glasses of 8; a click on a drop sets the count. State in
  shared `water`; the evening recap shows the count. Seen: the bar, and the due state with the
  time shortened. Not seen: a real 50 minutes, the break clearing it, the "+1" offer, a click
  on a drop, the pause during a meeting.

- The walk between the benches and the rest of the crew strip (20 November 2026): an agent that
  starts working stands up at its seat and walks to the station; one that comes back walks to
  its seat and only then sits down (`this.out`, `this.back`, `this.seat` in main.js). Seen in
  the orchard with one agent switched by a test; not in the other scenes, nor from the queue
  after a click on a finished agent.

- Rain or snow in the crew strip: one big striped umbrella over the idle benches
  (`mods/crew/umbrella-big.svg`) and a yellow rain hat and coat on everybody else
  (`raincoat.svg`, placed by the `BODY` table in main.js: where the body sits in each pose).
  Seen in all four scenes on 20 November 2026 with the rain forced on and one working agent;
  not yet in real rain or snow, nor on a blocked, done, flying or snowboarding figure.

- The dark cover on the laptop screen during the Dutch lesson: the helper ran and stopped on
  time and Chrome reported the right window spot (19 November 2026), but a screenshot of the
  other screen is not possible from here, so nobody but Ruixin has seen the cover itself.
- `herdr-app do forest-sprite.lesson` replays today's lesson, also when it is done.
- The crew strip's clock is a wooden Stardew-style box (day, 24-hour time with seconds, season sign
  `mods/crew/clock-<scene>.svg`); only the orchard sign was seen.

- The trains block could not come back after it hid itself (a hidden block does not run): the sprite now shows it again between 15:00 and 18:30 when away from home (23 November, seen). Still open: an appointment trip outside those hours cannot bring a hidden block back.
- Usage block in dollars again on the morning of 24 November, with the 8-day rule in place: the rule read "5-hour limit seen" from `claude.json`, which the script itself overwrites. `claude-statusline.sh` now keeps the time plan limits were last seen in `~/.cache/over9k/usage/claude-plan`. Tested with made-up input both ways; the real cause that morning was not caught in the act.
- Dutch home lesson, first real run 23 November: Ruixin says the quiz, the Xitun step and the second screen "work fine". The line below is from before that run; still not seen: an office lesson, the morning quiz by itself, the word bubble, the "+1" click opening Xitun.
- Dutch, 23 November: seen are the words-only view, the morning quiz's first question, and the word cover as a picture. Not seen: a whole lesson in either form (office, home with quiz and Xitun), a click on a quiz answer, closing the Chrome window before the quiz, the cover on the real second screen, the morning quiz opening by itself, the sprite's word bubble, the "+1" click opening Xitun.
- Lamps and light strings in the strip (sky.js `lamp`, `string`; on when the sun is down by the weather mod's sunset): seen in the orchard at night only. Valley, beach (with the lighthouse beam) and ski ran without errors but were not looked at; unlit lamp posts by day not seen.
- The Dutch lesson dialog: the snooze and "Niet vandaag". The 8 minutes and the streak
  (1 to 2) were seen on 19 November 2026. Also seen on
  19 November 2026: it opened by itself at 17:00:45 (the sprite looks once a minute, so up to
  a minute late). The Journaal did not open with it: a dialog's `init` does not get the
  overlay's props, `props()` does. Fixed that day; the fix was seen once, on the reload. Whether NPO Start plays without an account, and how long an episode really is.
- Music: asked for on 18 November, not built. Ruixin listens on YouTube in Chrome. A mod can
  read the playing tab's title through AppleScript, but play/pause needs Chrome's "Allow
  JavaScript from Apple Events" (off); the other way is mpv with yt-dlp (not installed).
- Morning start running by itself at the first session of a day, and the sprite's offer of
  the brief afterwards (first chance: 19 November 2026). The brief with real rows (a merged
  PR, a review request, red CI): on 18 November GitHub had none, checked by hand.
- Followers on the mountain behind a blocked, done or idle parent, more than four of them,
  and Herdr's own sub-agents (`hc run`); seen on 18 November: two Claude Code subagents
  behind a working parent, on the lift and on the way down.
- Opening a one-line block with a click in the compact layout, and "less".
- The compact layout switching back by itself on the large screen (going compact on the
  laptop was seen on 18 November). The two release-testing rows in the support-duty block (it was folded).
- The five keys of my own pressed on the keyboard (their commands were run from a shell:
  only My work was seen working; `needs-me`, `brief`, `compact` by key and
  `start-all` with a stack to start were not).
- Shortcut training after a real click (the "Next time: ..." bubble): on 18 November only
  the cheer was seen, set off by a tab opened from a script, which it cannot tell from a key.
- `dev-servers.morning` only reaches the sidebar block while the sidebar is shown.
- The rain was reworked several times; Ruixin has not yet confirmed it looks right. Snow
  has never run.
- The wing and the backpack from real sub-agents: on 19 November 2026 they were seen with sub-agents faked in the code, and the snowboard with everybody forced onto one. Six idle agents on the benches were seen.
- The valley, the beach and the orchard: seen on 19 November 2026 with one working agent, two done ones and five idle ones, and with sub-agents faked. Not seen: a blocked agent on its lap (sitting in the grass, adrift in its boat, on a pumpkin), rain, night, the compact layout, and the calendar changing scene by itself (first on 1 December 2026).
- Small figures behind an agent had been broken since the compact layout came (a name clash in `figure()`); fixed 19 November 2026.
- A figure sitting down on its bench in one go when it turns idle (its bench used to slide over with it; changed 19 November 2026, not seen since).
- A finished agent heading straight down, a blocked one stopping in place, boarding on foot.
- The go-home nudge (17:15), the sprite's train alerts, the trains block hiding at 18:30.
- The home view (click "not at home" on the weather block once at home).
- Appointment journeys from a real calendar event; the 6 September 2027
  "travel to Amsterdam" block is the first known one.
- The Korok on a real ticket or merge; the deploy-instructions row.
- The deploy rows of the support-duty block during a real deploy: the Deploy button's tab, "waiting for CircleCI", "deploying", the toast and sound at the end, a failed deploy, the folded header. Seen on 19 November 2026: the rows at rest (deployed, commits waiting for production) and AIS staging as "deploying, 10 min" from someone else's push.
- The pick-up that once opened a plain shell instead of Claude Code is unexplained.

## How Ruixin likes to work

- Explanations with concrete examples; plain words; say what was and was not verified.
- Small steps, shown in a screenshot or mockup before a big decision.
- Never run anything against production. Keys stay in files, never in the chat.
- 24 Nov: no word list in the lesson. words.json was missing; the script worked when run by hand at 17:10. Most likely the three tries a day were all used up in the morning while Claude was logged out (not seen: there was no log). Now a failed try comes back every 30 minutes, and tries write data/dutch/words.log.
- 24 Nov: mods/dutch says words out loud (Mac voice Xander, `say`): a quiz says each word when it comes up, a click on a word or sentence says it (list, quiz, beside the video). Not heard by Claude: only that the voice makes a sound file and the list shows the play marks.
- 24 Nov: the voice is now Claire (Enhanced), downloaded by Ruixin in System Settings; Xander is the fallback. Piper (voice Pim) was tried and removed again: not good enough.
- 24 Nov: mods/crew: an agent whose tab is closed says "Bye!" for 2.5 s where it was, then walks off to the left out of the strip. `herdr-app do crew.bye` shows it with a twin of the first agent. Seen with the twin in the orchard scene only; not seen: a real closed tab, an agent leaving from a ski-lift chair or the slope.
- 25 Nov: the 14:30 theme (sheikah-dusk) is moss green now, no longer warm brown; its gradient top in the fox's SKY list went with it. Seen in the real app for a few seconds by forcing the theme, then put back to dawn.
- 25 Nov: `herdr-app do forest-sprite.demo` runs the whole home lesson in about two minutes (45 s video, 3 words, 20 s listening) on its own state "dutch.demo": streak, today's lesson and learned words are not touched. Seen: the first part with the word columns. Not seen by Claude: the quiz, the listening part and the end of the demo.
- 25 Nov: My work panel, Refresh: it only re-read the tickets cache (Notion is reached by Claude Code sessions, every 10 min). Now the click writes ~/.cache/my-work/refresh.json; my-tickets (register.tsx) looks every 15 s in every session, the first one claims it (refresh.claim.json) and fetches the tickets. The header says "asking Notion…", or "no Claude session answered" after 60 s. Seen: a request written by hand was answered 13 s later. Not seen: the click itself in the panel.
- 25 Nov: new mod `notices`: what wants me is a list in the sidebar (block "notices", over the dev servers), each notice with its own buttons, staying until dealt with. The fox makes the list (notices(), post()) and only shows the first one's tag. Water offer: "+1 glass" and "20 woorden" are two buttons and it stays 30 min (was one click, 5 min, and another bubble could push it away). `herdr-app do forest-sprite.notices` shows four made-up ones. Seen: the made-up list, and one real notice (the NS disruption). Not seen: a click on a button, and the block going away when the list is empty.
- 25 Nov: Dutch lesson: "Later: 15 min / 30 min / 1 uur" in the dialog's bottom row (while the Journaal plays), and "30 min later" on its notice. Shared dutch.snoozeUntil; the fox does not open the lesson before that, the notice says when it comes back, and the watching starts over. Esc is still 5 minutes. Not seen at all: only the checks passed.
- 25 Nov: word list was front-heavy (9 of 16 words before 1:40): the Journaal opens with an overview that names every item, and "first said" stamped words there. words.sh now asks to spread the words over all items (at most 5 an item) and to take no time from the overview or the recap. Seen on the 24 Nov episode: 5, 5, 5 and 1 over the four parts.
- 27 Nov: support duty swaps: ~/.config/my-work/duty.json ({ "2026-11-27": false, "2026-11-30": true }) wins over the Dev-support calendar for that day (my-tickets, loadMeetings). Not in the backup (that folder holds the NS key). The calendar itself was not changed.
- 27 Nov: sick day: `herdr-app do forest-sprite.sick` excuses the last working day (streak as before, today goes on from it); "Niet vandaag" now keeps the lost streak as dutch.lost; `forest-sprite.streak-<n>` sets it by hand. Ruixin was sick on 26 Nov: streak put back to 6 (their number), last = 26 Nov.
- 27 Nov: seen: a real calendar sync at 09:38 kept duty off for today although the calendar still has Ruixin on it. Not seen: Monday coming on by itself.

- 29 Nov: Dutch only on working days. In the weekend the fox does not open the morning quiz, shows no word bubble and makes no word list (`workday()` in forest-sprite). Friday's words are quizzed on Monday. `herdr-app do forest-sprite.refresh` still opens the quiz by hand on any day. Seen: check passed, no errors after reload. Not seen: Monday's quiz opening by itself.

- 30 Nov: Dutch at home can be cut short. Button "Kort vandaag (8 min, geen woorden en luisteren)" while the Journaal plays: the lesson becomes the office one (8 minutes from when the video started, then done, streak counts). In the quiz or the listening part the button reads "Stop hier (telt mee)" and ends the lesson at once, counted. Not in the demo, not at the office. Seen: check passed only. Not seen: a click on either button in a real lesson.

- 1 Dec: My work. (1) Each ticket row has a line "Reviewer: <first name>" (or "No reviewer yet" in Review, or "Owner: ..." on a ticket I review): the Claude Code mod `my-tickets` now also reads the Owner and Reviewer columns and asks Notion for each name once per session (`namesOf`); the cache has `owner` and `reviewer` per ticket. (2) "New" is now about rows, not a count: my-work keeps which rows of "Requires my action" I have seen (`actionKnown`, `actionNew` in its localStorage; shared `my-work.new` = [{url, title, tab}]), marks an unseen row with a "new" badge (click the row or the badge: seen; header "N new · seen all"; "N new" on the tab chip), and the sprite's notice reads that same list and names the row and its tab. Before, the sprite compared only the count, so it could say "new" with nothing to show. A row gone for under 30 minutes is not new again. Seen: reviewer lines in a screenshot. Not seen: a real "new" badge. While testing, my reloads ran into GitHub's secondary rate limit ("HTTP 403 ... secondary rate limit"), so the PRs tab was empty for some minutes.

- 1 Dec: My work, whose turn. A ticket I own that has an open PR of mine now takes its side from the PR (awaiting review: waiting; draft, CI failed, comments to answer, changes requested, approved: mine), and its line says so ("Owner · Doing · PR: awaiting review"). Before, only the Notion status counted: DIL-1271 stood in Doing in Notion while its PR was waiting for the reviewer, so it showed under "Requires my action". A PR that shows on its ticket's row counts once in "N for me". Seen: DIL-1271 under "Waiting for others" in a screenshot. Not seen: the count after the last change.

- 1 Dec: Dutch lesson. (1) Opening the Journaal first pauses whatever is playing (`hush()` in cover.swift: the pause command of macOS for the "now playing" app, through the private MediaRemote framework; it can only pause, never start). Also `cover pause x` by hand. Chrome's own scripting was no option: "Allow JavaScript from Apple Events" is off, and stays off. (2) "Kort vandaag" put Herdr over the Journaal window while it played on: it now brings that window back (`cover front x`) and no longer stops the covers first. Seen: the pause stops a test sound in QuickTime (playing true, then false). Not seen: a YouTube video in Chrome being paused, the window coming back after "Kort vandaag".

- 3 Dec: My work, Refresh. Whose turn a ticket is comes from GitHub, and GitHub was often refusing the panel ("secondary rate limit": 14 searches in a burst every round), silently on the Tickets tab, so tickets fell back to their Notion status. Now: 5 searches a round (one "DIL-1 OR DIL-2 ..." search for all ticket PRs; approved / changes requested come from the GraphQL call), the header says "asking Notion and GitHub…" / "checking GitHub…", Refresh looks up the ticket PRs once more after the tickets came back, and a failed GitHub round shows in red under the tickets with the time of the last good one. Also: a ticket I review whose PR already has my review and no new request is "waiting" ("PR: my review is in"). Seen: the red line during a rate limit, and real "new" badges with "3 new · seen all". Not seen yet: a clean round after the limit cleared, a reviewer ticket moving to waiting.

## 4 Dec: merge queue on the ticket

- my-work reads `mergeQueueEntry{state}` for my open PRs (same GraphQL call, no extra search).
  A queued PR is "Waiting for others" with "In merge queue" / "· CI running" / "· next to merge" /
  "· merging now"; its ticket row shows the same after "PR:". "Cannot merge" is for me.
- A PR that was queued, is still open and is no longer queued was taken out by GitHub (its queue
  run failed): "Taken out of the merge queue · merge again", for me, until it is queued again.
  Remembered in localStorage `queued` / `queueDropped`.
- Not seen with a real queued PR: none of mine was in the queue when this was made.

## 4 Dec: merged leaves the list

- my-work: a merged PR no longer shows (the "Shipped" section and "Merged · not on production yet"
  are gone). Only a merged PR whose deploy instructions wait for me stays, until "Done".
- A ticket in Review whose PR is merged, with no open PR left, is hidden too: it only waits for
  Notion to move it to Done. A ticket in Doing with a merged PR stays (more work may follow).
- Seen: DIL-1484 and DIL-1421 (both merged PRs) gone from the Tickets tab, "3 for me" became 2.

## 7 Dec: a free day for Dutch

- Shared `dutch.free`: date strings of days without a lesson that do not break the streak (said
  in advance, like the Christmas dinner on Fri 11 Dec). Set with `herdr-app do
  forest-sprite.free-2026-12-11`, taken back with `forest-sprite.unfree-2026-12-11`.
- On such a day the sprite opens no lesson and shows no notice (`lessonDue`), the streak count
  steps over it like over a weekend (`before` in dutch/main.js), and the evening view says
  "Free day: no lesson, the streak stays."
- Fri 11 Dec 2026 is set. Seen: the date in shared.json. Not seen: the day itself, and Monday 14th
  counting on from Thursday.

## 9 Dec: the colours fade

- The time-of-day colours (06:00, 10:00, 14:30, 17:15) switched in one go. Now the sprite fades
  them over 10 minutes, a small step every 15 s (`FADE`, `FADE_STEP` in forest-sprite/main.js).
- How: the layout's theme is always `sky-now`; `themes/sky-now.json` is rewritten as a mix of the
  two sheikah themes, and the background gradient is mixed the same way. Herdr reads a changed
  theme file live. `sky-now.json` is generated (not in the backup): the sprite writes it at start.
- Seen: a trial fade of 20 s from day to dusk, the colours moving step by step, and back to the
  real timing afterwards. Not seen: a real 10-minute fade at 14:30.

## 10 Dec: one voice for a Dutch word

- A click on a word said it twice, by Claire and by Xander. Cause: `say` fell back to Xander
  whenever Claire's `say` ended as failed, and a `say` that is cut off by the next one (pkill)
  also ends as failed. Now Xander is only used when Claire is not installed (`say -v "?"`).
- Seen: Claire (Enhanced) is installed, the mod reloads clean. Not heard: I did not play a word.

## 11 Dec: not "new" when a session works on it

- my-work: a row that has a session (the same match as the "→ session" link on the row) is never
  marked "new", and loses the mark once a session exists. Checked each round, in `track`.
- Seen: the mod reloads clean and the new list is empty. Not seen: a marked row losing its mark,
  since I do not know which row was marked before.

## 11 Dec: merge queue on a ticket I review

- my-work: a ticket I review whose PR is in the merge queue said "PR: my review is in". The queue
  state was only read for my own PRs. Now the PRs I reviewed come from the same GraphQL call
  (with `mergeQueueEntry`), which also drops one `gh search` per round (4 left).
- Seen: DIL-1163 "Reviewer · Review · PR: in merge queue · ci running" under "Waiting for others".

## 11 Dec: sections "Merging" and "Waiting for production"

- my-work sections are now: 1 Requires my action, 2 Waiting for others, 3 Merging, 4 Waiting for
  production, 5 Asked of the whole team. "Shipped" is gone.
- Merging: a PR in the merge queue (mine, or one I reviewed), and its ticket.
- Waiting for production: a merged PR of mine that is not on production yet, and its ticket (in
  Review). Once it is live it leaves the list (deploy instructions to do stay under action).
  For a ticket I review the panel does not know where someone else's merged PR is: it is hidden
  as before.
- Foxes: fox-merging.svg and fox-production.svg are copies of the sleeping fox.
- Seen: DIL-1163 under "3. Merging". "4. Waiting for production" was empty on the Tickets tab;
  the PRs tab went from 3 to 4, not looked at.

## 11 Dec: "Waiting for production" for owned and reviewed tickets

- A ticket whose PR is merged goes to Done in Notion and left the list at once. Now the sync
  (my-tickets/register.tsx) keeps a Done ticket whole (url, role, owner, reviewer) for 4 days
  instead of id and title for 1 day, and the panel shows it under "Waiting for production" while
  its merged PR is not on production; then it leaves. Same for a ticket still in Review.
- Where the PR is: `landed()` in my-work asks GitHub for the merge commit and compares it with
  the production branch, for my PRs and for PRs I reviewed. A repo without a production branch
  (agentic-toolkit) counts as live.
- The Done entries of today had no url yet: filled in by hand in the cache (roles only for
  DIL-1163 and DIL-1233, so DIL-1532 shows without "Owner").
- Seen: DIL-1532 "Done · PR: merged · not on production yet" and DIL-1163 "Reviewer · Done · PR:
  merged · not on production yet" under "4. Waiting for production". Not seen: a row leaving
  when production is deployed; a ticket going Done with the new sync (no type checker here).

## 11 Dec: the lesson earlier than its calendar time

- Ruixin could do the Dutch lesson before the Christmas drink after all: today is no longer a
  free day (`forest-sprite.unfree-2026-12-11`).
- `forest-sprite.lesson` now also opens the lesson before its time in the calendar (or on a day
  without one); by itself it still only opens from the calendar time on.
- Seen: the lesson started at 15:19 (stage "watch", 8 minutes, streak 16 before it). Not seen:
  the streak going to 17 at the end.

## 11 Dec: the lesson lasts as long as the episode

- The Journaal is not always 8 minutes (today's was 8:30, and the lesson stopped at 8:00). At the
  office too the watching now lasts the episode's length from `words.json` plus 20 seconds; 8
  minutes only when the length is not known. "Kort vandaag" at home no longer sets 8 minutes.
- Not seen: a lesson with the new time (today's was already done, streak 17).

## 11 Dec: waiting for production is for the record

- Rows under "Waiting for production" no longer offer "Pick up" / "Review", and a click on the
  title opens the ticket instead of starting a session. A row that still has a session keeps
  its link to it.
- Seen: DIL-1532 and DIL-1163 without the link, DIL-1537 with its session link.

## 16 Dec: a smaller fox on the laptop

- The fox floats over the session list in the sidebar and hid rows on the laptop. In the compact
  view (shared "compact") it is now 32 instead of 56 wide and high, and what it says is one line
  (no "Clicked N times today").
- Seen: with a shortcut tip it is about 80 high instead of 130. Not seen: the large screen after
  this change (the size there is the same code path with 56).

## 16 Dec: prod goes on into the Rails console

- The "prod" link in the sidebar (Platform and AIS) now runs `mods/dev-servers/console.exp`: the
  repo's own `bin/aws/remote-shell production`, with `bin/rails c` typed at the first prompt of
  the remote shell. The AWS login ("Press Enter", the browser) stays by hand. "stg" is as it was.
- Tried with a stand-in for the remote shell only (login line, a prompt, a fake bin/rails): the
  command was typed once, typing and leaving worked. Not tried on production: I do not run
  anything there. If the remote prompt does not end in "$ " or "# ", nothing is typed.

## 16 Dec: stg into the console too; the "Pick up" panel; project tags

- "stg" now also runs `console.exp` (types `bin/rails c` at the first remote prompt), like "prod".
- New panel "Pick up" (`mods/pickup`), third button beside "To-do" and "My work": the Diligence
  tickets nobody has yet. "To review": in Review without a reviewer, not my own, with its PR
  and the size of the diff (XS to 50 lines added plus removed, S to 200, M to 500, L to 1000,
  XL above; +lines, −lines, files). "To pick up": in Todo without an owner. "Blocked": the same
  with the label Blocked, folded. Two clicks start a session in the Home Repo; taking the
  ticket (owner, reviewer, the review request) stays a yes of mine in that session.
- The list comes from the `my-tickets` sync (`~/.cache/my-work/pickup.json`, every 10 minutes,
  and on Refresh); the PR sizes from GitHub in one GraphQL request, every 10 minutes.
- A ticket of a project shows the project's name as a coloured tag (one colour per project),
  in "Pick up" and in "My work"; a normal ticket has no tag (and says "Normal ticket" in
  "Pick up"). The project is the ticket's "Projects board" relation.
- Herdr docks a new mod by itself the first time it sees the folder: it wrote a second copy of
  the panel into `layouts/over9k.json`. Removed; `mod.json` now says `"place": "none"`.
- Seen: the panel with 6 to review (sizes from XL +1382 −164 to S +47 −9) and 17 to pick up,
  the tags; the sync writing the list from a new session (owners and project names filled).
  Not seen: the tag in "My work" (sessions started before this change still write my tickets
  without the project; it comes with the first sync of a new session), a click on "Pick up" /
  "Review", stg or prod with the real remote shell.

## 16 Dec: "Pick up" only with my own projects

- SaltEdge NL tickets do not belong in "Pick up": I am not on that project. A project ticket is
  now only listed when I am one of the project's "People" or its "Project lead" on the Projects
  board (today: Lock down SQL, Remove legacy hubspot-ruby gem). Normal tickets as before.
- The list file carries `"rule": "my-projects"`; the panel skips a file without it (written by
  a session that still runs the sync of earlier today), and the next new sync replaces it.
- Seen: the list written by a new session, 17 tickets (9 normal, 5 Lock down SQL, 3 hubspot
  gem), 3 to review; and the project tag in "My work" on DIL-1415, DIL-1564, DIL-1563. Not
  seen: the "Pick up" panel itself after this change (My work was showing; I left it there).

## 16 Dec: "Pick up" grouped by project

- Inside each section the tickets of one project stand together under the project's name (its
  colour, a count), projects by name; the normal tickets follow under "Normal tickets". The tag
  per row is gone there (the heading says it). "My work" keeps its tag per row, ungrouped.
- Seen: "To review" with Lock down SQL (1) and Normal tickets (2); "To pick up" with Lock down
  SQL (4), then Remove legacy hubspot-ruby gem (3).

## 16 Dec: cards, whole titles, My work grouped by project

- "My work" groups by project inside each section, like "Pick up": the project's name in its
  colour with a count, then "Normal tickets". A section with no project ticket (and the PRs
  tab) has no such line. The tag per row is gone.
- In both panels a ticket is a card with a border, and its title is shown whole (it wraps).
- Seen in both panels: the borders, two-line titles, the group lines.

## 16 Dec: a demo of the short lesson

- `herdr-app do forest-sprite.demo-short`: the short Dutch lesson (as at the office: only the
  Journaal, no quiz, no listening) in 45 seconds. Like `demo`, nothing of it counts.
- Seen: it started with plan "office" and was done after the 45 seconds; the real streak untouched.

## 16 Dec: a remote shell that ended connects again with Enter

- The stg/prod sessions end after a while (AWS closes an idle one), and getting back took `rp`
  and `bin/rails c` by hand. `console.exp` now keeps the tab when the session ends: Enter
  connects again and types `bin/rails c` again, Ctrl+C closes the tab.
- Not built, on purpose: something that keeps an idle session alive. How long an idle session
  may last is a security setting of the AWS account, not mine to work around; a longer limit
  is a question for whoever manages AWS.
- Tried with the stand-in shell: two rounds (end, Enter, back in the console), Ctrl+C closes.
  Not seen: a real session timing out (if it hangs instead of ending, nothing is offered).
  Tabs that were already open still run the old script.

## 16 Dec: jump to a remote console by command

- `herdr-app do dev-servers.console-<floryn|ais>-<staging|production>` shows that repo's remote
  console tab: the one that is open already (named "staging Platform", "production AIS", ...),
  else a new one (remote shell, then `bin/rails c`). Meant for agents that have a script for
  me to run there; pasting and running stays mine.
- Seen: from another space it showed the open "staging Platform" tab and made no second one.
  Not tried: the case with no tab open (it starts a real remote shell), and production.
- The rule that tells agents to use it is in `~/.claude/CLAUDE.md` ("When I have to run a script in a
  remote console"): copy the script with `pbcopy`, jump, say what it does; never paste or run it.

## 17 Dec: Start leaves out a running Postgres; a failed start says so

- Platform's Start "did nothing" this morning: floryn's `mise start` also runs its `postgres`
  task, the shared mise Postgres 17.9 (:5432, AIS uses it too) was running since the day before,
  the second one died on its lock file ("postmaster.pid" already exists), and the whole
  `mise start` ended with exit 1 after 0.3 s. The row only knew live terminals, so it showed
  Start again, and start() swallowed errors.
- Start, `cmd-shift-s` and Morning start all go through `launch()`. When :5432 answers, the
  terminal runs `start`'s own depends without `postgres`, read from `mise tasks info start --json`
  (floryn today: `mise run 'start:*' ::: 'mailpit'`), and its log says so in its first line.
  AIS's `start` has no postgres task: still `mise start`. With :5432 down it stays `mise start`:
  Postgres then runs in the Platform terminal, and Platform's Stop stops it for AIS too (as before).
- A stack whose newest `dev-<repo>` terminal ended by itself with an error (reason "exited", exit
  code not 0 and not 130) has a red light and "failed: see log"; the morning dialog says
  "failed (exit N)". Stop labels the terminal `dev-servers.stopped=1` before its Ctrl+C, so a stop
  never shows as failed. The next Start removes the failed terminal (`hc rm`) and starts anew.
  A refused `hc run` shows a toast ("Platform did not start").
- Its log: `terminal.peek` refuses a finished terminal ("no running terminal"), so a new terminal
  shows `hc read <failed>` in `less` and that one is peeked; q closes it and it removes itself.
  `less` starts only after the peek has resized the terminal: after a resize, less 668 drops the
  next key, and q had to be pressed twice.
- hc, checked: `hc run --name X` works while a finished X exists (names are unique among live
  terminals only); `hc get X` gives the live one, else the newest finished one; labels stay on a
  finished terminal; a Ctrl+C'd `mise start` ends with exit 130.
- Seen, with a temporary third stack in a scratch folder (removed again): the red row, the log in
  a peek closed with one q, Start clearing it and starting without a failing postgres task, Stop
  leaving it plain, `dev-servers.start-all` replacing a failed run while Platform and AIS kept their
  terminals, the toast. Clicks were run through temporary commands, not the mouse. Not seen:
  Platform or AIS themselves failing or starting (not touched), the morning dialog's failed line,
  a start with :5432 down.

## 21 Dec: blocked tickets leave "Requires my action"

- The Notion board has no status "Blocked", so a blocked ticket of mine kept standing under
  "Requires my action". "My work" has a section "3. Blocked" now (Merging is 4, Waiting for
  production 5, the team 6). A ticket goes there, and is not counted as "for me", when
  - it has the label "Blocked" (or the tag "blocked") in Notion: "Blocked in Notion", or
  - I click "Block" on its row: "Blocked by me", kept in the panel on this Mac only; "Unblock"
    takes it back.
- The sync writes `blocked` per ticket (and "Pick up" no longer counts the tag "blocker" as
  blocked: that tag says the ticket blocks something else).
- Found on the way: a new session's first sync ran before Notion was connected and failed
  without a trace, so a session synced only after ten minutes. It now tries three more times
  in the first minute.
- Seen: the "Block" links on the rows; a ticket flagged blocked in the list leaving "Requires
  my action"; a new session writing `blocked` for every ticket. Not seen: the Blocked section
  itself (it was below the fold), a click on "Block" / "Unblock". Sessions opened before today
  still write the list without `blocked`, so "Blocked in Notion" can come and go until they are
  restarted; "Blocked by me" does not depend on them.

## 21 Dec: a second home office (Wierden)

- Working from Wierden the panels said "not at home", as if I were at the office. The weather
  mod now knows three kinds of network: home (Eindhoven), the other home office (Wierden), and
  neither. The label at the bottom of the weather block goes round the three; by command:
  `herdr-app do weather.here-other` (or `here-home`, `here-away`).
- In Wierden: its weather above Eindhoven's (no Den Bosch), the sky over the mountain is
  Wierden's, and for the other mods it counts as home ("my-work.place" is "home", the town is
  in "my-work.where"): no trains block, the long Dutch lesson.
- Seen: this network marked, the block showing Wierden and Eindhoven. Not seen: the trains
  block staying away this afternoon, today's lesson as the long one. Not handled: trains for an
  appointment still leave from Eindhoven when I am in Wierden.
- In Wierden I was on my phone's hotspot, and that network travels with me: marking it as
  Wierden would be wrong everywhere else. Taken off again (`weather.here-away`). Instead, for
  one day, whatever the network: `herdr-app do weather.today-other` (or `today-home`,
  `today-away`; `today-auto` takes it back). The label then says "(today)". Set for 21 Dec.
  On the Wierden wifi itself, `weather.here-other` marks that network for good.
- In Wierden no trains at all: the trains block does not show, plans nothing for an
  appointment and does not ask NS (`noTrains` in `mods/trains`). Seen: the mod loads; not
  seen: an appointment with a location on a Wierden day.

## 21 Dec: Dutch lesson on the laptop screen alone

- Ruixin: with only the laptop screen the lesson showed only the NOS page, Herdr was gone.
- Measured: the video window lands right (1013x789 over the middle of the 1448-wide Herdr window). My guess at the
  cause: on the laptop my own Chrome window fills the same screen, and when I am in it the video opens over Chrome
  while Herdr stays behind it. At the office that Chrome window is on another screen.
- `cover.swift` "news" now activates Herdr first, then opens the video window. Not reproduced: I could not put
  Chrome in front of Herdr from a script, so the fix is only seen in the case that already worked.

## 22 Dec: free days for Dutch

- Fri 25 Dec (public holiday) and Mon 28 Dec to Fri 1 Jan (holiday week) are free days: no lesson, the streak stays.
  Set with `forest-sprite.free-<date>`; `forest-sprite.unfree-<date>` takes one back.

## 23/24 Dec: Dutch on one screen, the word list

- With one screen there was no word list at all: it was only drawn on the covered other screens.
- Now `cover dark` on one screen draws the list as a floating panel on the right of the Herdr window (word, time,
  meanings under it), and `cover news <url> <words>` keeps the video in the left 60%. With more screens nothing changed.
- Seen on 24 Dec in the real lesson: video 827 wide on the left in front, panel 544 wide right of it, above every window.
- Not solved: Herdr itself can still sit behind my own Chrome window. `activate` for Herdr did not bring it forward in
  that lesson. A retry loop that forced Chrome forward made opening take 19 s and once hung: removed.
