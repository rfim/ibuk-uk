/* Backoffice (admin/): the volunteers' workspace.
   Built around the jobs, not the tables: the first screen says what is waiting, each section opens on its own
   queue with the next step as a button, and rows fold out instead of scrolling sideways (most volunteers are on
   a phone). Everything is loaded once and kept in memory, so the badges, counts and lists always agree.
   What each role may read or change is decided in the database (db/schema.sql), not here. */
(() => {
  const { esc, api, session, roles, toast, initials, ago, fmtDate, fmtTime, rupiah, ROOT } = IBUK;
  const app = document.getElementById("app");
  const enc = encodeURIComponent;
  const first = n => String(n || "Ibu").trim().split(/\s+/)[0];
  const chip = (c, l) => `<span class="chip ${c}">${esc(l)}</span>`;
  const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

  const ST = { pending: ["gold", "Menunggu verifikasi"], verified: ["green", "Terverifikasi"], rejected: ["rose", "Belum dapat diterima"] };
  const VOL = { new: ["gold", "Baru masuk"], reviewing: ["gold", "Ditinjau"], accepted: ["green", "Diterima"], not_now: ["", "Belum saat ini"] };
  const STORY = { pending: ["gold", "Menunggu tinjauan"], published: ["green", "Terbit"], hidden: ["", "Disembunyikan"] };
  const ORD = { new: ["gold", "Perlu ongkir"], awaiting_payment: ["gold", "Menunggu pembayaran"], paid: ["green", "Lunas"], printing: ["green", "Dicetak"], shipped: ["green", "Dikirim"], cancelled: ["rose", "Dibatalkan"] };
  const ATT = { in_person: "Hadir langsung", online: "Hadir online", not_attending: "Belum bisa hadir" };
  const TEAMS = ["MomCast", "MomTalk", "MomMeetUp", "MomGuides", "Membership", "Creative Team"];
  const ROLE = {
    super_admin: ["Core team", "Semua bagian, termasuk mengatur peran"],
    membership: ["Membership", "Anggota, relawan, dan grup WhatsApp"],
    stories: ["Cerita", "Meninjau cerita anggota"],
    events: ["Acara", "RSVP dan daftar hadir"],
    content: ["Buku", "Pesanan Rumah di Rantau"],
  };
  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON = {
    ringkasan: ic("M4 11.5 12 4l8 7.5V20h-5v-5H9v5H4z"),
    anggota: ic("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5"),
    relawan: ic("M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"),
    cerita: ic("M4 5h16v11H10l-5 4v-4H4z"),
    acara: ic("M5 6h14v14H5zM5 10h14M9 3v4M15 3v4"),
    buku: ic("M6 4h12v16H6zM9.5 4v16"),
    tautan: ic("M9 15l6-6M10.5 6.5l1-1a4 4 0 0 1 5.7 5.7l-1 1M13.5 17.5l-1 1a4 4 0 0 1-5.7-5.7l1-1"),
    peran: ic("M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"),
  };
  const SEARCH = ic("M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5");

  /* wa.me wants the country code: 07… is read as a UK mobile, 08… as an Indonesian one */
  const waNum = n => { let d = String(n).replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); else if (d.startsWith("07")) d = "44" + d.slice(1); else if (d.startsWith("08")) d = "62" + d.slice(1); return d; };
  const wa = (num, msg) => `https://wa.me/${waNum(num)}?text=${enc(msg)}`;
  const waBtn = (num, msg, label = "WhatsApp", cls = "ghost") => num ? `<a class="btn sm ${cls}" target="_blank" rel="noopener" href="${esc(wa(num, msg))}">${label}</a>` : "";

  async function main() {
    const user = await session();
    if (!user) return location.replace(ROOT + "masuk/?next=admin");
    const rl = await roles();
    const has = r => !r || rl.includes("super_admin") || rl.includes(r);
    if (!rl.length) {
      IBUK.shell("admin");
      app.innerHTML = `<div class="wrap"><div class="narrow"><div class="page-head"><p class="eyebrow">Ruang kerja relawan</p><h1>Belum ada akses</h1><p>Halaman ini untuk tim relawan IBUK. Minta Core team menambahkan peran ke akun ${esc(user.email)}.</p></div><a class="btn ghost" href="${ROOT}anggota/">Ke halaman anggota</a></div></div>`;
      return;
    }
    document.body.classList.add("app", "bo-on");
    app.className = "";
    app.innerHTML = `<div class="wrap" style="padding-top:40px"><div class="skel"></div><div class="skel"></div></div>`;

    /* ---------- data: everything this account may see, loaded once ---------- */
    const D = {}, ERR = {};
    const get = (k, role, path) => { D[k] = []; return has(role) ? api(path).then(r => { D[k] = r || []; }).catch(e => { ERR[k] = e.message; }) : null; };
    await Promise.all([
      get("profiles", "membership", "/profiles?select=*&order=created_at.desc&limit=1000"),
      get("vols", "membership", "/volunteer_applications?select=*&order=created_at.desc&limit=1000"),
      get("links", "membership", "/member_links?select=*&order=sort"),
      get("stories", "stories", "/stories_feed?select=*&source=eq.member&order=created_at.desc&limit=500"),
      get("events", "events", "/events?select=*&order=starts_at.desc"),
      get("rsvps", "events", "/rsvps?select=*&order=created_at.desc&limit=2000"),
      get("orders", "content", "/book_orders?select=*&order=created_at.desc&limit=2000"),
      get("grants", "super_admin", "/member_roles?select=*&order=granted_at"),
    ]);
    const T = { profiles: ["profiles", "user_id"], volunteer_applications: ["vols", "id"], stories: ["stories", "id"], book_orders: ["orders", "id"], rsvps: ["rsvps", "id"] };
    const find = (t, id) => D[T[t][0]].find(x => String(x[T[t][1]]) === String(id));
    async function patch(t, id, body) {
      await api(`/${t}?${T[t][1]}=eq.${enc(id)}`, { method: "PATCH", body });
      Object.assign(find(t, id) || {}, body);
    }

    const sections = [["ringkasan", "Ringkasan"], ["anggota", "Anggota", "membership"], ["relawan", "Relawan", "membership"], ["cerita", "Cerita", "stories"], ["acara", "Acara & RSVP", "events"], ["buku", "Pesanan buku", "content"], ["tautan", "Grup WhatsApp", "membership"], ["peran", "Tim & peran", "super_admin"]].filter(s => has(s[2]));
    const NEEDS = { anggota: ["profiles"], relawan: ["vols"], cerita: ["stories"], acara: ["events", "rsvps"], buku: ["orders"], tautan: ["links"], peran: ["grants", "profiles"] };
    /* what is waiting in each section: [filter that shows it, count, what it is, what to do] */
    const QUEUE = {
      anggota: ["pending", () => D.profiles.filter(p => p.member_status === "pending").length, "pendaftar menunggu verifikasi", "Cek datanya, verifikasi, lalu sapa lewat WhatsApp."],
      relawan: ["new", () => D.vols.filter(v => v.status === "new").length, "pendaftar relawan baru", "Tinjau, lalu arahkan ke divisi yang cocok."],
      cerita: ["pending", () => D.stories.filter(s => s.status === "pending").length, "cerita menunggu tinjauan", "Baca, lalu terbitkan atau sembunyikan."],
      buku: ["new", () => D.orders.filter(o => o.status === "new").length, "pesanan perlu dihitung ongkirnya", "Isi ongkos kirim, lalu kirim rincian ke pemesan."],
    };
    const S = { sec: null, q: "", filter: {}, open: new Set(), flash: "", event: null };

    /* the left menu, in groups; a section's status lists are its sub menu */
    const MENU = [[null, ["ringkasan"]], ["Komunitas", ["anggota", "relawan", "tautan"]], ["Cerita & buku", ["cerita", "buku"]], ["Acara", ["acara"]], ["Pengaturan", ["peran"]]];
    const LABEL = Object.fromEntries(sections.map(s => [s[0], s[1]]));
    const dark = () => document.documentElement.dataset.mode === "dark";
    app.innerHTML = `<div class="bo-app">
      <header class="bo-bar"><button type="button" class="bo-burger" aria-label="Buka menu" aria-expanded="false" aria-controls="bo-side"><span></span><span></span><span></span></button><b id="bo-here">Ruang kerja</b><span class="brand-mark"><img src="${ROOT}assets/mark.png" alt=""></span></header>
      <div class="bo-scrim"></div>
      <aside class="bo-side" id="bo-side">
        <a class="bo-brand" href="#ringkasan"><span class="brand-mark"><img src="${ROOT}assets/mark.png" alt=""></span><span><b>IBUK</b><small>Ruang kerja relawan</small></span></a>
        <nav class="bo-nav" aria-label="Menu ruang kerja"></nav>
        <div class="bo-foot">
          <div class="bo-me"><span class="av">${esc(initials(user.name || user.email))}</span><div><b>${esc(user.name || "Relawan IBUK")}</b><small>${rl.map(r => esc(ROLE[r] ? ROLE[r][0] : r)).join(" · ")}</small></div></div>
          <div class="bo-links"><a href="${ROOT}">Lihat situs ↗</a><a href="${ROOT}anggota/">Halaman anggota</a><button type="button" id="bo-mode">${dark() ? "Mode terang" : "Mode gelap"}</button><button type="button" id="bo-out">Keluar</button></div>
        </div>
      </aside>
      <section class="bo-main bo" id="pane"></section></div>`;
    const shellEl = app.querySelector(".bo-app"), nav = app.querySelector(".bo-nav"), burger = app.querySelector(".bo-burger");
    const drawer = on => { shellEl.classList.toggle("open", on); burger.setAttribute("aria-expanded", String(on)); burger.setAttribute("aria-label", on ? "Tutup menu" : "Buka menu"); };
    burger.addEventListener("click", () => drawer(!shellEl.classList.contains("open")));
    app.querySelector(".bo-scrim").addEventListener("click", () => drawer(false));
    addEventListener("keydown", e => { if (e.key === "Escape") drawer(false); });
    nav.addEventListener("click", e => { if (e.target.closest("a")) drawer(false); });
    app.querySelector("#bo-mode").addEventListener("click", e => {
      const r = document.documentElement; r.dataset.mode = dark() ? "light" : "dark";
      try { localStorage.setItem("ibuk-mode", r.dataset.mode); } catch (err) {}
      e.currentTarget.textContent = dark() ? "Mode terang" : "Mode gelap";
    });
    app.querySelector("#bo-out").addEventListener("click", async () => { await IBUK.signOut(); location.href = ROOT; });
    const pane = app.querySelector("#pane");

    /* ---------- building blocks ---------- */
    const hit = (...v) => !S.q || v.some(x => String(x ?? "").toLowerCase().includes(S.q.toLowerCase()));
    const by = (k, v) => S.filter[k] === "all" || S.filter[k] === v;
    const search = ph => `<label class="bo-search">${SEARCH}<input type="search" id="q" placeholder="${ph}" aria-label="${ph}" value="${esc(S.q)}" autocomplete="off"></label>`;
    const CSV = `<button type="button" class="btn sm ghost" data-act="csv">Unduh CSV</button>`;
    const LIST = `<div id="list"></div>`;
    const cnt = (a, col) => v => a.filter(x => x[col] === v).length;
    const F = {
      anggota: () => { const n = cnt(D.profiles, "member_status"); return [["pending", "Menunggu", n("pending")], ["verified", "Terverifikasi", n("verified")], ["rejected", "Belum diterima", n("rejected")], ["all", "Semua", D.profiles.length]]; },
      relawan: () => { const n = cnt(D.vols, "status"); return [["new", "Baru", n("new")], ["reviewing", "Ditinjau", n("reviewing")], ["accepted", "Diterima", n("accepted")], ["not_now", "Belum saat ini", n("not_now")], ["all", "Semua", D.vols.length]]; },
      cerita: () => { const n = cnt(D.stories, "status"); return [["pending", "Menunggu", n("pending")], ["published", "Terbit", n("published")], ["hidden", "Disembunyikan", n("hidden")], ["all", "Semua", D.stories.length]]; },
      acara: () => { const ev = eventNow(), rs = ev ? D.rsvps.filter(r => r.event_id === ev.id) : [], n = cnt(rs, "attendance"); return [["all", "Semua", rs.length], ["in_person", "Hadir langsung", n("in_person")], ["online", "Online", n("online")], ["not_attending", "Belum bisa hadir", n("not_attending")]]; },
      buku: () => { const n = cnt(D.orders, "status"); return [["new", "Perlu ongkir", n("new")], ["awaiting_payment", "Menunggu bayar", n("awaiting_payment")], ["paid", "Lunas", n("paid")], ["printing", "Dicetak", n("printing")], ["shipped", "Dikirim", n("shipped")], ["cancelled", "Batal", n("cancelled")], ["all", "Semua", D.orders.length]]; },
    };
    const filt = k => `<div class="bo-filters bo-fs" role="group" aria-label="Saring daftar">${F[k]().map(([v, l, n]) => `<a class="tchip" href="#${k}/${v}"${S.filter[k] === v ? ' aria-current="true"' : ""}>${l}<i>${n}</i></a>`).join("")}</div>`;
    const kpis = a => `<div class="kpis">${a.map(([n, l]) => `<div class="kpi"><b>${n}</b><span>${l}</span></div>`).join("")}</div>`;
    const btn = (act, id, label, cls = "", extra = "") => `<button type="button" class="btn sm ${cls}" data-act="${act}" data-id="${esc(id)}" ${extra}>${label}</button>`;
    const dl = pairs => { const p = pairs.filter(([, v]) => v != null && v !== ""); return p.length ? `<dl class="bo-dl">${p.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""; };
    const sel = (cur, map, attr, blank) => `<select ${attr}>${blank ? `<option value="">${blank}</option>` : ""}${Object.entries(map).map(([k, v]) => `<option value="${esc(k)}"${k === cur ? " selected" : ""}>${esc(Array.isArray(v) ? v[1] : v)}</option>`).join("")}</select>`;
    const ctl = (label, html) => `<label>${label}${html}</label>`;
    const save = (t, col, id) => `data-t="${t}" data-col="${col}" data-id="${esc(id)}"`;
    const notes = (t, o) => `<label class="bo-notes">Catatan tim (tidak terlihat oleh pendaftar)<textarea ${save(t, "admin_notes", o.id)} placeholder="Tulis catatan…">${esc(o.admin_notes || "")}</textarea></label>`;
    function row({ key, name, who, sub, tags = "", status = "", acts = "", quote = "", more = "", on = false }) {
      return `<article class="bo-row${on ? " on" : ""}"><div class="bo-row-main"><span class="av">${esc(initials(who || name))}</span>
        <div class="bo-who"><b>${esc(name)}</b><small>${esc(sub)}</small>${tags ? `<div class="bo-tags">${tags}</div>` : ""}</div>
        <div class="bo-acts">${status}${acts}</div></div>
        ${quote ? `<p class="bo-quote">${quote}</p>` : ""}
        ${more ? `<details class="bo-more" data-key="${esc(key)}"${S.open.has(key) ? " open" : ""}><summary>Rincian</summary><div class="bo-detail">${more}</div></details>` : ""}</article>`;
    }
    function rows(items, fn, k) {
      if (!items.length) {
        const waiting = QUEUE[k] && S.filter[k] === QUEUE[k][0];
        return `<div class="bo-empty">${S.q ? `Tidak ada hasil untuk “${esc(S.q)}”.` : waiting ? `<b>Semua beres.</b> Tidak ada yang menunggu di sini.` : "Belum ada data di daftar ini."}${!S.q && S.filter[k] && S.filter[k] !== "all" ? `<br><a class="linkbtn" href="#${k}/all">Lihat semua</a>` : ""}</div>`;
      }
      return `<div class="bo-list">${items.slice(0, 300).map(fn).join("")}</div>${items.length > 300 ? `<p class="muted small" style="margin-top:10px">Menampilkan 300 dari ${items.length}. Gunakan pencarian untuk mempersempit.</p>` : ""}`;
    }

    /* ---------- messages the buttons prepare (the volunteer still presses send in WhatsApp) ---------- */
    const SITE = /^https?:\/\/(localhost|127\.)/.test(ROOT) ? "https://rfim.github.io/ibuk-uk/" : ROOT;
    const msgWelcome = p => `Halo ${first(p.name)}, selamat bergabung di komunitas IBUK! 🤍 Pendaftaran Ibu sudah kami verifikasi. Tautan grup WhatsApp ada di ${SITE}anggota/`;
    const msgVol = v => `Halo ${v.nickname || first(v.full_name)}, terima kasih sudah mendaftar jadi relawan IBUK! 🤍`;
    const total = o => o.qty * o.unit_price_idr + (o.shipping_idr || 0);
    const msgOrder = o => `Halo ${first(o.buyer_name)}, terima kasih sudah memesan buku Rumah di Rantau 🤍\n\nPesanan ${o.ref}\n${o.qty} × ${rupiah(o.unit_price_idr)} = ${rupiah(o.qty * o.unit_price_idr)}\nOngkos kirim: ${rupiah(o.shipping_idr || 0)}\nTotal: ${rupiah(total(o))}`;

    /* ---------- filtered items per section (the list and the CSV use the same) ---------- */
    const eventNow = () => D.events.find(e => e.id === S.event) || D.events[0];
    const ITEMS = {
      anggota: () => D.profiles.filter(p => by("anggota", p.member_status) && hit(p.name, p.email, p.uk_city, p.whatsapp)),
      relawan: () => D.vols.filter(v => by("relawan", v.status) && hit(v.full_name, v.nickname, v.uk_city, v.whatsapp, v.divisions.join(" "))),
      cerita: () => D.stories.filter(s => by("cerita", s.status) && hit(s.author_name, s.author_city, s.title, s.body, s.topic)),
      acara: () => { const ev = eventNow(); return ev ? D.rsvps.filter(r => r.event_id === ev.id && by("acara", r.attendance) && hit(r.full_name, r.potluck)) : []; },
      buku: () => D.orders.filter(o => by("buku", o.status) && hit(o.ref, o.buyer_name, o.buyer_email, o.buyer_whatsapp, o.recipient_name, o.address, o.via_author)),
    };

    /* ---------- lists ---------- */
    const L = {
      anggota: () => rows(ITEMS.anggota(), p => row({
        key: "p" + p.user_id, name: p.name, sub: [p.uk_city, p.study_status, "daftar " + ago(p.created_at)].filter(Boolean).join(" · "),
        tags: (p.core_team_interest ? chip("gold", "Minat core team") : "") + (p.book_writing_interest ? chip("", "Minat menulis buku") : "") + p.community_roles.filter(r => r !== "Peserta").map(r => chip("green", r)).join(""),
        status: S.filter.anggota === "all" ? chip(...ST[p.member_status]) : "",
        acts: (p.member_status === "pending" ? btn("verify", p.user_id, "Verifikasi", "gold") : "") + waBtn(p.whatsapp, p.member_status === "verified" ? msgWelcome(p) : `Halo ${first(p.name)}, `),
        more: dl([["Email", p.email], ["WhatsApp", p.whatsapp], ["Instagram", p.instagram], ["Kota asal", p.home_city_id], ["Area London", p.london_area && p.london_area.split(":")[0]], ["Tiba di UK", p.arrival_year],
          ["Anak", p.children_count != null ? p.children_count + (p.eldest_birth_year ? ` (lahir ${[p.eldest_birth_year, p.youngest_birth_year].filter(Boolean).join("–")})` : "") : ""],
          ["Pendidikan", p.education], ["Latar pekerjaan", p.work_background], ["Hobi", p.hobbies], ["Kampus", [p.university, p.course].filter(Boolean).join(", ")], ["Topik riset", p.research_topic],
          ["Masa studi", [p.study_start, p.study_end].filter(Boolean).join("–")], ["Pendanaan", p.funding], ["Peran di komunitas", p.community_roles.join(", ")], ["Bisa berbagi tentang", p.sharer_topics], ["Keahlian", p.sharer_skills], ["Usulan topik", p.topic_ideas], ["Bio", p.bio]])
          + `<div class="bo-ctl">${ctl("Keanggotaan", sel(p.member_status, ST, save("profiles", "member_status", p.user_id) + " data-re"))}</div>`,
      }), "anggota"),

      relawan: () => rows(ITEMS.relawan(), v => row({
        key: "v" + v.id, name: v.full_name + (v.nickname ? ` (${v.nickname})` : ""), sub: [v.uk_city + (v.arrival_year ? ", sejak " + v.arrival_year : ""), v.activities.join(", "), ago(v.created_at)].join(" · "),
        tags: v.divisions.map(d => chip(v.assigned_team === d ? "dark" : "green", d)).join(""),
        status: S.filter.relawan === "all" ? chip(...VOL[v.status]) : "",
        acts: (v.status === "new" ? btn("vol", v.id, "Mulai tinjau", "gold", 'data-v="reviewing"') : v.status === "reviewing" ? btn("vol", v.id, "Terima", "gold", 'data-v="accepted"') : "") + waBtn(v.whatsapp, msgVol(v)),
        more: dl([["WhatsApp", v.whatsapp], ["Kota", v.uk_city], ["Tiba di UK", v.arrival_year], ["Kegiatan", v.activities.join(", ")], ["Divisi pilihan", v.divisions.join(", ")]])
          + `<div class="bo-ctl">${ctl("Status", sel(v.status, VOL, save("volunteer_applications", "status", v.id) + " data-re"))}${ctl("Ditempatkan di", sel(v.assigned_team, Object.fromEntries(TEAMS.map(t => [t, t])), save("volunteer_applications", "assigned_team", v.id) + " data-re", "Belum ditentukan"))}</div>` + notes("volunteer_applications", v),
      }), "relawan"),

      cerita: () => rows(ITEMS.cerita(), s => row({
        key: "s" + s.id, name: s.author_name || "Tanpa nama", sub: [s.author_city, s.topic, ago(s.created_at), s.status === "published" ? `${s.hug_count} peluk · ${s.reply_count} balasan` : ""].filter(Boolean).join(" · "),
        status: S.filter.cerita === "all" ? chip(...STORY[s.status]) : "",
        acts: (s.status !== "published" ? btn("story", s.id, "Terbitkan", "gold", 'data-v="published"') : "") + (s.status !== "hidden" ? btn("story", s.id, "Sembunyikan", "ghost", 'data-v="hidden"') : ""),
        quote: (s.title ? `<b>${esc(s.title)}</b>\n` : "") + esc(s.body),
      }), "cerita"),

      acara: () => rows(ITEMS.acara(), r => row({
        key: "r" + r.id, name: r.full_name, on: !!r.checked_in_at,
        sub: [ATT[r.attendance] + (r.attendance === "in_person" ? ` · ${r.party_size} orang` : ""), r.potluck ? "Potluck: " + r.potluck : "", r.checked_in_at ? "check-in " + fmtTime(r.checked_in_at) : "RSVP " + ago(r.created_at)].filter(Boolean).join(" · "),
        status: S.filter.acara === "all" && r.attendance !== "in_person" ? chip("", ATT[r.attendance]) : "",
        acts: r.attendance === "in_person" ? btn("checkin", r.id, r.checked_in_at ? "✓ Sudah hadir" : "Check-in", r.checked_in_at ? "" : "ghost", `aria-pressed="${!!r.checked_in_at}"`) : "",
      }), "acara"),

      buku: () => rows(ITEMS.buku(), o => row({
        key: "o" + o.id, name: `${o.ref} · ${o.buyer_name}`, who: o.buyer_name,
        sub: [`${o.qty} eksemplar`, o.shipping_idr != null ? `${rupiah(total(o))} termasuk ongkir` : `${rupiah(o.qty * o.unit_price_idr)} + ongkir`, ago(o.created_at)].join(" · "),
        tags: o.via_author ? chip("", "Via " + o.via_author) : "",
        status: S.filter.buku === "all" ? chip(...ORD[o.status]) : "",
        acts: o.status === "new" ? `<input type="number" class="bo-ship" id="ship-${o.id}" min="0" step="1000" inputmode="numeric" placeholder="Ongkir (Rp)" value="${o.shipping_idr ?? ""}" aria-label="Ongkos kirim ${esc(o.ref)}">` + btn("ship", o.id, "Simpan ongkir", "gold")
          : o.status === "awaiting_payment" ? waBtn(o.buyer_whatsapp, msgOrder(o), "Kirim rincian") + btn("order", o.id, "Tandai lunas", "gold", 'data-v="paid"')
          : o.status === "paid" ? btn("order", o.id, "Tandai dicetak", "gold", 'data-v="printing"')
          : o.status === "printing" ? btn("order", o.id, "Tandai dikirim", "gold", 'data-v="shipped"') : "",
        more: dl([["Penerima", o.recipient_name], ["WhatsApp penerima", o.recipient_whatsapp], ["Alamat kirim", o.address], ["WhatsApp pemesan", o.buyer_whatsapp], ["Email pemesan", o.buyer_email], ["Via penulis", o.via_author], ["Harga buku", `${o.qty} × ${rupiah(o.unit_price_idr)}`], ["Ongkos kirim", o.shipping_idr != null ? rupiah(o.shipping_idr) : "Belum dihitung"]])
          + `<div class="bo-ctl">${ctl("Status", sel(o.status, ORD, save("book_orders", "status", o.id) + " data-re"))}${o.status !== "new" ? ctl("Ongkir (Rp)", `<input type="number" min="0" step="1000" inputmode="numeric" value="${o.shipping_idr ?? ""}" ${save("book_orders", "shipping_idr", o.id)} data-re>`) : ""}${btn("copy", o.id, "Salin alamat", "ghost")}${waBtn(o.buyer_whatsapp, `Halo ${first(o.buyer_name)}, `, "WhatsApp pemesan")}</div>` + notes("book_orders", o),
      }), "buku"),

      tautan: () => `<div class="bo-list">${D.links.map(l => `<article class="bo-row"><div class="bo-row-main"><span class="av">${ICON.tautan}</span><div class="bo-who"><b>${esc(l.label)}</b><small>${esc(l.url)}</small></div><div class="bo-acts"><a class="btn sm ghost" href="${esc(l.url)}" target="_blank" rel="noopener">Buka</a>${btn("dellink", l.key, "Hapus", "danger")}</div></div></article>`).join("") || `<div class="bo-empty" style="border:0">Belum ada tautan grup.</div>`}</div>
        <form id="addlink" class="card bo-form"><h2>Tambah grup</h2><div class="bo-ctl">${ctl("Nama grup", `<input type="text" name="label" placeholder="mis. Grup IBUK UK" required maxlength="80">`)}${ctl("Tautan undangan", `<input type="text" name="url" placeholder="https://chat.whatsapp.com/…" required>`)}<button class="btn sm" type="submit">Tambah</button></div></form>`,

      peran: () => {
        const who = id => D.profiles.find(p => p.user_id === id) || (id === user.id ? { name: user.name, email: user.email } : null);
        const people = [...new Set(D.grants.map(g => g.user_id))];
        return `<div class="bo-list">${people.map(id => {
          const p = who(id), mine = D.grants.filter(g => g.user_id === id).map(g => g.role), rest = Object.keys(ROLE).filter(r => !mine.includes(r));
          return `<article class="bo-row"><div class="bo-row-main"><span class="av">${esc(initials(p ? p.name : "?"))}</span>
            <div class="bo-who"><b>${esc(p ? p.name || p.email : "Akun tanpa data anggota")}${id === user.id ? " (Anda)" : ""}</b><small>${esc(p ? p.email || "" : id)}</small>
              <div class="bo-tags">${mine.map(r => `<span class="chip ${r === "super_admin" ? "dark" : "green"}">${esc(ROLE[r][0])}<button type="button" class="bo-x" data-act="revoke" data-id="${esc(id)}" data-v="${r}" aria-label="Cabut peran ${esc(ROLE[r][0])}">×</button></span>`).join("")}</div></div>
            <div class="bo-acts">${rest.length ? sel("", Object.fromEntries(rest.map(r => [r, ROLE[r][0]])), `data-grant="${esc(id)}" aria-label="Tambah peran"`, "+ Tambah peran") : ""}</div></div></article>`;
        }).join("")}</div>
        <form id="addrole" class="card bo-form"><h2>Beri akses ke anggota lain</h2><p class="muted small">Anggota perlu sudah mengisi pendaftaran agar muncul di daftar ini.</p>
          <div class="bo-ctl">${ctl("Anggota", `<select name="user" required><option value="">Pilih anggota…</option>${D.profiles.filter(p => !people.includes(p.user_id)).sort((a, b) => a.name.localeCompare(b.name)).map(p => `<option value="${esc(p.user_id)}">${esc(p.name)}${p.email ? " · " + esc(p.email) : ""}</option>`).join("")}</select>`)}${ctl("Peran", sel("membership", Object.fromEntries(Object.entries(ROLE).map(([k, v]) => [k, v[0]])), 'name="role"'))}<button class="btn sm" type="submit">Beri akses</button></div></form>
        <dl class="bo-dl bo-legend">${Object.values(ROLE).map(([n, d]) => `<div><dt>${n}</dt><dd>${d}</dd></div>`).join("")}</dl>`;
      },
    };

    /* ---------- section headers ---------- */
    const count = (a, f) => a.filter(f).length;
    const V = {
      ringkasan() {
        const tasks = Object.entries(QUEUE).filter(([k]) => sections.some(s => s[0] === k)).map(([k, [f, n, label, hint]]) => ({ k, f, n: n(), label, hint }));
        const waiting = sum(tasks, t => t.n);
        const ev = has("events") && (D.events.filter(e => new Date(e.starts_at) > Date.now() - 864e5).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))[0] || D.events[0]);
        const rs = ev ? D.rsvps.filter(r => r.event_id === ev.id) : [], ip = rs.filter(r => r.attendance === "in_person");
        const feed = [
          ...D.profiles.map(p => [p.created_at, p.name, "mendaftar jadi anggota", "anggota"]), ...D.vols.map(v => [v.created_at, v.full_name, "mendaftar jadi relawan", "relawan"]),
          ...D.stories.map(s => [s.created_at, s.author_name, "mengirim cerita", "cerita"]), ...D.rsvps.map(r => [r.created_at, r.full_name, "mengisi RSVP", "acara"]),
          ...D.orders.map(o => [o.created_at, o.buyer_name, `memesan ${o.qty} buku`, "buku"]),
        ].sort((a, b) => new Date(b[0]) - new Date(a[0])).slice(0, 8);
        const totals = [has("membership") && [count(D.profiles, p => p.member_status === "verified"), "Anggota terverifikasi"], has("membership") && [count(D.vols, v => v.status === "accepted"), "Relawan diterima"],
          has("stories") && [count(D.stories, s => s.status === "published"), "Cerita anggota terbit"], has("content") && [sum(D.orders.filter(o => o.status !== "cancelled"), o => o.qty), "Buku dipesan"]].filter(Boolean);
        return { title: `Halo, ${esc(first(user.name))}`, sub: waiting ? `Ada ${waiting} hal yang menunggu tim.` : "Tidak ada yang menunggu. Terima kasih sudah menjaga komunitas.",
          body: (tasks.length ? `<h2 class="bo-h">Perlu ditindak</h2><div class="bo-tasks">${tasks.map(t => `<a class="bo-task${t.n ? " hot" : ""}" href="#${t.k}/${t.n ? t.f : "all"}"><b>${t.n}</b><span>${t.label}</span><small>${t.n ? t.hint : "Semua beres."}</small><em>${t.n ? "Kerjakan" : "Lihat daftar"} →</em></a>`).join("")}</div>` : "")
            + (ev ? `<h2 class="bo-h">Acara berikutnya</h2><a class="bo-event" href="#acara"><div><b>${esc(ev.title)}</b><small>${fmtDate(ev.starts_at)} · ${fmtTime(ev.starts_at)}${ev.venue ? " · " + esc(ev.venue) : ""}</small></div><dl><div><dt>${sum(ip, r => r.party_size)}</dt><dd>orang hadir langsung</dd></div><div><dt>${count(rs, r => r.attendance === "online")}</dt><dd>hadir online</dd></div><div><dt>${count(rs, r => r.potluck)}</dt><dd>membawa potluck</dd></div></dl></a>` : "")
            + (totals.length ? `<h2 class="bo-h">Sejauh ini</h2>${kpis(totals)}` : "")
            + (feed.length ? `<h2 class="bo-h">Terbaru</h2><ul class="bo-feed">${feed.map(([t, n, what, k]) => `<li><a href="#${k}/all"><b>${esc(n)}</b> ${what}<time>${ago(t)}</time></a></li>`).join("")}</ul>` : "") };
      },
      anggota() {
        const n = s => count(D.profiles, p => p.member_status === s);
        return { title: "Anggota", sub: "Verifikasi pendaftar baru, lalu sapa mereka lewat WhatsApp.", tools: search("Cari nama, email, atau kota") + CSV,
          body: filt("anggota") + LIST };
      },
      relawan() {
        const n = s => count(D.vols, v => v.status === s);
        return { title: "Relawan", sub: "Tinjau pendaftar relawan dan tempatkan di divisi.", tools: search("Cari nama, kota, atau divisi") + CSV,
          body: filt("relawan") + LIST };
      },
      cerita() {
        const n = s => count(D.stories, x => x.status === s);
        return { title: "Cerita", sub: "Cerita dari anggota tampil di Cerita IBUK setelah diterbitkan.", tools: search("Cari penulis atau isi cerita") + `<a class="btn sm ghost" href="${ROOT}cerita/">Lihat Cerita IBUK</a>`,
          body: filt("cerita") + LIST };
      },
      acara() {
        const ev = eventNow();
        if (!ev) return { title: "Acara & RSVP", sub: "Daftar hadir untuk setiap acara.", body: `<div class="bo-empty">Belum ada acara.</div>` };
        const rs = D.rsvps.filter(r => r.event_id === ev.id), ip = rs.filter(r => r.attendance === "in_person"), n = a => count(rs, r => r.attendance === a), pot = rs.filter(r => r.potluck);
        return { title: "Acara & RSVP", sub: "Daftar hadir, potluck, dan check-in di hari acara.", tools: search("Cari nama") + CSV,
          body: (D.events.length > 1 ? `<div class="bo-filters" role="group" aria-label="Pilih acara">${D.events.map(e => `<button type="button" class="tchip" data-ev="${e.id}" aria-pressed="${e.id === ev.id}">${esc(e.title)}</button>`).join("")}</div>` : "")
            + `<div class="bo-evhead"><b>${esc(ev.title)}</b><small>${fmtDate(ev.starts_at)} · ${fmtTime(ev.starts_at)}${ev.venue ? " · " + esc(ev.venue) : ""}</small>${chip(ev.rsvp_open ? "green" : "", ev.rsvp_open ? "RSVP dibuka" : "RSVP ditutup")}</div>`
            + kpis([[sum(ip, r => r.party_size), "Orang hadir langsung"], [ip.length, "Keluarga hadir langsung"], [n("online"), "Hadir online"], [`${count(ip, r => r.checked_in_at)}/${ip.length}`, "Sudah check-in"]])
            + (pot.length ? `<details class="bo-pot"><summary>Daftar potluck (${pot.length})</summary><ul>${pot.map(r => `<li><b>${esc(r.potluck)}</b> · ${esc(r.full_name)}</li>`).join("")}</ul></details>` : "")
            + filt("acara") + LIST };
      },
      buku() {
        const n = s => count(D.orders, o => o.status === s), live = D.orders.filter(o => o.status !== "cancelled"), paid = D.orders.filter(o => ["paid", "printing", "shipped"].includes(o.status));
        return { title: "Pesanan buku", sub: "Rumah di Rantau: dari hitung ongkir sampai buku dikirim.", tools: search("Cari ref, nama, atau alamat") + CSV,
          body: kpis([[live.length, "Pesanan"], [sum(live, o => o.qty), "Eksemplar"], [sum(paid, o => o.qty), "Eksemplar lunas"], [rupiah(sum(paid, total)), "Dana masuk"]])
            + filt("buku") + LIST };
      },
      tautan: () => ({ title: "Grup WhatsApp", sub: "Tautan ini hanya tampil untuk anggota terverifikasi, di halaman anggota mereka.", body: LIST }),
      peran: () => ({ title: "Tim & peran", sub: "Siapa saja yang bisa membuka ruang kerja ini, dan bagian mana.", body: LIST }),
    };

    /* ---------- render ---------- */
    const CHEV = `<svg class="bo-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
    function renderNav() {
      nav.innerHTML = MENU.map(([g, keys]) => {
        const its = keys.filter(k => LABEL[k]); if (!its.length) return "";
        return `${g ? `<p class="bo-g">${g}</p>` : ""}<ul>${its.map(k => {
          const cur = S.sec === k, n = QUEUE[k] ? QUEUE[k][1]() : 0;
          return `<li${cur ? ' class="on"' : ""}><a class="bo-l" href="#${k}"${cur ? ' aria-current="page"' : ""}>${ICON[k]}<span>${LABEL[k]}</span>${n ? `<i class="bo-n" aria-label="${n} menunggu">${n}</i>` : ""}${F[k] ? CHEV : ""}</a>
            ${F[k] && cur ? `<ul class="bo-sub">${F[k]().map(([v, l, c]) => `<li><a href="#${k}/${v}"${S.filter[k] === v ? ' aria-current="true"' : ""}><span>${l}</span><i>${c}</i></a></li>`).join("")}</ul>` : ""}</li>`;
        }).join("")}</ul>`;
      }).join("");
    }
    function renderList() { const el = pane.querySelector("#list"); if (el && L[S.sec]) el.innerHTML = (S.flash ? `<div class="note bo-flash">${S.flash}</div>` : "") + L[S.sec](); }
    function show(k) {
      if (!LABEL[k]) k = "ringkasan";
      if (S.sec !== k) { S.q = ""; S.open.clear(); S.flash = ""; }
      S.sec = k;
      if (!S.filter[k]) S.filter[k] = QUEUE[k] && QUEUE[k][1]() ? QUEUE[k][0] : "all";
      const v = V[k](), errs = (NEEDS[k] || []).map(x => ERR[x]).filter(Boolean);
      const here = F[k] && (F[k]().find(o => o[0] === S.filter[k]) || [])[1];
      renderNav();
      app.querySelector("#bo-here").textContent = LABEL[k];
      pane.innerHTML = `<header class="bo-top"><div><h1>${v.title}${here ? ` <span class="bo-crumb">${here}</span>` : ""}</h1><p>${v.sub}</p></div>${v.tools ? `<div class="bo-tools">${v.tools}</div>` : ""}</header>${errs.length ? `<p class="note bad">Sebagian data gagal dimuat: ${esc(errs[0])}</p>` : ""}${v.body}`;
      renderList();
    }
    /* #section or #section/status */
    function route() {
      const [k, f] = location.hash.slice(1).split("/");
      if (f && F[k] && F[k]().some(o => o[0] === f)) S.filter[k] = f;
      show(k);
    }

    function download(name, heads, body) {
      const cell = v => { v = v == null ? "" : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      const blob = new Blob(["﻿" + [heads, ...body].map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `ibuk-${name}-${new Date().toISOString().slice(0, 10)}.csv` });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
    const day = d => d ? new Date(d).toISOString().slice(0, 10) : "";
    const CSVS = {
      anggota: () => [["Nama", "Email", "WhatsApp", "Kota", "Area London", "Status di UK", "Peran komunitas", "Minat core team", "Keanggotaan", "Daftar"], ITEMS.anggota().map(p => [p.name, p.email, p.whatsapp, p.uk_city, p.london_area && p.london_area.split(":")[0], p.study_status, p.community_roles.join("; "), p.core_team_interest ? "Ya" : "Tidak", ST[p.member_status][1], day(p.created_at)])],
      relawan: () => [["Nama", "Panggilan", "WhatsApp", "Kota", "Kegiatan", "Divisi pilihan", "Ditempatkan di", "Status", "Catatan", "Daftar"], ITEMS.relawan().map(v => [v.full_name, v.nickname, v.whatsapp, v.uk_city, v.activities.join("; "), v.divisions.join("; "), v.assigned_team, VOL[v.status][1], v.admin_notes, day(v.created_at)])],
      acara: () => [["Nama", "Acara", "Kehadiran", "Jumlah orang", "Potluck", "Check-in", "RSVP"], ITEMS.acara().map(r => [r.full_name, eventNow().title, ATT[r.attendance], r.attendance === "in_person" ? r.party_size : "", r.potluck, r.checked_in_at ? "Ya" : "", day(r.created_at)])],
      buku: () => [["Ref", "Pemesan", "WhatsApp pemesan", "Email", "Jumlah", "Harga buku", "Ongkir", "Total", "Penerima", "WhatsApp penerima", "Alamat", "Via penulis", "Status", "Catatan", "Tanggal"], ITEMS.buku().map(o => [o.ref, o.buyer_name, o.buyer_whatsapp, o.buyer_email, o.qty, o.qty * o.unit_price_idr, o.shipping_idr, o.shipping_idr != null ? total(o) : "", o.recipient_name, o.recipient_whatsapp, o.address, o.via_author, ORD[o.status][1], o.admin_notes, day(o.created_at)])],
    };

    /* ---------- actions (return false = nothing to redraw) ---------- */
    const ACT = {
      async verify(id) { const p = find("profiles", id); await patch("profiles", id, { member_status: "verified" }); S.flash = `<span><b>${esc(p.name)}</b> sudah terverifikasi.</span>${waBtn(p.whatsapp, msgWelcome(p), "Sapa lewat WhatsApp", "")}`; },
      async vol(id, b) { const v = find("volunteer_applications", id); await patch("volunteer_applications", id, { status: b.dataset.v }); S.flash = `<span><b>${esc(v.full_name)}</b>: ${VOL[b.dataset.v][1].toLowerCase()}.</span>${waBtn(v.whatsapp, msgVol(v), "Kabari lewat WhatsApp", "")}`; },
      async story(id, b) { const s = find("stories", id); await patch("stories", id, { status: b.dataset.v }); S.flash = `<span>Cerita <b>${esc(s.author_name)}</b> ${b.dataset.v === "published" ? "sudah terbit" : "disembunyikan"}.</span>`; },
      async checkin(id) { const r = find("rsvps", id); await patch("rsvps", id, { checked_in_at: r.checked_in_at ? null : new Date().toISOString() }); },
      async ship(id) {
        const el = pane.querySelector("#ship-" + id), v = el.value.trim();
        if (v === "" || !(+v >= 0)) { el.focus(); toast("Isi ongkos kirim dulu"); return false; }
        await patch("book_orders", id, { shipping_idr: Math.round(+v), status: "awaiting_payment" });
        const o = find("book_orders", id); S.flash = `<span><b>${esc(o.ref)}</b>: total ${rupiah(total(o))}, menunggu pembayaran.</span>${waBtn(o.buyer_whatsapp, msgOrder(o), "Kirim rincian ke pemesan", "")}`;
      },
      async order(id, b) { const o = find("book_orders", id); await patch("book_orders", id, { status: b.dataset.v }); S.flash = `<span><b>${esc(o.ref)}</b>: ${ORD[b.dataset.v][1].toLowerCase()}.</span>`; },
      async copy(id) { try { await navigator.clipboard.writeText(find("book_orders", id).address); toast("Alamat disalin"); } catch (e) { toast("Tidak bisa menyalin. Salin manual dari rincian."); } return false; },
      async dellink(key) { if (!confirm("Hapus tautan grup ini? Anggota tidak akan melihatnya lagi.")) return false; await api("/member_links?key=eq." + enc(key), { method: "DELETE" }); D.links = D.links.filter(l => l.key !== key); },
      async revoke(id, b) {
        const r = b.dataset.v;
        if (id === user.id && r === "super_admin") { toast("Peran Core team milik sendiri tidak bisa dicabut dari sini."); return false; }
        if (!confirm(`Cabut peran ${ROLE[r][0]} dari akun ini?`)) return false;
        await api(`/member_roles?user_id=eq.${enc(id)}&role=eq.${r}`, { method: "DELETE" }); D.grants = D.grants.filter(g => !(g.user_id === id && g.role === r));
      },
      csv() { const [h, b] = CSVS[S.sec](); if (!b.length) { toast("Tidak ada data untuk diunduh"); return false; } download(S.sec, h, b); return false; },
    };
    async function grant(id, role) { await api("/member_roles", { method: "POST", body: { user_id: id, role } }); D.grants.push({ user_id: id, role, granted_at: new Date().toISOString() }); }

    pane.addEventListener("click", async e => {
      const ev = e.target.closest("[data-ev]"); if (ev) { S.event = +ev.dataset.ev; show("acara"); return; }
      const b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
      b.disabled = true;
      try { S.flash = ""; if (await ACT[b.dataset.act](b.dataset.id, b) !== false) show(S.sec); } catch (err) { toast(err.message); } finally { b.disabled = false; }
    });
    pane.addEventListener("input", e => { if (e.target.id === "q") { S.q = e.target.value.trim(); renderList(); } });
    pane.addEventListener("toggle", e => { const d = e.target; if (d.dataset && d.dataset.key) S.open[d.open ? "add" : "delete"](d.dataset.key); }, true);
    pane.addEventListener("change", async e => {
      const g = e.target.closest("[data-grant]");
      if (g) { if (g.value) try { await grant(g.dataset.grant, g.value); toast("Peran ditambahkan"); show(S.sec); } catch (err) { toast(err.message); g.value = ""; } return; }
      const el = e.target.closest("[data-t]"); if (!el) return;
      const v = el.type === "number" ? (el.value === "" ? null : Math.round(+el.value)) : el.value === "" && el.tagName !== "TEXTAREA" ? null : el.value;
      try { await patch(el.dataset.t, el.dataset.id, { [el.dataset.col]: v }); toast("Tersimpan"); if (el.hasAttribute("data-re")) { S.flash = ""; show(S.sec); } }
      catch (err) { toast(err.message); show(S.sec); }
    });
    pane.addEventListener("submit", async e => {
      e.preventDefault();
      const f = e.target, b = f.querySelector("[type=submit]");
      try {
        b.disabled = true;
        if (f.id === "addlink") {
          const url = f.elements.url.value.trim(), label = f.elements.label.value.trim();
          if (!/^https:\/\//.test(url)) return toast("Tautan harus diawali https://");
          const link = { key: "wa-" + Date.now(), label, url, sort: Date.now() % 100000 };
          await api("/member_links", { method: "POST", body: link }); D.links.push(link); toast("Grup ditambahkan"); show(S.sec);
        } else if (f.id === "addrole") { await grant(f.elements.user.value, f.elements.role.value); toast("Akses diberikan"); show(S.sec); }
      } catch (err) { toast(err.message); } finally { b.disabled = false; }
    });
    addEventListener("hashchange", () => { S.flash = ""; route(); scrollTo(0, 0); });
    route();
  }

  main().catch(e => { app.innerHTML = `<div class="wrap"><div class="narrow"><p class="note bad">Halaman gagal dimuat: ${esc(e.message)}. <button class="linkbtn" onclick="location.reload()">Coba lagi</button></p></div></div>`; });
})();
