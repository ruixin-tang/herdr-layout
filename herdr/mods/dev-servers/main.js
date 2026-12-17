import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, theme, home, run, spaces, agents, terminals, notify, checking, shared, setShared, nextCommand, appHome } from "herdr";

// The local dev stacks, in the sidebar: one row per repo with one light (its
// Rails port answers; `mise start` brings the rest), and its `mise start` kept in a Herdr terminal without a tab (named, so it is
// found again). The name opens that terminal's log; Start and Stop run it.
// A stack started outside Herdr still lights up, it just has no log here.
// A `mise start` that ended by itself with an error turns the light red with "failed: see log"
// (its log, as the name does), until the next Start. Start leaves out Postgres when one runs already.
// "stg" and "prod" open that repo's remote shell (my `rs` and `rp`) in a new tab;
// prod asks for a second click. Both go on into the Rails console by themselves (console.exp).
// On top, "Morning start": fast-forwards master in both repos, starts the stacks that are
// not running, and opens the `morning` dialog with what changed overnight. It also runs by
// itself at my first session of a working day; the forest sprite then offers the brief.
const STACKS = [
  { key: "floryn", label: "Platform", folder: "floryn", ports: [["Rails", 3000]] },
  { key: "ais", label: "AIS", folder: "ais", ports: [["Rails", 4000]] },
];
const name = (s) => `dev-${s.key}`;
const REMOTES = [["stg", "staging"], ["prod", "production"]];
// Prints one line: "ok <new commits>", or why the checkout was left alone. Only a checkout
// on master without changes to tracked files is touched, and only fast-forward.
const PULL = `cd "$1" 2>/dev/null || { echo missing; exit; }
b=$(git symbolic-ref --short -q HEAD) || b="no branch"
[ "$b" = master ] || { echo "branch $b"; exit; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo dirty; exit; }
before=$(git rev-parse HEAD)
git fetch -q origin master 2>/dev/null || { echo fetch; exit; }
git merge -q --ff-only FETCH_HEAD >/dev/null 2>&1 || { echo diverged; exit; }
echo "ok $(git rev-list --count "$before"..HEAD)"`;
const LEFT = { missing: "no checkout here", dirty: "left alone: uncommitted changes", fetch: "could not fetch from GitHub", diverged: "left alone: master has commits of its own" };
// About the stack's terminal (`hc get <name>`: the live one, else the newest finished one): its
// address when live, then the address and exit code of one that ended by itself with an error.
// Not an error: the row's Stop (it labels the terminal first), a Ctrl+C (130), a restart of herdr-core.
const LAST = `if .state == "live" then .address + " - -" elif .reason == "exited" and (.exit_code // 0) != 0 and .exit_code != 130 and .labels["dev-servers.stopped"] == null then "- " + .address + " " + (.exit_code | tostring) else "- - -" end`;
// One line per stack: live address, failed address, exit code ("-" each if none), then 1/0 per port.
const PROBE = STACKS.map((s) => `printf '%s' "$(hc get ${name(s)} 2>/dev/null | jq -r '${LAST}' 2>/dev/null | grep . || echo '- - -')"; ${s.ports.map(([, p]) => `nc -z -G 1 127.0.0.1 ${p} >/dev/null 2>&1 && printf ' 1' || printf ' 0'`).join("; ")}; echo`).join("; ");
// Prints the stack's `start` task as JSON, only when a Postgres answers on :5432 (else nothing).
const PG_UP = `nc -z -G 1 127.0.0.1 5432 >/dev/null 2>&1 && exec zsh -lc 'mise tasks info start --json'`;

// "Overnight" starts when I stopped: 17:00 on the last working day, or my last
// Morning start when that is longer ago (a holiday, a sick day).
function stoppedAt(last) {
  const d = new Date();
  do d.setDate(d.getDate() - 1); while (d.getDay() % 6 === 0);
  d.setHours(17, 0, 0, 0);
  const dayStart = new Date(d).setHours(0, 0, 0, 0);
  return last && last < dayStart ? Math.max(last, Date.now() - 14 * 86400000) : d.getTime();
}

export default class DevServers extends View {
  init(_props, cx) {
    this.state = {};
    this.starting = {};
    if (checking()) return;
    this.probe(cx);
    cx.timer.every(10000, (cx) => { this.probe(cx); this.auto(cx); });
    // "dev-servers.start-all" (a key): starts every stack that is not running.
    // "dev-servers.morning" (the dialog's "Run again"): Morning start.
    // "dev-servers.brief" (a key): what the "Morning start" row does.
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "start-all") cx.spawn(async (cx) => { await this.startAll(); cx.notify(); });
        if (c === "morning") this.morning(cx);
        if (c === "brief") this.brief(cx);
        // `dev-servers.console-floryn-production` (or -ais-, -staging): to that repo's remote
        // Rails console, for when an agent has a script for me to run there. The tab that is
        // open already, else a new one. Whatever runs in it, I paste and start myself.
        const m = /^console-(\w+)-(staging|production)$/.exec(c ?? ""), stack = m && STACKS.find((s) => s.key === m[1]);
        if (stack) this.console(stack, m[2]);
        cx.notify();
      }
    });
  }

  // Also shared as "dev-servers.state" for the morning dialog, set only when it changes.
  async look() {
    const r = await exec("sh", ["-c", PROBE]).catch(() => null);
    (r?.stdout ?? "").trim().split("\n").forEach((line, i) => {
      const [address, failed, code, ...up] = line.split(" "), some = (x) => (x && x !== "-" ? x : null);
      if (STACKS[i]) this.state[STACKS[i].key] = { terminal: some(address), failed: some(failed), code: some(code) && Number(code), up: up.map((x) => x === "1") };
    });
    const now = JSON.stringify(this.state);
    if (now !== this.published) { this.published = now; setShared("dev-servers.state", JSON.parse(now)); }
  }

  probe(cx) {
    cx.spawn(async (cx) => { await this.look(); cx.notify(); });
  }

  async startAll() {
    await this.look();
    for (const s of STACKS) {
      const st = this.state[s.key];
      if (!st?.terminal && !st?.up.some(Boolean)) await this.launch(s);
    }
    await this.look();
  }

  // Morning start. master first, so the stacks start on the new code. Each step is shared
  // as "morning" ({ day, since, at, auto, pulled, started }) for the dialog and the sprite.
  morning(cx, auto = false) {
    if (this.busy) return;
    this.busy = true;
    const day = new Date().toDateString(), last = shared("morning");
    const m = { day, since: last?.day === day ? last.since : stoppedAt(last?.at), at: Date.now(), auto, pulled: {}, started: false };
    const share = () => setShared("morning", JSON.parse(JSON.stringify(m)));
    share();
    cx.spawn(async (cx) => {
      for (const s of STACKS) {
        const r = await exec("sh", ["-c", PULL, "sh", `${home()}/${s.folder}`], { timeout: 120000 }).catch(() => null);
        const [word, ...rest] = (r?.stdout ?? "").trim().split(" ");
        const n = Number(rest[0]);
        m.pulled[s.key] = word === "ok" ? { ok: true, text: n ? `${n} new commit${n > 1 ? "s" : ""}` : "already up to date" }
          : word === "branch" ? { text: `left alone: on ${rest.join(" ")}` }
          : { text: LEFT[word] ?? "git did not answer", failed: word === "fetch" || !LEFT[word] };
        share();
      }
      await this.startAll();
      m.started = true;
      share();
      this.busy = false;
      cx.notify();
    });
  }

  // The "Morning start" row, and its key: starts the day when that is still to do, and shows
  // the brief. Once done today, it only shows the brief again.
  brief(cx) {
    if (shared("morning")?.day !== new Date().toDateString()) this.morning(cx);
    run("mod.open", { name: "morning" });
  }

  // By itself: on a working day from 06:00, the first time one of my agents is working.
  auto(cx) {
    const now = new Date();
    if (now.getDay() % 6 === 0 || now.getHours() < 6 || shared("morning")?.day === now.toDateString()) return;
    if (agents().some((a) => a.status === "working")) this.morning(cx, true);
  }

  // What the stack's terminal runs: `mise start`, but without its postgres task when a Postgres
  // answers on :5432 already. Both repos use the one mise Postgres 17.9 (AIS too), and a second
  // `postgres` dies on its lock file ("postmaster.pid" already exists), which ends the whole
  // `mise start` at once (17 Dec 2026). The other tasks are read from `start` itself, so a task
  // added to it comes along. AIS's `start` has no postgres task: it stays `mise start`.
  async command(s) {
    const r = await exec("sh", ["-c", PG_UP], { cwd: `${home()}/${s.folder}`, timeout: 20000 }).catch(() => null);
    let task = null;
    try { task = JSON.parse(r?.stdout || "null"); } catch { task = null; }
    const deps = Array.isArray(task?.depends) ? task.depends : [];
    const plain = deps.every((d) => typeof d === "string" && !d.includes("'")) && !task?.run?.length && !task?.depends_post?.length;
    const rest = deps.filter((d) => d !== "postgres");
    if (!plain || !rest.length || rest.length === deps.length) return "mise start";
    return `echo 'Postgres answers on :5432 already: mise start without its postgres task'; mise run ${rest.map((d) => `'${d}'`).join(" ::: ")}`;
  }

  // Starts the stack in its named terminal, from Start, the key and Morning start. A failed run is
  // removed first, so the row forgets it (the name would be free anyway: only live names count).
  async launch(s) {
    this.starting[s.key] = true;
    try {
      const st = this.state[s.key];
      if (st?.failed) { await exec("hc", ["rm", st.failed]).catch(() => null); st.failed = null; }
      const argv = ["run", "--bg", "--no-parent", "--name", name(s), "--cwd", `${home()}/${s.folder}`, "--", "zsh", "-lic", await this.command(s)];
      const r = await exec("hc", argv).catch((e) => ({ code: 1, stderr: String(e) }));
      if (r.code) {
        const out = [r.stderr, r.stdout].map((x) => (x ?? "").trim()).find(Boolean) ?? "";
        let body = out.split("\n")[0];
        try { body = JSON.parse(out).error?.message ?? body; } catch { /* plain text */ }
        notify({ title: `${s.label} did not start`, body, level: "error" });
      }
    } finally {
      delete this.starting[s.key];
    }
  }

  start(s, cx) {
    cx.spawn(async (cx) => { const done = this.launch(s); cx.notify(); await done; await this.look(); cx.notify(); });
  }

  // Labelled first, so the end is known to be asked for and not shown as failed. Then Ctrl+C,
  // so mise stops its tasks itself; the terminal ends with it.
  stop(s, cx) {
    const t = this.state[s.key]?.terminal ?? name(s);
    exec("hc", ["label", t, "dev-servers.stopped=1"]).catch(() => null)
      .then(() => exec("hc", ["keys", t, "ctrl+c"])).catch(() => null).then(() => cx.timer.after(3000, (cx) => this.probe(cx)));
  }

  // The log of the run that failed. Herdr peeks only at running terminals, so it is shown in a
  // `less` of its own, in a new terminal that is peeked instead; q or the peek's close ends it,
  // and it removes itself (--rm). The window knows a new terminal only a moment later. `less`
  // starts after the peek has resized it (at most 3 s): a resize makes it drop the next key, q.
  log(s, cx) {
    const st = this.state[s.key], address = st?.failed;
    if (!/^[\w/-]+$/.test(address ?? "") || !/^[\w ]+$/.test(s.label)) return;
    const head = `${s.label}: the mise start that ended with exit ${Number(st.code)} (terminal ${address}). q closes this.`;
    const script = `w=0; trap 'w=1' WINCH; for i in {1..30}; do (( w )) && break; sleep 0.1; done; { print -r -- '${head}'; print; hc read ${address}; } | less -R +G`;
    cx.spawn(async (cx) => {
      const r = await exec("hc", ["run", "--bg", "--no-parent", "--rm", "--json", "--", "zsh", "-lc", script]).catch(() => null);
      let viewer = null;
      try { viewer = JSON.parse(r?.stdout || "null")?.address; } catch { viewer = null; }
      if (!viewer) return;
      for (let i = 0; i < 30 && !terminals().some((x) => x.address === viewer); i++) await cx.sleep(100);
      if (terminals().some((x) => x.address === viewer)) run("terminal.peek", { terminal: viewer });
      else exec("hc", ["kill", viewer]).catch(() => null);
    });
  }

  remote(s, env, cx) {
    const id = `${s.key}-${env}`;
    if (env === "production" && this.armed !== id) {
      this.armed = id;
      cx.timer.after(4000, (cx) => { if (this.armed === id) { this.armed = null; cx.notify(); } });
      cx.notify();
      return;
    }
    this.armed = null;
    this.open(s, env);
    cx.notify();
  }

  // The tab that has this remote shell already (it is named after it), else a new one.
  console(s, env) {
    const name = `${env} ${s.label}`;
    const tab = spaces().flatMap((x) => x.tabs ?? []).find((t) => t.name === name);
    if (tab) run("tab.select", { id: tab.id });
    else this.open(s, env);
  }

  open(s, env) {
    // In the repo's own space, opened again when it has none.
    // I always want the Rails console: console.exp runs the remote shell and types
    // `bin/rails c` at its first prompt (after the AWS login, which stays mine).
    const folder = `${home()}/${s.folder}`, tab = `${env} ${s.label}`,
      argv = ["/usr/bin/expect", `${appHome()}/mods/dev-servers/console.exp`, env];
    const space = spaces().find((x) => x.name === s.folder || (x.folder ?? "").replace(/\/+$/, "") === folder);
    if (space) run("tab.new", { name: tab, space: space.id, folder, argv });
    else run("space.new", { name: s.folder, folder, tab, argv });
  }

  link(id, label, color, t, fn) {
    return div().id(id).px(4).rounded(4).flex_none().cursor_pointer().text_size(11).text_color(color)
      .hover((el) => el.bg(t.hover).text_color(t.foreground)).on_click(fn).child(label);
  }

  row(s, t) {
    const st = this.state[s.key] ?? { terminal: null, failed: null, up: [] }, any = st.up.some(Boolean);
    const starting = Boolean(this.starting[s.key]), busy = Boolean(st.terminal) || starting;
    // Its last `mise start` ended by itself with an error, and nothing answers: red until the next Start.
    const failed = Boolean(st.failed) && !busy && !any, why = `\`mise start\` ended with exit ${st.code}`;
    const showLog = (_e, cx) => this.log(s, cx);
    return h_flex().h(24).flex_none().px(10).gap(6).items_center()
      .child(div().id(`log-${s.key}`).w(58).flex_none().truncate().text_color(st.terminal || failed ? t.foreground : t.muted)
        .when(Boolean(st.terminal), (el) => el.cursor_pointer().tooltip("Show its log").on_click(() => { run("terminal.peek", { terminal: st.terminal }); }))
        .when(failed, (el) => el.cursor_pointer().tooltip(`${why}: show its log`).on_click(showLog))
        .child(s.label))
      .children(s.ports.map(([label, port], i) => div().id(`port-${s.key}-${port}`).size(8).flex_none().rounded(4)
        .tooltip(`${label} :${port} ${st.up[i] ? "is up" : failed ? `is down: ${why}` : busy ? "is starting, or failed: click the name for its log" : "is down"}`)
        // Green: up. Red: its start failed. Yellow: started here, not answering yet. Hollow: off.
        .map((el) => (st.up[i] ? el.bg(t.ansi2) : failed ? el.bg(t.ansi1) : busy ? el.bg(t.ansi3) : el.border(1.5).border_color(t.dim)))))
      .when(failed, (el) => el.child(this.link(`failed-${s.key}`, "failed: see log", t.ansi1, t, showLog).tooltip(`${why}: show its log`)))
      .child(div().flex_1())
      .children(REMOTES.map(([label, env]) => {
        const armed = this.armed === `${s.key}-${env}`;
        return this.link(`remote-${s.key}-${env}`, armed ? "sure?" : label, armed ? t.ansi1 : t.dim, t, (_e, cx) => this.remote(s, env, cx));
      }))
      .when(Boolean(st.terminal), (el) => el.child(this.link(`stop-${s.key}`, "Stop", t.muted, t, (_e, cx) => this.stop(s, cx))))
      .when(!busy && !any, (el) => el.child(this.link(`start-${s.key}`, "Start", t.accent, t, (_e, cx) => this.start(s, cx))))
      .when(starting && !st.terminal, (el) => el.child(div().text_size(10.5).text_color(t.dim).child("starting…")))
      .when(!busy && any, (el) => el.child(div().text_size(10.5).text_color(t.dim).child("outside Herdr")));
  }

  render() {
    const t = theme(), morning = shared("morning"), done = morning?.day === new Date().toDateString();
    return v_flex().id("dev-servers").size_full().pt(4).border_t(1).border_color(t.border).bg(t.chrome).text_size(12.5)
      .child(h_flex().h(24).flex_none().px(6).gap(6).items_center()
        .child(this.link("morning", "Morning start", done ? t.muted : t.accent, t, (_e, cx) => this.brief(cx)))
        .when(done, (el) => el.child(div().text_size(10.5).text_color(t.dim).child(`done ${new Date(morning.at).toTimeString().slice(0, 5)}`)))
        .child(div().flex_1())
        // The evening twin: today's recap (the `evening` dialog). It only reads.
        .child(this.link("evening", "Conclude my day", t.accent, t, () => { run("mod.open", { name: "evening" }); }).px(8).border_1().border_color(t.accent)))
      .children(STACKS.map((s) => this.row(s, t)));
  }
}
