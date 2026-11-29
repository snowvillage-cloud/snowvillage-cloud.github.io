// Fetches the form-response CSV and normalizes it into window.GROUPS-shaped objects.
// Columns are located by header keyword (not position), so reordering or adding
// form questions does not break the page.
(() => {
  // RFC4180-ish parser: quoted fields, escaped quotes, newlines inside quotes.
  function parseCSV(text) {
    const rows = []; let row = [], f = "", q = false;
    text = text.replace(/^\uFEFF/, "");
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(f); rows.push(row); row = []; f = "";
      } else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => r.some(v => v.trim()));
  }

  const COLS = {
    ts: "タイムスタンプ", name: "ユーザーグループ名", catch: "キャッチコピー",
    jobs: "対象職種", domains: "対象領域", levels: "対象レベル", venue: "開催場所",
    activities: "主な活動", organizers: "幹事", story: "なぜこのユーザーグループ",
    main: "メイン活動", change: "こんなことが起こる", message: "運営・メンバーからのメッセージ",
    techplay: "TECH PLAY", blog: "ブログURL", youtube: "動画", channels: "チャンネル名", sns: "SNS",
    // 「運営に伝えたいこと」列は内部向けのため読み込まない
  };

  const LEVELS = ["初心者", "初級", "中級", "上級"];
  const VENUES = ["オンライン", "対面", "ハイブリッド"];
  const ACTIVITIES = { "イベント・勉強会": "イベント・勉強会", "YouTube": "YouTube・動画配信", "Slack": "Slackコミュニティ", "オンラインコンテンツ": "コンテンツ制作" };
  const DOMAINS = {
    "アーキテクチャ": "アーキテクチャ・基盤", "AI/ML": "AI/ML・データサイエンス", "ビジネス活用": "ビジネス活用",
    "業界特化": "業界特化", "Snowflake全般": "Snowflake全般", "データマネジメント": "データマネジメント",
    "アプリケーション開発": "アプリ開発", "地域": "地域コミュニティ",
  };
  const NONE = new Set(["", "なし", "無し", "-", "ー"]);

  const split = s => s.split(/[,、\n]/).map(x => x.trim()).filter(x => x && !NONE.has(x));
  const mapped = (s, t) => Object.entries(t).filter(([k]) => s.includes(k)).map(([, v]) => v);
  const urls = s => s.match(/https?:\/\/[^\s、,]+/g) || [];
  const cleanName = s => (s.match(/「(.+?)」/) || [, s])[1].trim();

  function toGroups(rows) {
    // Match on the first line only: later lines hold 記入例 text that can contain other columns' keywords.
    const header = rows[0].map(h => h.split("\n")[0].trim());
    const idx = {};
    for (const [k, kw] of Object.entries(COLS)) idx[k] = header.findIndex(h => h.includes(kw));
    const get = (r, k) => (idx[k] >= 0 ? (r[idx[k]] || "") : "").trim();

    const byName = new Map();
    for (const r of rows.slice(1)) {
      const name = cleanName(get(r, "name"));
      if (!name) continue;
      const lv = get(r, "levels"), sns = get(r, "sns");
      const g = {
        ts: Date.parse(get(r, "ts").replace(/\//g, "-").replace(" ", "T")) || 0,
        name, catch: get(r, "catch"),
        jobs: get(r, "jobs").includes("全職種") ? ["全職種"] : split(get(r, "jobs")),
        jobsRaw: get(r, "jobs"),
        domains: mapped(get(r, "domains"), DOMAINS),
        levels: lv.includes("全レベル") ? LEVELS.slice() : LEVELS.filter(l => lv.includes(l)),
        venues: VENUES.filter(v => get(r, "venue").includes(v)),
        activities: mapped(get(r, "activities"), ACTIVITIES),
        organizers: get(r, "organizers").split("\n").map(x => x.trim()).filter(Boolean),
        story: get(r, "story"), main: get(r, "main"), change: get(r, "change"), message: get(r, "message"),
        techplay: urls(get(r, "techplay")), blog: urls(get(r, "blog")), youtube: urls(get(r, "youtube")),
        channels: split(get(r, "channels")),
        sns: NONE.has(sns) ? "" : sns,
      };
      // 同じグループ名で再回答された場合は最新の回答を採用
      const prev = byName.get(name);
      if (!prev || g.ts >= prev.ts) byName.set(name, g);
    }
    return [...byName.values()];
  }

  window.loadGroups = async () => {
    const url = (window.SV_CONFIG && window.SV_CONFIG.csvUrl) || "data.csv";
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`CSVの取得に失敗しました (${res.status})`);
    return toGroups(parseCSV(await res.text()));
  };
})();
