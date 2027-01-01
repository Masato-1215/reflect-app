/* 再会帳：非公開の Obsidian vault（GitHub）を、このスマホのブラウザから直接読んで整える。
   読むだけで、vault には何も書かない。鍵（トークン）はこの端末の localStorage にだけ置く。 */
(function (global) {
  "use strict";
  const API = "https://api.github.com";
  const JST_OFFSET = 9 * 3600e3;

  function todayJST() { return new Date(Date.now() + JST_OFFSET).toISOString().slice(0, 10); }
  function addDays(iso, n) { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  const stem = p => p.split("/").pop().replace(/\.md$/, "");

  /* ---------- markdown helpers (build.py と同じ規則) ---------- */
  function splitFm(text) {
    const fm = {}; let body = text;
    if (text.startsWith("---")) {
      const end = text.indexOf("\n---", 3);
      if (end !== -1) {
        const raw = text.slice(3, end); body = text.slice(end + 4);
        let key = null;
        for (const line of raw.split("\n")) {
          const m = line.match(/^([\w\-]+):\s*(.*)$/);
          if (m) {
            key = m[1];
            let val = m[2].replace(/\s+#.*$/, "").trim();
            if (val.startsWith("[") && val.endsWith("]")) val = val.slice(1, -1).split(",").map(v => v.trim().replace(/^['"]|['"]$/g, "")).filter(Boolean);
            else if (val === "") val = [];
            else val = val.replace(/^['"]|['"]$/g, "");
            fm[key] = val;
          } else if (key && /^\s+-\s+/.test(line)) {
            if (!Array.isArray(fm[key])) fm[key] = [];
            fm[key].push(line.replace(/^\s+-\s+/, "").trim().replace(/^['"]|['"]$/g, ""));
          }
        }
      }
    }
    return [fm, body.replace(/^\n+/, "")];
  }
  function sections(body, level = 2) {
    const out = []; let cur = "", buf = [];
    const mark = "#".repeat(level) + " ";
    for (const line of body.split("\n")) {
      if (line.startsWith(mark)) { out.push([cur, buf.join("\n")]); cur = line.slice(mark.length).trim(); buf = []; }
      else buf.push(line);
    }
    out.push([cur, buf.join("\n")]);
    return out;
  }
  function sec(body, name) { for (const [h, t] of sections(body)) if (h.startsWith(name)) return t; return ""; }
  function plain(s) {
    return String(s || "")
      .replace(/\[\[([^\]|#]+)(#[^\]|]*)?\|([^\]]+)\]\]/g, "$3")
      .replace(/\[\[([^\]|#]+)(#[^\]]*)?\]\]/g, "$1")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1")
      .replace(/\[due::\s*[\d\-]+\]/g, "")
      .replace(/\*\*/g, "").replace(/~~/g, "")
      .replace(/\s+/g, " ").trim();
  }
  const escAttr = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  function mdClean(body, qtitles) {
    body = body.replace(/!\[\[[^\]]+\]\]/g, "");
    body = body.replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (_, t, a) => {
      t = t.trim(); a = (a || t).trim();
      return qtitles.has(t) ? `<a class="wl" href="#questions" data-q="${escAttr(t)}">${a}</a>` : `<span class="wl">${a}</span>`;
    });
    body = body.replace(/^(>\s*)\[!(\w+)\][+-]?\s*/gm, "$1");
    body = body.replace(/%%[\s\S]*?%%/g, "");
    return body.trim();
  }

  /* ---------- タスク ---------- */
  function parseDue(text, today) {
    let m = text.match(/\[due::\s*(\d{4}-\d{2}-\d{2})\]/);
    if (m) return m[1];
    m = text.match(/〜\s*(\d{1,2})\/(\d{1,2})/);
    if (m) {
      const y = +today.slice(0, 4), mo = +m[1], d = +m[2];
      const iso = (yy) => `${yy}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      let c = iso(y);
      if (daysBetween(today, c) > 200) c = iso(y - 1);
      else if (daysBetween(c, today) > 200) c = iso(y + 1);
      return c;
    }
    return null;
  }
  function tasksFrom(text, page, group, today) {
    const out = [];
    for (const line of text.split("\n")) {
      const m = line.match(/^\s*- \[ \]\s+(.*)$/);
      if (!m || m[1].trim().startsWith("~~")) continue;
      out.push({ text: plain(m[1]), page, group, due: parseDue(m[1], today), sub: /^[ \t]/.test(line) });
    }
    return out;
  }
  function collectTasks(files, today) {
    let tasks = [];
    const t1 = files["03_Projects/知的活動のタスク/知的活動のタスク.md"];
    if (t1) tasks = tasks.concat(tasksFrom(t1, "知的活動のタスク", "知的活動", today));
    const t2 = files["03_Projects/思想を書く一年/思想を書く一年.md"];
    // 2026-11-30 創作のタスクは一時停止（status: on-hold のあいだは出さない）
    if (t2 && !["on-hold", "done"].includes(splitFm(t2)[0].status)) {
      tasks = tasks.concat(tasksFrom(sec(splitFm(t2)[1], "次のアクション"), "思想を書く一年", "思想を書く一年", today));
      const t3 = files["03_Projects/思想を書く一年/創作の始め方と公開先.md"];
      if (t3) tasks = tasks.concat(tasksFrom(sec(splitFm(t3)[1], "まさとが決めること"), "創作の始め方と公開先", "思想を書く一年", today));
    }
    tasks = tasks.filter(t => !t.text.includes("⏸"));
    const seen = new Set();
    Object.keys(files).filter(p => p.startsWith("03_Projects/第9回宮城ユネスコ子どもキャンプ/")).sort().forEach(p => {
      for (const t of tasksFrom(files[p], stem(p), "キャンプ", today)) {
        if (!t.due) continue;
        const key = t.text.replace(/[（(].*?[）)]/g, "").slice(0, 18);
        if (daysBetween(today, t.due) <= 30 && !seen.has(key)) { seen.add(key); tasks.push(t); }
      }
    });
    tasks.forEach(t => { if (t.due) t.days = daysBetween(today, t.due); });
    return tasks;
  }

  /* ---------- 問い ---------- */
  function collectQuestions(files, qtitles) {
    return Object.keys(files).filter(p => p.startsWith("06_Thoughts/Questions/")).sort().map(p => {
      const [fm, body] = splitFm(files[p]);
      let one = sec(body, "問い（一文で）").trim();
      one = one ? plain(one.split("\n\n")[0].replace(/^>\s*/gm, "")) : "";
      const logs = sec(body, "ログ").split("\n").filter(l => l.startsWith("- ")).map(l => l.slice(2).trim());
      let rev = fm.revisited || []; if (typeof rev === "string") rev = [rev];
      const dates = rev.filter(d => /^\d{4}-\d{2}-\d{2}/.test(d));
      logs.forEach(l => { const m = l.match(/^(\d{4}-\d{2}-\d{2})/); if (m) dates.push(m[1]); });
      const first = typeof fm.first_seen === "string" ? fm.first_seen : (typeof fm.created === "string" ? fm.created : "");
      if (first) dates.push(first);
      dates.sort();
      return {
        title: stem(p), status: typeof fm.status === "string" && fm.status ? fm.status : "open",
        first_seen: first, last: dates.length ? dates[dates.length - 1] : "",
        one, lastLog: logs.length ? plain(logs[logs.length - 1]) : "",
        md: mdClean(body.replace(/^# .*\n/, ""), qtitles),
      };
    });
  }

  /* ---------- ネタ帳 ---------- */
  function collectNeta(files, qtitles) {
    return Object.keys(files).filter(p => p.startsWith("06_Thoughts/Neta/") && !stem(p).startsWith("_")).sort().map(p => {
      const [fm, body] = splitFm(files[p]);
      if (fm.type === "system") return null;
      const str = v => typeof v === "string" ? v : "";
      const story = sec(body, "話").trim() || body.replace(/^# .*\n/, "").trim();
      return { title: stem(p), kind: str(fm.kind) || "面白い話", d: str(fm.created).slice(0, 10),
        text: plain(story).slice(0, 160), use: plain(sec(body, "どこで使えそうか")),
        md: mdClean(body.replace(/^# .*\n/, ""), qtitles), file: stem(p), raw: netaRaw(body, str(fm.kind)) };
    }).filter(Boolean);
  }
  // 修正の入力欄に出す、ノートそのままの文。夜の反映（vault の inbox.py の neta_fields）と同じ読み方にする
  function netaRaw(body, kind) {
    const ss = sections(body), find = n => ss.slice(1).find(([h]) => h.startsWith(n));
    const talk = find("話"), use = find("どこで使えそうか");
    return { kind: kind || "面白い話", text: (talk ? talk[1] : ss[0][1].replace(/^\s*# .*\n?/, "")).trim(), use: use ? use[1].trim() : "" };
  }
  // 修正した内容を、夜に反映されるまでの間に見せる形にする
  function netaPreview(ev) {
    return { kind: ev.kind, title: ev.title, text: plain(ev.text).slice(0, 160), use: plain(ev.use),
      md: mdClean("## 話\n" + ev.text + "\n\n## どこで使えそうか\n" + ev.use, new Set()) };
  }

  /* ---------- アイデアの種（07_Writing/1_Ideas） ---------- */
  function collectSeeds(files, qtitles) {
    return Object.keys(files).filter(p => p.startsWith("07_Writing/1_Ideas/") && !p.startsWith("07_Writing/1_Ideas/フレーズ/") && p.endsWith(".md") && !stem(p).startsWith("_")).sort().map(p => {
      const [fm, body] = splitFm(files[p]);
      const str = v => typeof v === "string" ? v : "";
      const main = sec(body, "概要").trim() || body.replace(/^# .*\n/, "").trim();
      return { title: stem(p), status: str(fm.status) || "seed", form: str(fm.form),
        d: str(fm.created).slice(0, 10),
        text: plain(main).slice(0, 160),
        md: mdClean(body.replace(/^# .*\n/, ""), qtitles) };
    });
  }

  /* ---------- 小説のフレーズ（07_Writing/1_Ideas/フレーズ） ---------- */
  function collectPhrases(files, qtitles) {
    return Object.keys(files).filter(p => p.startsWith("07_Writing/1_Ideas/フレーズ/") && p.endsWith(".md") && !stem(p).startsWith("_")).sort().map(p => {
      const [fm, body] = splitFm(files[p]);
      const str = v => typeof v === "string" ? v : "";
      const main = sec(body, "フレーズ").trim() || body.replace(/^# .*\n/, "").trim();
      return { title: stem(p), d: str(fm.created).slice(0, 10),
        text: plain(main).slice(0, 200),
        md: mdClean(body.replace(/^# .*\n/, ""), qtitles) };
    });
  }

  /* ---------- 今日の再会の材料 ---------- */
  function hashId(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function collectReunion(files, qtitles, quotes) {
    const items = [];
    const books = Object.keys(files).filter(p => /^05_Library\/Books\/(読書メモ|感想)\//.test(p)).sort();
    for (const p of books) {
      const [fm, body] = splitFm(files[p]);
      const title = stem(p);
      const author = typeof fm.author === "string" ? fm.author : "";
      let where = "";
      for (const block of sec(body, "引用").split(/\n\s*\n/)) {
        let lines = block.split("\n").map(l => l.trim()).filter(l => l && !/^(#|---|【AI)/.test(l));
        if (!lines.length) continue;
        if (/^(p\.?|P\.|location|loc\.?|位置)[\s:：]*[\d\-]+$/i.test(lines[0])) { where = lines[0]; lines = lines.slice(1); }
        if (!lines.length) continue;
        if (lines[0].startsWith("→") && items.length && items[items.length - 1].kind === "book") {
          items[items.length - 1].note = plain(lines.join(" ").replace(/^→\s*/, "")); continue;
        }
        let text = lines.map(l => l.replace(/^>\s?/, "")).join("\n"), note = "";
        const k = text.indexOf("\n→");
        if (k !== -1) { note = text.slice(k + 2); text = text.slice(0, k); }
        items.push({ kind: "book", text: text.trim(), book: title, author, where, note: plain(note) });
        where = "";
      }
      for (const h of ["気づき・考えたこと", "自分の行動に活かすこと", "感想"]) {
        for (const [sh, st] of sections(sec(body, h), 3)) {
          if (sh && st.trim()) {
            const txt = plain(st.split("\n").filter(l => l.trim()).map(l => l.replace(/^[-\s]+/, "").trim()).join(" "));
            if (txt.length > 4) items.push({ kind: "mine", text: txt, label: `『${title}』${h}：${sh}` });
            continue;
          }
          st.split("\n").filter(l => l.startsWith("- ") && l.trim().length > 4)
            .forEach(l => items.push({ kind: "mine", text: plain(l.slice(2)), label: `『${title}』${h}` }));
        }
      }
    }
    Object.keys(files).filter(p => p.startsWith("05_Library/Books/KindleHighlights/")).sort().forEach(p => {
      const [fm, body] = splitFm(files[p]);
      const title = fm["kindle-title"] || stem(p), author = fm["kindle-author"] || "";
      const hl = body.split("## Highlights").pop();
      for (const chunk of hl.split(/\n---\s*\n/)) {
        const t = chunk.trim().replace(/\s*—\s*location:[\s\S]*$/, "").replace(/\s*\^ref-\d+\s*$/, "").trim();
        if (t.length > 6) items.push({ kind: "kindle", text: t, book: title, author });
      }
    });
    Object.keys(files).filter(p => p.startsWith("06_Thoughts/Memos/")).sort().forEach(p => {
      const body = splitFm(files[p])[1].split("\n---\n")[0];
      const lines = [];
      for (const l of body.split("\n")) {
        if (l.startsWith("## 関連")) break;
        if (l.startsWith("# ") || /^\s*(#[^\s#]+\s*)+$/.test(l)) continue;
        lines.push(l);
      }
      const txt = lines.join("\n").trim();
      if (txt.length > 4) items.push({ kind: "memo", text: mdClean(txt, qtitles), title: stem(p) });
    });
    for (const row of (quotes && quotes.items) || []) {
      const [t, who, src, fav, memo, nid, cat] = row.concat(["", "", "", "", "", "", ""]);
      items.push({ kind: "quote", text: t, who, src, fav, note: memo, nid, cat: cat || "", url: nid ? `https://app.notion.com/p/${nid}` : "" });
    }
    items.forEach(it => it.id = it.kind + ":" + hashId(it.text));
    return items;
  }

  /* ---------- 週次レビュー・投資レポート ---------- */
  function collectDocs(files, folder, kind, qtitles) {
    return Object.keys(files).filter(p => p.startsWith(folder + "/") && p.endsWith(".md")).sort().reverse().map(p => {
      let [fm, body] = splitFm(files[p]);
      if (kind === "review") body = body.split(/\n#\s*✍️\s*まさとの欄/)[0].replace(/\n---\s*$/, "");
      const m = body.match(/^# (.+)$/m);
      const title = m ? m[1].trim() : stem(p);
      body = body.replace(/^# .*\n/, "");
      let lead = "", news = "";
      const m2 = body.match(/最重要ニュース[^：:\n]*[：:]\s*(.+)/);
      if (m2) news = plain(m2[1]).slice(0, 120);
      for (const [h, t] of sections(body)) {
        if (/結論|最も重要|発見/.test(h)) {
          for (let l of t.split("\n")) { l = l.trim(); if (l && !/^[>|#]/.test(l)) { lead = plain(l.replace(/^[-*]\s+/, "")); break; } }
          break;
        }
      }
      lead = lead.replace(/^今日の判断[：:]\s*/, "").slice(0, 140);
      const d = stem(p).match(/^(\d{4}-\d{2}-\d{2})/);
      return { file: stem(p), title, lead, news, date: d ? d[1] : "", weekly: /^\d{4}-W\d{2}$/.test(stem(p)),
        range: typeof fm.range === "string" ? fm.range : "", md: mdClean(body, qtitles) };
    });
  }

  /* ---------- GitHub から読む ---------- */
  const WANT = [
    /^03_Projects\/知的活動のタスク\/知的活動のタスク\.md$/,
    /^03_Projects\/思想を書く一年\/(思想を書く一年|創作の始め方と公開先)\.md$/,
    /^03_Projects\/第9回宮城ユネスコ子どもキャンプ\/.*\.md$/,
    /^06_Thoughts\/Questions\/.*\.md$/,
    /^06_Thoughts\/Memos\/.*\.md$/,
    /^06_Thoughts\/Neta\/.*\.md$/,
    /^07_Writing\/1_Ideas\/.*\.md$/,
    /^06_Thoughts\/Reviews\/.*\.md$/,
    /^05_Library\/Books\/(読書メモ|感想|KindleHighlights)\/.*\.md$/,
    /^04_Areas\/Money\/投資\/レポート\/.*\.md$/,
    /^99_System\/reflect-app\/(quotes|terms|brainvault)\.json$/,
    /^99_System\/reflect-app\/inbox\/[^/]+\.json$/,
  ];
  async function gh(cfg, path, accept) {
    const r = await fetch(API + path, { headers: { Authorization: "Bearer " + cfg.token, Accept: accept || "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, cache: "no-store" });
    if (!r.ok) { const e = new Error("GitHub " + r.status); e.status = r.status; throw e; }
    return accept === "application/vnd.github.raw" ? r.text() : r.json();
  }
  async function checkAccess(cfg) {
    return gh(cfg, `/repos/${cfg.repo}`);
  }
  async function load(cfg, cache, onProgress) {
    const [commit] = await gh(cfg, `/repos/${cfg.repo}/commits?per_page=1`);
    const tree = await gh(cfg, `/repos/${cfg.repo}/git/trees/${commit.sha}?recursive=1`);
    const entries = tree.tree.filter(e => e.type === "blob" && WANT.some(re => re.test(e.path)));
    const pages = {};  // Notion の本文（開いたときに読む）
    for (const e of tree.tree) { const m = e.type === "blob" && e.path.match(/^99_System\/reflect-app\/pages\/([0-9a-f]{32})\.md$/); if (m) pages[m[1]] = e.sha; }
    const blobs = cache.blobs || {};
    const next = {};
    const todo = entries.filter(e => !(e.sha in blobs));
    let done = 0;
    onProgress && onProgress(0, todo.length);
    const queue = todo.slice();
    async function worker() {
      while (queue.length) {
        const e = queue.shift();
        blobs[e.sha] = await gh(cfg, `/repos/${cfg.repo}/git/blobs/${e.sha}`, "application/vnd.github.raw");
        done++; onProgress && onProgress(done, todo.length);
      }
    }
    await Promise.all(Array.from({ length: 8 }, worker));
    const files = {};
    for (const e of entries) { files[e.path] = blobs[e.sha].replace(/\r\n?/g, "\n"); next[e.sha] = blobs[e.sha]; }
    cache.blobs = next;
    return { files, pages, commitDate: commit.commit && (commit.commit.committer || commit.commit.author).date, sha: commit.sha };
  }
  function build(files, meta) {
    const today = todayJST();
    const qtitles = new Set(Object.keys(files).filter(p => p.startsWith("06_Thoughts/Questions/")).map(stem));
    let quotes = null;
    try { const q = files["99_System/reflect-app/quotes.json"]; if (q) quotes = JSON.parse(q); } catch (e) {}
    const items = name => { try { const j = JSON.parse(files[`99_System/reflect-app/${name}.json`] || "{}"); return { exported: j.exported || "", items: j.items || [] }; } catch (e) { return { exported: "", items: [] }; } };
    return {
      generated: meta.commitDate || "", today, commit: (meta.sha || "").slice(0, 7),
      tasks: collectTasks(files, today),
      questions: collectQuestions(files, qtitles),
      neta: collectNeta(files, qtitles),
      seeds: collectSeeds(files, qtitles),
      phrases: collectPhrases(files, qtitles),
      reunion: collectReunion(files, qtitles, quotes),
      reviews: collectDocs(files, "06_Thoughts/Reviews", "review", qtitles),
      reports: collectDocs(files, "04_Areas/Money/投資/レポート", "report", qtitles),
      terms: items("terms"),
      brain: items("brainvault"),
      pages: meta.pages || {},
      inbox: Object.keys(files).filter(p => p.startsWith("99_System/reflect-app/inbox/")).sort().map(p => {
        try { const j = JSON.parse(files[p]); return { file: p.split("/").pop(), events: j.events || [] }; } catch (e) { return { file: p.split("/").pop(), events: [] }; }
      }),
    };
  }
  /* ---------- 本文を読む・入力を送る ---------- */
  async function blob(cfg, sha) {
    return (await gh(cfg, `/repos/${cfg.repo}/git/blobs/${sha}`, "application/vnd.github.raw")).replace(/\r\n?/g, "\n");
  }
  async function putFile(cfg, path, text, message) {
    const bytes = new TextEncoder().encode(text);
    let bin = ""; for (const b of bytes) bin += String.fromCharCode(b);
    const r = await fetch(API + `/repos/${cfg.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`, {
      method: "PUT", cache: "no-store",
      headers: { Authorization: "Bearer " + cfg.token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
      body: JSON.stringify({ message, content: btoa(bin) }),
    });
    if (!r.ok) { const e = new Error("GitHub " + r.status); e.status = r.status; throw e; }
    return r.json();
  }
  global.Vault = { load, build, checkAccess, blob, putFile, netaPreview, todayJST, daysBetween, addDays };
})(window);
