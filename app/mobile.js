/* IBUK in app mode (aplikasi/): the same stories, events and member data as the site, in a phone shell.
   Two tabs and one main action, after the BIJA app: Beranda, Tulis (the round button), Anggota.
   On a phone, or installed to the home screen, the shell fills the screen. On a computer the page first
   asks which device to show and draws the app inside that phone, after the Gibeon demo. */
(() => {
  const { esc, api, session, profile, roles, avatar, ago, fmtDate, rupiah, ROOT } = IBUK;
  const enc = encodeURIComponent, mount = document.getElementById("ma"), html = document.documentElement;
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  /* a toast raised while a sheet is open has to sit inside it: an open dialog covers the rest of the page */
  const toast = msg => { IBUK.toast(msg); const t = document.querySelector(".toast"), sh = document.getElementById("ma-sheet"); if (t) (sh && sh.open ? sh : document.body).append(t); };
  const ic = (d, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = {
    home: "M4 11.5 12 4l8 7.5V20h-5v-5H9v5H4z", card: "M3 6h18v12H3zM3 10h18M7 15h4", pen: "M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3",
    phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2", screen: "M3 5h18v11H3zM9 20h6M12 16v4",
    chev: "M9 6l6 6-6 6", down: "M6 9l6 6 6-6", x: "M6 6l12 12M18 6L6 18", users: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19c.4-2.9 2.6-4.5 5.5-4.5s5.1 1.6 5.5 4.5M16 11a2.5 2.5 0 1 0 0-5M17.5 14.7c1.7.5 2.8 1.9 3 4.3",
    cal: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4", book: "M6 4h12v16H6zM9.5 4v16", mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4", heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
    chat: "M4 5h16v11H10l-5 4v-4H4z", link: "M9 15l6-6M10.5 6.5l1-1a4 4 0 0 1 5.7 5.7l-1 1M13.5 17.5l-1 1a4 4 0 0 1-5.7-5.7l1-1", shield: "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z",
    moon: "M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z", globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18", out: "M10 5H5v14h5M14 8l4 4-4 4M18 12H9", share: "M12 15V4m0 0L8 8m4-4l4 4M5 13v6h14v-6",
    fold: "M4 6l8 2 8-2v13l-8 2-8-2zM12 8v13", plus: "M5 5h14v14H5zM12 9v6M9 12h6", check: "M5 12.5l4.5 4.5L19 7.5", dots: "M12 4.6a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM12 17.4a1 1 0 1 0 0 2 1 1 0 0 0 0-2z", get: "M12 4v10m0 0l-4-4m4 4l4-4M5 19h14",
  };

  /* ====================================================================================================
     On a computer: choose a device, then show the app inside it. The app itself runs in the iframe
     (same page, ?framed=1), so its own phone layout and media queries apply unchanged.
     ==================================================================================================== */
  /* Sizes are CSS pixels. iPhone Duo: Apple's published pixel sizes (inner 1878 x 2670, outer 1398 x 2034) at 3x.
     Galaxy Z Fold: the Chrome DevTools preset. Galaxy Z Flip: 1080 x 2640 at its 2.625 density. A device with
     `shut` folds: the frame shows the inner screen when open and the outer one when closed. */
  const DEV = {
    "iphone-15": { name: "iPhone 15 Pro", os: "ios", w: 393, h: 852, r: 54, bar: 50, cut: "pill", home: true },
    "iphone-se": { name: "iPhone SE", os: "ios", w: 375, h: 667, r: 38, bar: 24, cut: "", home: false },
    "iphone-duo": { name: "iPhone Duo", os: "ios", fold: "v", w: 626, h: 890, r: 46, bar: 44, cut: "dot", home: true, shut: { w: 466, h: 678, r: 46, bar: 44, cut: "dot" } },
    "galaxy-s24": { name: "Galaxy S24", os: "android", w: 360, h: 780, r: 40, bar: 36, cut: "dot", home: true },
    "z-flip": { name: "Galaxy Z Flip", os: "android", fold: "h", w: 412, h: 1006, r: 46, bar: 38, cut: "dot", home: true },
    "z-fold": { name: "Galaxy Z Fold", os: "android", fold: "v", w: 690, h: 829, r: 34, bar: 34, cut: "", home: true, shut: { w: 344, h: 882, r: 34, bar: 36, cut: "dot" } },
  };
  const framed = window.self !== window.top;
  const big = matchMedia("(min-width: 700px) and (hover: hover) and (pointer: fine)").matches;
  if (framed) html.classList.add("ma-framed");
  /* the preview and the app inside it are two documents: keep light and dark in step */
  else addEventListener("storage", e => { if (e.key === "ibuk-mode" && e.newValue) html.dataset.mode = e.newValue; });
  /* signing in leaves for Google, which refuses to load inside a frame: those links take the whole window */
  const leave = url => { (framed ? window.top : window).location.href = url; };

  function chooser(onPick, current) {
    const d = document.createElement("dialog");
    d.className = "pv-pick";
    d.setAttribute("aria-labelledby", "pv-h");
    d.innerHTML = `<p class="pv-k">Mode aplikasi</p><h2 id="pv-h">Mau dibuka seperti perangkat apa?</h2>
      <p class="pv-p">Di HP, aplikasi menyesuaikan sendiri. Di komputer, pilih perangkat untuk melihat tampilannya.</p>
      <div class="pv-opts">${Object.entries(DEV).map(([k, v]) => `<button type="button" data-k="${k}"${k === current ? ' aria-current="true"' : ""}><span class="pv-oi">${ic(v.fold ? I.fold : I.phone, 20)}</span><span><b>${v.name}</b><small>${v.w} × ${v.h}${v.shut ? ` · dilipat ${v.shut.w} × ${v.shut.h}` : v.fold ? " · lipat" : ""}</small></span>${ic(I.chev, 16)}</button>`).join("")}
        <button type="button" data-k="full"${current === "full" ? ' aria-current="true"' : ""}><span class="pv-oi dark">${ic(I.screen, 20)}</span><span><b>Sesuaikan browser</b><small>Pakai seluruh jendela</small></span>${ic(I.chev, 16)}</button></div>
      <a class="pv-site" href="${ROOT}">Kembali ke situs IBUK</a>`;
    document.body.append(d);
    d.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (!b) return; store.set("ibuk-device", b.dataset.k); d.close(); d.remove(); onPick(b.dataset.k); });
    d.addEventListener("cancel", e => { if (!current) e.preventDefault(); else setTimeout(() => d.remove()); });
    d.showModal();
  }
  let fit = null;
  function preview(key, folding) {
    const d = DEV[key], shut = !!d.shut && store.get("ibuk-fold") === "shut", v = shut ? { ...d, ...d.shut } : d;
    const label = d.name + (d.shut ? (shut ? " · tertutup" : " · terbuka") : "");
    document.body.classList.add("pv-on");
    mount.innerHTML = `<div class="pv">
      <div class="pv-top"><button type="button" class="pv-pill" id="pv-change"><b>Pratinjau</b>${ic(d.fold ? I.fold : I.phone, 16)}<span>${d.name}</span><small>· ganti</small>${ic(I.down, 14)}</button>
        ${d.shut ? `<button type="button" class="pv-pill" id="pv-fold" aria-pressed="${shut}">${ic(I.fold, 16)}<span>${shut ? "Buka lipatan" : "Lipat"}</span></button>` : ""}</div>
      <div class="pv-box${folding ? " pv-anim " + d.fold : ""}" id="pv-box"><div class="pv-dev" id="pv-dev" style="width:${v.w}px;height:${v.h}px;border-radius:${v.r}px">
        <div class="pv-bar" style="height:${v.bar}px"><span>9:41</span>${v.cut ? `<i class="pv-cut ${v.cut}"></i>` : ""}<span class="pv-sig"><i></i><i></i><i></i><b></b></span></div>
        <iframe title="Aplikasi IBUK di ${label}" src="${location.pathname}?framed=1&os=${d.os}${location.hash}"></iframe>
        ${v.home ? '<i class="pv-home"></i>' : ""}${d.fold && !shut ? `<i class="pv-crease ${d.fold}"></i>` : ""}
      </div></div>
      <p class="pv-cap" id="pv-cap"></p>
      <a class="pv-site" href="${ROOT}">Kembali ke situs IBUK</a>
    </div>`;
    const box = mount.querySelector("#pv-box"), dev = mount.querySelector("#pv-dev"), cap = mount.querySelector("#pv-cap");
    if (fit) removeEventListener("resize", fit);
    fit = () => {
      const W = v.w + 20, H = v.h + 20, s = Math.min(1, (innerHeight - 150) / H, (innerWidth - 40) / W);
      dev.style.transform = `scale(${s})`; box.style.width = W * s + "px"; box.style.height = H * s + "px";
      cap.textContent = `${label} · ${v.w}×${v.h} · ${Math.round(s * 100)}%`;
    };
    fit(); addEventListener("resize", fit);
    mount.querySelector("#pv-change").addEventListener("click", () => chooser(() => location.reload(), key));   /* the choice is stored; a reload starts that view clean */
    mount.querySelector("#pv-fold")?.addEventListener("click", () => { store.set("ibuk-fold", shut ? "open" : "shut"); preview(key, true); });
  }
  function route(key) {
    document.body.classList.remove("pv-on", "ma-wide");
    if (DEV[key]) return preview(key);
    document.body.classList.add("ma-wide");
    start();
    const p = document.createElement("button");
    p.type = "button"; p.className = "pv-pill pv-float"; p.innerHTML = `<b>Tampilan</b>${ic(I.screen, 16)}<span>Browser</span><small>· ganti</small>${ic(I.down, 14)}`;
    p.addEventListener("click", () => chooser(() => location.reload(), "full"));
    document.body.append(p);
  }

  /* ====================================================================================================
     The app
     ==================================================================================================== */
  const EVENT = { title: "Year-End Family Gathering", date: [2026, 12, 20], when: "Minggu, 20 Des · London & Zoom" };
  const TOPICS = ["Cerita", "Merantau", "Pengasuhan", "Sekolah anak", "Studi", "Kerja", "Dapur", "Kesehatan", "Tips"];
  const ST = { pending: ["gold", "Menunggu verifikasi"], verified: ["green", "Anggota terverifikasi"], rejected: ["rose", "Belum dapat diterima"] };
  const VOL = { new: ["gold", "Baru masuk"], reviewing: ["gold", "Ditinjau"], accepted: ["green", "Diterima"], not_now: ["", "Belum saat ini"] };
  const ORD = { new: ["gold", "Menunggu rincian"], awaiting_payment: ["gold", "Menunggu pembayaran"], paid: ["green", "Lunas"], printing: ["green", "Dicetak"], shipped: ["green", "Dikirim"], cancelled: ["rose", "Dibatalkan"] };
  const STORY = { pending: ["gold", "Ditinjau"], published: ["green", "Terbit"], hidden: ["", "Disembunyikan"] };
  const ATT = { in_person: "Hadir langsung", online: "Hadir online", not_attending: "Belum bisa hadir" };
  const chip = (c, l) => `<span class="chip ${c}">${esc(l)}</span>`;
  const first = n => String(n || "Ibu").trim().split(/\s+/)[0];
  const daysTo = ([y, m, d]) => { const n = new Date(); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
  const sid = s => s.source === "book" ? s.slug : "c" + s.id;
  const by = s => s.source === "book" ? "Penulis Rumah di Rantau" : esc(s.author_city || "UK") + " · " + ago(s.published_at || s.created_at);
  const lede = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const c = t.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(" "), n * .6)).replace(/[\s,;:.]+$/, "") + "…"; };
  const head = s => s.title || lede(s.body, 80);

  /* saving the app to the home screen: Android Chrome can offer its own install prompt, everything else gets the steps */
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const OS = new URLSearchParams(location.search).get("os") || (/android/i.test(navigator.userAgent) ? "android" : "ios");
  let offer = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); offer = e; });

  let started = false;
  async function start() {
    if (started) return; started = true;
    mount.innerHTML = `<header class="ma-top">
        <a class="ma-site" href="${ROOT}">Situs</a>
        <span class="ma-brand"><img src="${ROOT}assets/mark.png" alt="" width="30" height="30"><b>IBUK</b></span>
        <button type="button" class="ma-me" data-go="anggota" aria-label="Akun dan kartu anggota">${ic("M12 12a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM5 19.5c.9-3.4 3.6-5.2 7-5.2s6.1 1.8 7 5.2", 20)}</button>
      </header>
      <main class="ma-main" id="ma-view" tabindex="-1"><div class="skel"></div><div class="skel" style="height:300px"></div></main>
      <nav class="ma-nav" aria-label="Bagian aplikasi" data-tab="">
        <span class="ma-glass" aria-hidden="true"><i class="ma-lens"></i><i class="ma-sheen"></i></span>
        <button type="button" class="ma-tab" data-go="beranda">${ic(I.home)}<span>Beranda</span></button>
        <span class="ma-mid"><button type="button" class="ma-fab" data-act="tulis" aria-label="Tulis cerita">${ic(I.pen, 24)}</button><small aria-hidden="true">Tulis</small></span>
        <button type="button" class="ma-tab" data-go="anggota">${ic(I.card)}<span>Anggota</span></button>
      </nav>
      <dialog class="ma-sheet" id="ma-sheet"></dialog>`;
    const view = mount.querySelector("#ma-view"), sheet = mount.querySelector("#ma-sheet"), me = mount.querySelector(".ma-me"), nav = mount.querySelector(".ma-nav");
    const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    const S = { user: null, prof: null, stories: [], mine: new Set(), mem: null, tab: "", failed: "" };

    /* ---------- sheets: the reader, the composer and the member lists slide up over the tab ---------- */
    function open(inner, label) {
      sheet.setAttribute("aria-label", label);
      sheet.innerHTML = `<div class="ma-sh-bar"><i aria-hidden="true"></i><button type="button" class="ma-x" data-act="close" aria-label="Tutup">${ic(I.x, 18)}</button></div><div class="ma-sh-body">${inner}</div>`;
      if (!sheet.open) sheet.showModal();
      sheet.querySelector(".ma-sh-body").scrollTop = 0;
    }
    sheet.addEventListener("click", e => { if (e.target === sheet || e.target.closest('[data-act="close"]')) sheet.close(); });
    const needLogin = () => { toast("Masuk dulu untuk ikut berinteraksi"); setTimeout(() => leave(ROOT + "masuk/?next=aplikasi"), 900); };
    sheet.addEventListener("close", () => { const t = sheet.querySelector(".toast"); if (t) document.body.append(t); });
    if (framed) document.addEventListener("click", e => { const a = e.target.closest('a[href*="/masuk/"], a[href*="/gabung/"]'); if (a) { e.preventDefault(); leave(a.href); } });

    /* with a mouse (the phone preview on a computer) the two carousels are dragged sideways; touch scrolls natively */
    let dragEl = null, dragX = 0, dragS = 0, dragged = false;
    addEventListener("mousedown", e => { dragged = false; dragEl = e.target.closest(".ma-row, .ma-posters"); if (dragEl) { dragX = e.clientX; dragS = dragEl.scrollLeft; } }, true);
    addEventListener("mousemove", e => { if (!dragEl) return; const dx = e.clientX - dragX; if (dragged || Math.abs(dx) > 6) { dragged = true; dragEl.style.scrollSnapType = "none"; dragEl.scrollLeft = dragS - dx; } });
    addEventListener("mouseup", () => { if (!dragEl) return; const el = dragEl; dragEl = null; if (!dragged) return; const item = el.firstElementChild.offsetWidth + 12; el.scrollTo({ left: Math.round(el.scrollLeft / item) * item, behavior: "smooth" }); setTimeout(() => { el.style.scrollSnapType = ""; }, 400); });
    mount.addEventListener("click", e => { if (dragged) { dragged = false; e.preventDefault(); e.stopPropagation(); } }, true);

    /* ---------- Beranda ---------- */
    function prompts() {
      const d = daysTo(EVENT.date), P = [];
      const card = (icon, t, s, b, href, cls = "") => `<a class="ma-pr ${cls}" href="${href}"><span class="ma-pr-i">${icon}</span><span class="ma-pr-t"><b>${t}</b><small>${s}</small></span><span class="ma-pr-b">${b}</span></a>`;
      const st = S.prof && S.prof.member_status;
      if (!S.user) P.push(card(ic(I.users, 20), "Belum jadi anggota?", "Isi formulir, sekitar 5 menit.", "Gabung", ROOT + "gabung/"));
      else if (!S.prof) P.push(card(ic(I.users, 20), "Lengkapi pendaftaran", "Satu formulir singkat lagi.", "Lanjut", ROOT + "gabung/"));
      else if (st === "pending") P.push(card(ic(I.shield, 20), "Pendaftaran sedang diverifikasi", "Biasanya 1–3 hari.", "Lihat", "#anggota"));
      if (d >= 0) P.push(card(`<b class="ma-pr-d">${EVENT.date[2]}<small>Des</small></b>`, EVENT.title, EVENT.when, "RSVP", ROOT + "rsvp/", "ev"));
      P.push(card(`<img src="${ROOT}assets/buku/sampul.jpg" alt="" loading="lazy">`, "Rumah di Rantau", "Buku para ibu · pre-order Rp135.000", "Pesan", ROOT + "buku/", "bk"));
      if (!standalone) P.push(card(ic(I.get, 20), "Pasang IBUK di HP", "Simpan ke layar utama, seperti aplikasi.", "Cara", "#pasang"));
      P.push(card(ic(I.mic, 20), "Mom Cast", "Podcast IBUK, dari ibu untuk ibu.", "Dengar", ROOT + "podcast/"));
      return P.join("");
    }
    function home() {
      const h = new Date().getHours(), d = daysTo(EVENT.date);
      const greet = h < 4 ? "Selamat malam" : h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
      const who = S.prof ? first(S.prof.name) : S.user ? first(S.user.name) : "Ibu";
      const top = S.stories.slice(0, 6), rest = S.stories.slice(6);
      view.innerHTML = `<h1 class="ma-hi">${greet}, ${esc(who)}</h1>
        <p class="ma-sub">${d >= 0 ? `<i></i>${EVENT.title} · ${d === 0 ? "hari ini" : d === 1 ? "besok" : d + " hari lagi"}` : "Cerita, acara, dan kartu anggota dalam satu genggaman."}</p>
        <div class="ma-row" role="group" aria-label="Untuk Ibu">${prompts()}</div>
        <h2 class="ma-h">Cerita terbaru</h2>
        ${S.failed ? `<p class="note bad">Cerita gagal dimuat: ${esc(S.failed)}. <button type="button" class="linkbtn" data-act="reload">Coba lagi</button></p>`
          : !S.stories.length ? `<div class="skel" style="height:320px"></div>`
          : `<div class="ma-posters" id="ma-posters">${top.map((s, i) => `<button type="button" class="ma-po s${i % 4}" data-id="${s.id}">
              <span class="ma-po-by">${avatar(s.author_name, s.photo)}<span><b>${esc(s.author_name)}</b><small>${by(s)}</small></span></span>
              <span class="ma-po-q" aria-hidden="true">“</span>
              <span class="ma-po-k">${esc(s.topic)}</span>
              <span class="ma-po-t">${esc(head(s))}</span>
              ${s.title ? `<span class="ma-po-l">${esc(lede(s.body, 150))}</span>` : ""}
              <span class="ma-po-go">Baca cerita ${ic("M5 12h14M13 6l6 6-6 6", 15)}</span>
            </button>`).join("")}</div>
            <div class="ma-dots" aria-hidden="true">${top.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("")}</div>
            ${rest.length ? `<h2 class="ma-h">Cerita lainnya <small>${rest.length}</small></h2><div class="ma-list">${rest.map(s => `<button type="button" class="ma-li" data-id="${s.id}">${avatar(s.author_name, s.photo)}<span><small>${esc(s.author_name)} · ${esc(s.topic)}</small><b>${esc(head(s))}</b></span>${ic(I.chev, 16)}</button>`).join("")}</div>` : ""}`}`;
      const po = view.querySelector("#ma-posters");
      if (po) po.addEventListener("scroll", () => {
        const w = po.firstElementChild.offsetWidth + 12, n = Math.round(po.scrollLeft / w);
        view.querySelectorAll(".ma-dots i").forEach((x, i) => x.classList.toggle("on", i === n));
      }, { passive: true });
    }

    /* ---------- the reader ---------- */
    function reader(s) {
      const book = s.source === "book", own = S.user && s.author_id === S.user.id;
      open(`<article class="story" data-id="${s.id}">
        <div class="story-head">${avatar(s.author_name, s.photo)}<div class="who"><b>${esc(s.author_name)}</b><small>${by(s)}</small></div><span class="chip ${book ? "dark" : "green"}">${esc(s.topic)}</span></div>
        ${s.status && s.status !== "published" ? `<p style="margin:0 0 10px">${chip("gold", s.status === "pending" ? "Menunggu tinjauan" : "Disembunyikan")}</p>` : ""}
        ${s.title ? `<h3>${esc(s.title)}</h3>` : ""}
        <p class="body">${esc(s.body)}</p>
        ${book ? `<p class="from-book">📖 Cuplikan dari buku <a href="${ROOT}buku/">Rumah di Rantau</a></p>` : ""}
        <div class="story-foot">
          <button type="button" class="hug" aria-pressed="${S.mine.has(s.id)}" aria-label="Peluk cerita ini">${ic(I.heart, 18)}<span>${s.hug_count ? s.hug_count + " " : ""}Peluk</span></button>
          <button type="button" class="rep-btn" aria-expanded="false">${ic(I.chat, 18)}<span>${s.reply_count ? s.reply_count + " " : ""}Balasan</span></button>
          <button type="button" class="share-btn" aria-label="Bagikan tautan cerita">${ic(I.share, 18)}<span>Bagikan</span></button>
          <span class="sp"></span>${own ? `<button type="button" class="btn sm danger" data-act="delete">Hapus</button>` : ""}
        </div>
        <div class="replies" hidden></div>
      </article>`, "Cerita");
    }
    async function replies(art, s) {
      const box = art.querySelector(".replies"); box.hidden = false;
      box.innerHTML = `<p class="small muted">Memuat…</p>`;
      const rs = await api(`/story_replies?select=*&story_id=eq.${s.id}&order=created_at.asc`);
      box.innerHTML = rs.map(r => `<div class="reply">${avatar(r.author_name)}<div class="bub"><b>${esc(r.author_name)} <small class="muted" style="font-weight:400">· ${ago(r.created_at)}</small></b><span>${esc(r.body)}</span></div></div>`).join("")
        + (S.prof ? `<form class="reply-form"><input name="body" maxlength="500" placeholder="Tulis balasan yang hangat…" aria-label="Balasan" required><button class="btn sm" type="submit">Kirim</button></form>`
          : `<p class="small muted" style="margin:0">${S.user ? `<a href="${ROOT}gabung/">Lengkapi pendaftaran</a>` : `<a href="${ROOT}masuk/?next=aplikasi">Masuk</a>`} untuk membalas.</p>`);
      box.querySelector("form")?.addEventListener("submit", async e => {
        e.preventDefault(); const inp = e.target.elements.body; if (!inp.value.trim()) return;
        try { await api("/story_replies", { method: "POST", body: { story_id: s.id, body: inp.value.trim() } }); s.reply_count++; art.querySelector(".rep-btn span").textContent = s.reply_count + " Balasan"; replies(art, s); }
        catch (err) { toast(err.message); }
      });
    }
    sheet.addEventListener("click", async e => {
      const art = e.target.closest(".story"); if (!art) return;
      const s = S.stories.find(x => x.id == art.dataset.id); if (!s) return;
      const hug = e.target.closest(".hug"), rep = e.target.closest(".rep-btn"), sh = e.target.closest(".share-btn"), del = e.target.closest('[data-act="delete"]');
      try {
        if (hug) {
          if (!S.user) return needLogin();
          const on = S.mine.has(s.id);
          if (on) { await api(`/story_hugs?story_id=eq.${s.id}&user_id=eq.${enc(S.user.id)}`, { method: "DELETE" }); S.mine.delete(s.id); s.hug_count--; }
          else { await api("/story_hugs", { method: "POST", body: { story_id: s.id } }); S.mine.add(s.id); s.hug_count++; }
          hug.setAttribute("aria-pressed", String(!on)); hug.querySelector("span").textContent = (s.hug_count ? s.hug_count + " " : "") + "Peluk";
        } else if (rep) {
          const was = rep.getAttribute("aria-expanded") === "true";
          rep.setAttribute("aria-expanded", String(!was));
          if (was) art.querySelector(".replies").hidden = true; else await replies(art, s);
        } else if (sh) {
          const url = new URL(ROOT + "cerita/#" + sid(s), location.href).href;
          if (navigator.share) await navigator.share({ title: s.title || "Cerita IBUK", text: `${s.title || "Cerita"} oleh ${s.author_name}`, url }).catch(() => {});
          else { await navigator.clipboard.writeText(url); toast("Tautan cerita disalin"); }
        } else if (del) {
          if (!confirm("Hapus cerita ini? Tindakan ini tidak bisa dibatalkan.")) return;
          await api(`/stories?id=eq.${s.id}`, { method: "DELETE" }); sheet.close(); toast("Cerita dihapus"); S.mem = null; await load();
        }
      } catch (err) { toast(err.message); }
    });

    /* ---------- Tulis ---------- */
    function compose() {
      if (!S.user) return open(`<div class="ma-ask"><span class="ma-ask-i">${ic(I.pen, 26)}</span><h2>Punya cerita untuk dibagikan?</h2><p>Masuk atau gabung dulu supaya cerita tercatat atas nama Ibu.</p><a class="btn gold block" href="${ROOT}gabung/">Gabung komunitas</a><a class="btn ghost block" href="${ROOT}masuk/?next=aplikasi">Masuk</a></div>`, "Tulis cerita");
      if (!S.prof) return open(`<div class="ma-ask"><span class="ma-ask-i">${ic(I.pen, 26)}</span><h2>Satu langkah lagi sebelum menulis</h2><p>Lengkapi pendaftaran anggota supaya cerita tampil dengan nama dan kota Ibu.</p><a class="btn gold block" href="${ROOT}gabung/">Lengkapi pendaftaran</a></div>`, "Tulis cerita");
      open(`<form class="composer f ma-compose" novalidate>
        <div style="display:flex;gap:12px;align-items:center">${avatar(S.prof.name)}<div><b style="font-size:15px">${esc(S.prof.name)}</b><br><small class="muted">${esc(S.prof.uk_city || "UK")}</small></div></div>
        <input type="text" name="title" maxlength="140" placeholder="Judul (opsional)" aria-label="Judul cerita (opsional)">
        <textarea name="body" maxlength="1000" placeholder="Apa cerita Ibu hari ini?" aria-label="Isi cerita" required></textarea>
        <div class="row2"><select name="topic" aria-label="Topik">${TOPICS.map(t => `<option>${t}</option>`).join("")}</select><span class="count" aria-live="off">0/1000</span><button class="btn sm gold" type="submit">Bagikan</button></div>
        ${S.prof.member_status !== "verified" ? `<p class="note warn" style="margin:0">Keanggotaan Ibu masih ditinjau. Cerita akan tampil untuk semua setelah disetujui tim IBUK.</p>` : ""}
        <p class="small muted" style="margin:0">Cerita tampil untuk publik dengan nama dan kota Ibu. Jangan tulis alamat, nomor telepon, atau nama lengkap anak.</p>
      </form>`, "Tulis cerita");
      const f = sheet.querySelector("form"), cnt = f.querySelector(".count");
      f.elements.body.addEventListener("input", () => { cnt.textContent = f.elements.body.value.length + "/1000"; });
      f.addEventListener("submit", async e => {
        e.preventDefault();
        const body = f.elements.body.value.trim(); if (!body) return f.elements.body.focus();
        try {
          const [s] = await IBUK.busy(e.submitter, () => api("/stories", { method: "POST", body: { body, title: f.elements.title.value.trim() || null, topic: f.elements.topic.value }, prefer: "return=representation" }));
          sheet.close(); toast(s.status === "published" ? "Cerita dibagikan 🤍" : "Cerita terkirim, menunggu tinjauan tim IBUK");
          S.mem = null; await load();
        } catch (err) { toast(err.message); }
      });
      f.elements.body.focus();
    }

    /* ---------- Pasang di HP ---------- */
    function install(os = OS) {
      const step = (n, icon, t, sub) => `<li><b>${n}</b><span><strong>${t}</strong><small>${sub}</small></span><i>${ic(icon, 20)}</i></li>`;
      const G = {
        ios: step(1, I.globe, "Buka halaman ini di Safari", "Dari Instagram: ketuk ⋯ di pojok kanan atas, lalu “Buka di browser”.")
          + step(2, I.share, "Ketuk tombol Bagikan", "Kotak dengan panah ke atas, di bagian bawah layar.")
          + step(3, I.plus, "Pilih “Tambahkan ke Layar Utama”", "Gulir ke bawah kalau belum terlihat. Di iPhone berbahasa Inggris: “Add to Home Screen”.")
          + step(4, I.check, "Ketuk “Tambah”", "Ikon IBUK muncul di layar utama dan terbuka seperti aplikasi."),
        android: step(1, I.globe, "Buka halaman ini di Chrome", "Dari Instagram: ketuk ⋮ di pojok kanan atas, lalu “Buka di Chrome”.")
          + step(2, I.dots, "Ketuk menu ⋮", "Tiga titik di pojok kanan atas Chrome.")
          + step(3, I.get, "Pilih “Tambahkan ke layar utama”", "Bisa juga tertulis “Instal aplikasi”. Di HP berbahasa Inggris: “Add to Home screen”.")
          + step(4, I.check, "Ketuk “Instal”", "Ikon IBUK muncul di layar utama dan terbuka seperti aplikasi."),
      };
      open(`<div class="ma-ins">
        <div class="ma-ins-h"><img src="${ROOT}assets/icon-192.png" alt="" width="56" height="56"><div><h2>Pasang IBUK di HP</h2><p>Gratis, tanpa App Store atau Play Store.</p></div></div>
        <p>Simpan IBUK ke layar utama supaya terbuka seperti aplikasi: layar penuh, tanpa bilah alamat.</p>
        <div class="ma-seg" role="group" aria-label="Jenis HP"><button type="button" data-os="ios" aria-pressed="${os === "ios"}">iPhone</button><button type="button" data-os="android" aria-pressed="${os === "android"}">Android</button></div>
        ${offer && os === "android" ? `<button type="button" class="btn gold block" data-act="pasang-kini">Pasang sekarang</button><p class="small muted" style="margin:0;text-align:center">Atau ikuti langkah berikut:</p>` : ""}
        <ol class="ma-steps">${G[os]}</ol>
        ${standalone ? `<p class="note" style="margin:0">IBUK sudah terpasang di perangkat ini.</p>` : ""}
      </div>`, "Pasang aplikasi");
    }
    sheet.addEventListener("click", async e => {
      const seg = e.target.closest(".ma-seg [data-os]"), now = e.target.closest('[data-act="pasang-kini"]');
      if (seg) install(seg.dataset.os);
      else if (now && offer) { offer.prompt(); const r = await offer.userChoice.catch(() => null); offer = null; if (r && r.outcome === "accepted") { sheet.close(); toast("IBUK terpasang di layar utama 🤍"); } else install("android"); }
    });

    /* ---------- Anggota ---------- */
    const rowBtn = (k, icon, label, n) => `<button type="button" class="ma-rw" data-list="${k}"><i>${ic(icon, 18)}</i><span>${label}</span>${n != null ? `<em>${n}</em>` : ""}${ic(I.chev, 16)}</button>`;
    const rowLink = (href, icon, label, ext) => `<a class="ma-rw" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}><i>${ic(icon, 18)}</i><span>${label}</span>${ic(I.chev, 16)}</a>`;
    const more = () => `<h2 class="ma-h">Jelajahi</h2><div class="ma-rows">${rowLink(ROOT + "acara/", I.cal, "Acara IBUK")}${rowLink(ROOT + "buku/", I.book, "Buku Rumah di Rantau")}${rowLink(ROOT + "podcast/", I.mic, "Mom Cast")}${rowLink(ROOT + "relawan/", I.heart, "Jadi relawan")}${rowLink(ROOT + "tentang/", I.users, "Tentang IBUK")}</div>
      <h2 class="ma-h">Aplikasi</h2><div class="ma-rows"><button type="button" class="ma-rw" data-act="pasang"><i>${ic(I.get, 18)}</i><span>Pasang di layar utama</span>${standalone ? "<em>Terpasang</em>" : ic(I.chev, 16)}</button><button type="button" class="ma-rw" data-act="mode"><i>${ic(I.moon, 18)}</i><span>Mode gelap</span><em>${html.dataset.mode === "dark" ? "Nyala" : "Mati"}</em></button>${rowLink(ROOT, I.globe, "Buka situs lengkap")}${S.user ? `<button type="button" class="ma-rw" data-act="out"><i>${ic(I.out, 18)}</i><span>Keluar</span></button>` : ""}</div>`;
    async function member() {
      if (!S.user) {
        view.innerHTML = `<div class="ma-mc ghost"><small>Kartu anggota</small><b>Belum masuk</b><p>Masuk untuk melihat kartu anggota, grup WhatsApp, RSVP, dan cerita Ibu.</p><span class="ma-mc-b"><a class="btn sm gold" href="${ROOT}masuk/?next=aplikasi">Masuk</a><a class="btn sm ghost" href="${ROOT}gabung/">Gabung komunitas</a></span></div>${more()}`;
        return;
      }
      if (!S.mem) {
        view.innerHTML = `<div class="skel" style="height:170px"></div><div class="skel"></div>`;
        const uid = enc(S.user.id);
        const [links, rs, vol, ord, st, rl] = await Promise.all([
          api("/member_links?select=*&order=sort").catch(() => []),
          api(`/rsvps?select=*,events(title,starts_at,slug)&user_id=eq.${uid}&order=created_at.desc`), api(`/volunteer_applications?select=*&user_id=eq.${uid}&order=created_at.desc`),
          api(`/book_orders?select=*&user_id=eq.${uid}&order=created_at.desc`), api(`/stories_feed?select=*&author_id=eq.${uid}&order=created_at.desc`), roles(),
        ]);
        S.mem = { links, rs, vol, ord, st, rl };
        if (S.tab !== "anggota") return;
      }
      const m = S.mem, p = S.prof, status = p ? p.member_status : null;
      view.innerHTML = `<div class="ma-mc"><small>Kartu anggota</small><b>${esc(p ? p.name : S.user.name || "Ibu")}</b>
          <p>${esc(S.user.email)}${p && p.uk_city ? " · " + esc(p.uk_city) : ""}</p>
          <span class="ma-mc-b">${p ? chip(...ST[status]) : chip("", "Belum mendaftar")}${!p ? `<a class="btn sm gold" href="${ROOT}gabung/">Lengkapi pendaftaran</a>` : ""}</span></div>
        <h2 class="ma-h">Milik saya</h2><div class="ma-rows">${rowBtn("grup", I.link, "Grup WhatsApp", status === "verified" ? m.links.length : null)}${rowBtn("acara", I.cal, "Acara dan RSVP saya", m.rs.length)}${rowBtn("cerita", I.chat, "Cerita saya", m.st.length)}${rowBtn("buku", I.book, "Pesanan buku", m.ord.length)}${rowBtn("relawan", I.heart, "Pendaftaran relawan", m.vol.length)}${m.rl.length ? rowLink(ROOT + "admin/", I.shield, "Ruang kerja relawan") : ""}</div>${more()}`;
    }
    function list(k) {
      const m = S.mem, p = S.prof, verified = p && p.member_status === "verified";
      const item = (icon, name, sub, right = "") => `<div class="ma-it"><i>${ic(icon, 18)}</i><span><b>${esc(name)}</b><small>${esc(sub)}</small></span>${right}</div>`;
      const wrap = (title, sub, items, empty, href, cta) => `<div class="ma-ls"><h2>${title}</h2><p>${sub}</p>${items.length ? items.join("") : `<p class="ma-empty">${empty}</p>`}<a class="btn gold block" href="${href}">${cta}</a></div>`;
      const L = {
        grup: () => `<div class="ma-ls"><h2>Grup WhatsApp</h2><p>Tautan grup khusus anggota. Mohon tidak dibagikan ke luar komunitas.</p>${
          !p ? `<p class="ma-empty">Tautan grup tersedia setelah Ibu mendaftar.</p><a class="btn gold block" href="${ROOT}gabung/">Daftar jadi anggota</a>`
          : !verified ? `<p class="ma-empty"><b>Sebentar lagi.</b> Tautan muncul di sini setelah tim Membership memverifikasi pendaftaran Ibu (biasanya 1–3 hari).</p>`
          : m.links.length ? m.links.map(l => item(I.link, l.label, "Khusus anggota terverifikasi", `<a class="btn sm gold" href="${esc(l.url)}" target="_blank" rel="noopener">Buka</a>`)).join("")
          : `<p class="ma-empty">Tautan grup akan segera ditambahkan tim Membership.</p>`}</div>`,
        acara: () => wrap("Acara saya", "RSVP yang sudah Ibu kirim.", m.rs.map(r => item(I.cal, r.events.title, fmtDate(r.events.starts_at), chip(r.attendance === "not_attending" ? "" : "green", ATT[r.attendance]))), "Belum ada RSVP.", ROOT + "rsvp/", "RSVP acara berikutnya"),
        cerita: () => wrap("Cerita saya", "Cerita baru tampil setelah ditinjau tim.", m.st.map(s => item(I.chat, head(s), `${ago(s.created_at)} · ${s.hug_count} peluk · ${s.reply_count} balasan`, chip(...STORY[s.status]))), "Belum ada cerita. Setiap ibu punya cerita.", "#tulis", "Tulis cerita"),
        buku: () => wrap("Pesanan buku", "Rumah di Rantau: kisah para ibu Indonesia di Inggris Raya.", m.ord.map(o => item(I.book, `${o.ref} · ${o.qty} eksemplar`, rupiah(o.qty * o.unit_price_idr) + (o.shipping_idr != null ? ` + ongkir ${rupiah(o.shipping_idr)}` : " + ongkir"), chip(...ORD[o.status]))), "Belum ada pesanan.", ROOT + "buku/", "Pesan buku"),
        relawan: () => wrap("Pendaftaran relawan", "Divisi yang Ibu minati dan statusnya.", m.vol.map(v => item(I.heart, v.divisions.join(", "), "Dikirim " + ago(v.created_at) + (v.assigned_team ? " · " + v.assigned_team : ""), chip(...VOL[v.status]))), "Punya waktu dan semangat untuk berbagi?", ROOT + "relawan/", "Daftar jadi relawan"),
      };
      if (L[k]) open(L[k](), "Milik saya");
    }

    /* ---------- tabs ---------- */
    function show(t) {
      if (t === "tulis" || t === "pasang") { history.replaceState(null, "", location.pathname + location.search + (S.tab === "anggota" ? "#anggota" : "")); if (!S.tab) show("beranda"); return t === "tulis" ? compose() : install(); }
      if (t !== "anggota") t = "beranda";
      S.tab = t;
      if (nav.dataset.tab !== t) { nav.dataset.tab = t; replay(nav, "go"); }   /* the glass lens slides to the tab and a sheen crosses the bar */
      mount.querySelectorAll(".ma-tab").forEach(b => { if (b.dataset.go === t) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
      (t === "anggota" ? member() : Promise.resolve(home())).catch(e => { view.innerHTML = `<p class="note bad">Halaman gagal dimuat: ${esc(e.message)}. <button type="button" class="linkbtn" data-act="reload">Coba lagi</button></p>`; });
      view.scrollTop = 0; scrollTo(0, 0);
    }
    mount.addEventListener("click", async e => {
      const go = e.target.closest("[data-go]"), act = e.target.closest("[data-act]"), st = e.target.closest(".ma-po, .ma-li"), ls = e.target.closest("[data-list]");
      if (go) { if (location.hash.slice(1) === go.dataset.go || (!location.hash && go.dataset.go === "beranda")) show(go.dataset.go); else location.hash = go.dataset.go === "beranda" ? "" : go.dataset.go; }
      else if (st) { const s = S.stories.find(x => x.id == st.dataset.id); if (s) reader(s); }
      else if (ls) list(ls.dataset.list);
      else if (act) {
        const a = act.dataset.act;
        if (a === "tulis") { if (act.classList.contains("ma-fab")) replay(act, "pop"); compose(); }
        else if (a === "pasang") install();
        else if (a === "reload") location.reload();
        else if (a === "mode") { html.dataset.mode = html.dataset.mode === "dark" ? "light" : "dark"; store.set("ibuk-mode", html.dataset.mode); show(S.tab); }
        else if (a === "out") { await IBUK.signOut(); location.reload(); }
      }
    });
    /* a link to #tulis from inside a sheet (the empty "Cerita saya" list) closes the sheet and opens the composer */
    sheet.addEventListener("click", e => { if (e.target.closest('a[href="#tulis"]')) { e.preventDefault(); sheet.close(); compose(); } });
    addEventListener("hashchange", () => show(location.hash.slice(1)));

    async function load() {
      try { S.stories = (await api("/stories_feed?select=*&order=published_at.desc.nullsfirst,created_at.desc&limit=100")).filter(s => s.status === "published" || !s.status); S.failed = ""; }
      catch (e) { S.failed = e.message; }
      if (S.tab === "beranda") home();
    }
    [S.user, S.prof] = await Promise.all([session(), profile().catch(() => null)]);
    if (S.user) { me.innerHTML = `<span>${esc(IBUK.initials(S.prof ? S.prof.name : S.user.name))}</span>`; me.classList.add("in"); api("/story_hugs?select=story_id&user_id=eq." + enc(S.user.id)).then(r => { S.mine = new Set(r.map(x => x.story_id)); }).catch(() => {}); }
    show(location.hash.slice(1));
    load();
  }

  const saved = store.get("ibuk-device");
  if (framed || !big) start();
  else if (saved && (DEV[saved] || saved === "full")) route(saved);
  else { document.body.classList.add("pv-on"); chooser(route, null); }
})();
