import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, readTextFile, theme, home, checking, agents, run, spaces } from "herdr";

// "Pick up": the tickets of the Diligence board that nobody has yet, beside "My work".
//   To review     in Review without a reviewer (not my own): with its PR and how large that is
//                 (lines added and removed, files), so I can see what fits in the time I have
//   To pick up    in Todo without an owner
//   Blocked       in Todo without an owner, labelled Blocked: folded away
// Inside each section the tickets of one project stand together under its name (one colour per
// project), and the normal tickets follow under "Normal tickets".
// Project tickets are only listed for the projects I am on (the sync leaves the others out).
// The list comes from a cache the Claude Code mod `my-tickets` keeps fresh (it can reach Notion;
// this panel can't); the PR sizes come from GitHub, in one request for all of them.
const PICKUP = `${home()}/.cache/my-work/pickup.json`;
// The same Refresh as "My work": a click writes its time, a Claude Code session answers it.
const REQUEST = `${home()}/.cache/my-work/refresh.json`, ASK_MS = 60000;
const HOME_REPO = `${home()}/home`;
const SECTIONS = [["review", "To review"], ["todo", "To pick up"], ["blocked", "Blocked"]];
// How much there is to read: lines added plus removed.
const SIZES = [[50, "XS", "ansi2"], [200, "S", "ansi2"], [500, "M", "ansi3"], [1000, "L", "ansi1"], [Infinity, "XL", "ansi1"]];
const sizeOf = (pr) => SIZES.find(([max]) => pr.additions + pr.deletions <= max);
const clock = (at) => new Date(at).toTimeString().slice(0, 5);
const sideOf = (x) => (x.status === "Review" ? "review" : x.blocked ? "blocked" : "todo");
// A project keeps its colour: the same name, the same one of these.
const TINTS = ["ansi4", "ansi5", "ansi6", "ansi3", "ansi2"];
const tintOf = (name) => TINTS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TINTS.length];
// [[project, its tickets], ..., [null, the normal tickets]]: the projects by name, the tickets as they came.
const groups = (tickets) => {
  const names = [...new Set(tickets.map((x) => x.project).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  return [...names, null].map((name) => [name, tickets.filter((x) => (x.project ?? null) === name)]).filter(([, of]) => of.length);
};

export default class Pickup extends View {
  init(_props, cx) {
    this.tickets = []; this.at = null; this.prs = {}; this.prsFor = ""; this.prsAt = 0; this.error = null;
    this.folded = { blocked: true }; this.armed = null;
    if (checking()) return;
    this.load(cx);
    cx.timer.every(60000, (cx) => this.load(cx));
  }

  load(cx) {
    cx.spawn(async (cx) => {
      try {
        const text = await readTextFile(PICKUP);
        if (!text) return;
        const cache = JSON.parse(text);
        // Written by a session that still runs an older sync (project tickets of every project): not this one.
        if (cache.rule !== "my-projects") return;
        this.tickets = cache.tickets; this.at = cache.loadedAt;
        // The PRs again when the tickets in Review changed, and every ten minutes (a PR grows).
        const ids = this.tickets.filter((x) => x.status === "Review").map((x) => x.id).join(",");
        if (ids !== this.prsFor || Date.now() - this.prsAt > 600000) this.loadPrs(cx, ids);
      } catch { /* no cache yet, or half-written: the next look */ }
      cx.notify();
    });
  }

  // A ticket's PR is the one whose title names it ("[DIL-1307] ..."): the open one, else the newest.
  loadPrs(cx, ids) {
    if (this.loadingPrs || !ids) return;
    this.loadingPrs = true;
    cx.spawn(async (cx) => {
      try {
        const query = `{${ids.split(",").map((id) => `t${id}:search(query:"org:floryndev is:pr in:title DIL-${id}",type:ISSUE,first:5){nodes{... on PullRequest{url number title state isDraft additions deletions changedFiles repository{name}}}}`).join(" ")}}`;
        const r = await exec("gh", ["api", "graphql", "-f", `query=${query}`]);
        if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim().slice(0, 160));
        const data = JSON.parse(r.stdout).data ?? {};
        for (const id of ids.split(",")) {
          const found = (data[`t${id}`]?.nodes ?? []).filter((pr) => pr.title && new RegExp(`DIL-${id}(\\D|$)`, "i").test(pr.title));
          this.prs[id] = found.find((pr) => pr.state === "OPEN") ?? found[0] ?? null;
        }
        this.prsFor = ids; this.prsAt = Date.now(); this.error = null;
      } catch (e) { this.error = String(e.message ?? e); }
      this.loadingPrs = false;
      cx.notify();
    });
  }

  refresh(cx) {
    if (this.asking) return;
    const at = Date.now();
    this.asking = at; this.unanswered = false;
    cx.spawn(async (cx) => {
      await exec("sh", ["-c", 'printf \'{"at":%s}\' "$2" > "$1"', "sh", REQUEST, String(at)]).catch(() => null);
      while (Date.now() - at < ASK_MS) {
        await cx.sleep(2000);
        try { const c = JSON.parse(await readTextFile(PICKUP)); if (c.rule === "my-projects" && c.loadedAt >= at) break; } catch { /* the next look */ }
      }
      this.asking = null; this.prsAt = 0; this.load(cx);
      try { this.unanswered = !(JSON.parse(await readTextFile(PICKUP)).loadedAt >= at); } catch { this.unanswered = true; }
      cx.notify();
    });
    cx.notify();
  }

  // The first click arms, the second starts a Claude Code tab on the ticket, in the Home Repo.
  // Taking it (owner or reviewer on the ticket, the review request on GitHub) stays my yes.
  pickUp(x, cx) {
    if (this.armed !== x.id) {
      this.armed = x.id;
      cx.timer.after(4000, (cx) => { if (this.armed === x.id) { this.armed = null; cx.notify(); } });
      cx.notify();
      return;
    }
    this.armed = null;
    const pr = this.prs[x.id], ticket = `Notion ticket DIL-${x.id}: "${x.title}" (${x.url})`;
    const task = x.status === "Review"
      ? `I want to pick up the review of ${ticket}; nobody reviews it yet.${pr ? ` Its PR: ${pr.url}.` : " Find its PR."} Read the ticket first, then the diff with gh. Do not switch branches or change code; give me your findings. Setting me as reviewer on the ticket and requesting my review on GitHub is the hand-over: propose it and wait for my yes.`
      : `I want to pick up ${ticket}; nobody owns it yet. Read the ticket first, then tell me your plan before changing any code. Do not set me as owner or move the ticket before I say so.`;
    const space = spaces().find((s) => s.folder === HOME_REPO && !s.machine) ?? spaces().find((s) => s.active);
    run("tab.new", { name: `DIL-${x.id} ${x.title}`.slice(0, 60), space: space?.id, folder: HOME_REPO, argv: ["claude"], task });
    cx.notify();
  }

  link(id, label, color, t, fn) {
    return div().id(id).px(4).rounded(4).flex_none().cursor_pointer().text_color(color)
      .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(fn).child(label);
  }

  row(x, list, t) {
    const pr = this.prs[x.id], size = pr ? sizeOf(pr) : null, review = x.status === "Review";
    const agent = list.find((a) => new RegExp(`DIL-${x.id}(\\D|$)`, "i").test(a.title ?? ""));
    const armed = this.armed === x.id;
    const hand = agent
      ? this.link(`agent-${x.id}`, `→ ${agent.title.replace(/^[^A-Za-z0-9]+/, "")}`.slice(0, 28), t[agent.status] ?? t.muted, t, () => { run("pane.focus", { pane: agent.pane }); })
      : this.link(`pick-${x.id}`, armed ? `Click again: ${review ? "review" : "pick up"}` : review ? "Review" : "Pick up", armed ? t.blocked : t.muted, t, (_e, cx) => this.pickUp(x, cx));
    // A ticket is a card with its own border; its title is shown whole, over as many lines as it needs.
    return v_flex().flex_none().mt(4).px(8).py(6).gap(2).rounded(8).border_1().border_color(t.border).hover((s) => s.bg(t.hover))
      .child(h_flex().gap(6).items_start()
        .when(Boolean(x.urgent), (el) => el.child(div().px(5).rounded(4).flex_none().text_size(10).font_semibold().bg(t.ansi1).text_color(t.accent_foreground).child("SPOED")))
        .child(div().id(`open-${x.id}`).flex_1().min_w(0).whitespace_normal().cursor_pointer().child(x.title).on_click(() => { exec("open", [x.url]); })))
      .child(h_flex().gap(2).items_center().text_size(11).text_color(t.dim)
        .child(this.link(`id-${x.id}`, `DIL-${x.id}`, t.dim, t, () => { exec("open", [x.url]); }))
        .child(div().flex_1().min_w(0).truncate().child(`· ${[x.type, review && x.owner ? `Owner: ${x.owner}` : null].filter(Boolean).join(" · ")}`))
        .when(!review, (el) => el.child(hand)))
      // In Review: its PR and how much there is to read.
      .when(review, (el) => el.child(h_flex().gap(2).items_center().text_size(11).text_color(t.dim)
        .when(Boolean(pr), (r) => r
          .child(this.link(`pr-${x.id}`, `${pr.repository.name}#${pr.number}${pr.isDraft ? " draft" : pr.state === "OPEN" ? "" : ` ${pr.state.toLowerCase()}`}`, t.accent, t, () => { exec("open", [pr.url]); }))
          .child(div().id(`size-${x.id}`).mx(3).px(4).rounded(4).flex_none().text_size(10).font_semibold().bg(t[size[2]]).text_color(t.accent_foreground)
            .tooltip("Size of the diff: XS to 50 lines, S to 200, M to 500, L to 1000, XL above").child(size[1]))
          .child(div().flex_none().text_color(t.ansi2).child(`+${pr.additions}`))
          .child(div().flex_none().px(3).text_color(t.ansi1).child(`−${pr.deletions}`))
          .child(div().flex_none().child(`· ${pr.changedFiles} file${pr.changedFiles === 1 ? "" : "s"}`)))
        .when(!pr, (r) => r.child(div().px(4).child(this.loadingPrs ? "looking for its PR…" : x.id in this.prs ? "no PR found" : "")))
        .child(div().flex_1())
        .child(hand)));
  }

  render() {
    const t = theme(), list = agents();
    const count = (side) => this.tickets.filter((x) => sideOf(x) === side).length;
    return v_flex().id("pickup").size_full().min_h(0).rounded(10).overflow_hidden().bg(t.background).border_1().border_color(t.border).text_color(t.foreground).text_size(13)
      .child(h_flex().h(42).flex_none().px(14).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().font_semibold().child("Pick up"))
        .child(div().px(5).py(1).rounded(4).border_1().border_color(t.border).text_size(10).text_color(t.muted).child(`${count("review")} to review · ${count("todo")} to pick up`))
        .child(div().flex_1())
        .child(div().text_size(10.5).text_color(t.dim).child(this.asking ? "asking Notion…" : this.loadingPrs ? "checking GitHub…" : this.unanswered ? `no Claude session answered · ${this.at ? clock(this.at) : ""}` : this.at ? clock(this.at) : ""))
        .child(h_flex().id("refresh").px(5).py(1).flex_none().items_center().rounded(4).cursor_pointer().text_size(10.5).text_color(t.dim)
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => this.refresh(cx)).child("Refresh")))
      .child(div().flex_1().min_h(0).relative()
        .child(v_flex().id("pickup-list").absolute().inset_0().overflow_y_scroll().px(8).pb(8)
          .children(SECTIONS.flatMap(([side, heading], n) => {
            const mine = this.tickets.filter((x) => sideOf(x) === side), open = !this.folded[side];
            return [
              h_flex().id(`sec-${side}`).h(26).flex_none().mt(6).px(8).gap(7).items_center().text_size(11).text_color(t.dim).rounded(7).cursor_pointer().hover((s) => s.bg(t.hover))
                .on_click((_e, cx) => { this.folded[side] = open; cx.notify(); })
                .child(svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(11).flex_none())
                .child(div().text_color(side === "blocked" ? t.dim : t.foreground).child(`${n + 1}. ${heading}`)).child(div().text_color(t.muted).child(String(mine.length))),
              // Inside a section the tickets of one project stand together, under that project's
              // name in its colour; the normal tickets come after them, under their own line.
              ...(open ? groups(mine).flatMap(([project, of]) => [
                h_flex().flex_none().mt(4).px(8).gap(6).items_center().text_size(10.5)
                  .child(div().px(5).rounded(4).flex_none().max_w(220).truncate().font_semibold().map((el) => (project
                    ? el.border_1().border_color(t[tintOf(project)]).text_color(t[tintOf(project)]).child(project)
                    : el.text_color(t.muted).child("Normal tickets"))))
                  .child(div().text_color(t.dim).child(String(of.length)))
                  .child(div().flex_1().h(1).bg(t.border)),
                ...of.map((x) => this.row(x, list, t)),
              ]) : []),
            ];
          }))
          .when(!this.at, (e) => e.child(div().p(8).text_size(11).text_color(t.dim).whitespace_normal().child("Nothing yet: the list arrives once a Claude Code session has synced it.")))
          .when(Boolean(this.error), (e) => e.child(div().p(8).text_size(11).text_color(t.ansi1).whitespace_normal().child(`GitHub did not answer, so the PR sizes may be missing. ${this.error}`)))));
  }
}
