/* IBUK shared client: Neon Auth session + Neon Data API (PostgREST) + page shell.
   These two URLs are public endpoints, not secrets. Access is decided in the database
   (grants + row-level security, see db/schema.sql). */
const IBUK = (() => {
  const AUTH = "https://ep-rough-water-bjah9yg8.neonauth.c-3.eu-west-2.aws.neon.tech/ibuk/auth";
  const API = "https://ep-rough-water-bjah9yg8.apirest.c-3.eu-west-2.aws.neon.tech/ibuk/rest/v1";
  const ROOT = document.currentScript.src.replace(/app\/ibuk\.js.*$/, "");

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const initials = n => String(n || "?").split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
  const rupiah = n => "Rp" + Number(n).toLocaleString("id-ID");
  const fmtDate = (d, o) => new Date(d).toLocaleDateString("id-ID", o || { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const fmtTime = d => new Date(d).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }).replace(":", ".");
  function ago(d) {
    const s = (Date.now() - new Date(d)) / 1000;
    if (s < 60) return "baru saja";
    if (s < 3600) return Math.floor(s / 60) + " mnt lalu";
    if (s < 86400) return Math.floor(s / 3600) + " jam lalu";
    if (s < 604800) return Math.floor(s / 86400) + " hari lalu";
    return fmtDate(d, { day: "numeric", month: "short", year: "numeric" });
  }
  const avatar = (name, photo) => `<span class="av" aria-hidden="true">${photo ? `<img src="${esc(ROOT + photo)}" alt="" loading="lazy">` : esc(initials(name))}</span>`;

  /* ---------- auth ---------- */
  let user = null, jwt = null, jwtExp = 0, anon = null, anonExp = 0, sessionP = null;
  async function authFetch(path, opt = {}) {
    return fetch(AUTH + path, { credentials: "include", ...opt, headers: { "Content-Type": "application/json", ...(opt.headers || {}) } });
  }
  function session(force) {
    if (!sessionP || force) sessionP = (async () => {
      try {
        const r = await authFetch("/get-session");
        const j = r.ok ? await r.json() : null;
        const t = r.headers.get("set-auth-jwt");
        if (j && j.user) { user = j.user; if (t) { jwt = t; jwtExp = Date.now() + 12 * 60e3; } }
        else { user = null; jwt = null; }
      } catch (e) { user = null; jwt = null; }
      return user;
    })();
    return sessionP;
  }
  async function token() {
    await session();
    if (user) {
      if (!jwt || Date.now() > jwtExp) {
        const r = await authFetch("/token");
        if (r.ok) { jwt = (await r.json()).token; jwtExp = Date.now() + 12 * 60e3; } else { user = null; jwt = null; }
      }
      if (jwt) return jwt;
    }
    if (!anon || Date.now() > anonExp) {
      const j = await (await authFetch("/token/anonymous")).json();
      anon = j.token; anonExp = (j.expires_at ? j.expires_at * 1000 : Date.now() + 10 * 60e3) - 60e3;
    }
    return anon;
  }
  const AUTH_MSG = {
    INVALID_EMAIL_OR_PASSWORD: "Email atau kata sandi salah.",
    USER_ALREADY_EXISTS: "Email ini sudah terdaftar. Silakan masuk.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email ini sudah terdaftar. Silakan masuk.",
    PASSWORD_TOO_SHORT: "Kata sandi minimal 8 karakter.",
    INVALID_EMAIL: "Format email belum benar.",
  };
  async function authPost(path, body) {
    const r = await authFetch(path, { method: "POST", body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(AUTH_MSG[j.code] || j.message || "Terjadi kesalahan. Coba lagi.");
    return j;
  }
  async function afterSignIn() {
    const u = await session(true);
    if (!u) throw new Error("Browser ini memblokir cookie login lintas situs. Buka halaman ini di Chrome, atau izinkan cookie pihak ketiga untuk situs ini, lalu coba lagi.");
    return u;
  }
  const signUp = async (name, email, password) => { await authPost("/sign-up/email", { name, email, password }); return afterSignIn(); };
  const signIn = async (email, password) => { await authPost("/sign-in/email", { email, password }); return afterSignIn(); };
  const signOut = async () => { try { await authPost("/sign-out", {}); } catch (e) {} user = null; jwt = null; sessionP = null; };
  async function google(returnTo) {
    const j = await authPost("/sign-in/social", { provider: "google", callbackURL: returnTo || location.href });
    if (j.url) location.href = j.url;
  }

  /* ---------- data api ---------- */
  async function api(path, { method = "GET", body, prefer } = {}) {
    const t = await token();
    const r = await fetch(API + path, {
      method,
      headers: { Authorization: "Bearer " + t, ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(prefer ? { Prefer: prefer } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (r.status === 204) return null;
    const txt = await r.text();
    const j = txt ? JSON.parse(txt) : null;
    if (!r.ok) {
      const e = new Error(friendly(j)); e.code = j && j.code; e.status = r.status; throw e;
    }
    return j;
  }
  function friendly(j) {
    if (!j) return "Terjadi kesalahan. Coba lagi.";
    if (j.code === "P0001") return j.message;
    if (j.code === "23514") return "Ada isian yang belum sesuai. Mohon periksa kembali.";
    if (j.code === "23505") return "Data ini sudah pernah dikirim.";
    if (j.code === "42501") return "Anda belum punya akses untuk ini.";
    return j.message || "Terjadi kesalahan. Coba lagi.";
  }
  const rpc = (fn, p) => api("/rpc/" + fn, { method: "POST", body: { p } });
  let profileP = null;
  function profile(force) {
    if (!profileP || force) profileP = session().then(u => u ? api("/profiles?select=*&user_id=eq." + encodeURIComponent(u.id)).then(r => r[0] || null) : null);
    return profileP;
  }
  const roles = () => session().then(u => u ? api("/member_roles?select=role&user_id=eq." + encodeURIComponent(u.id)).then(r => r.map(x => x.role)) : []);

  /* ---------- shell ---------- */
  function toast(msg) {
    let t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 3200);
  }
  /* ---------- header ---------- */
  /* Same header on every page (styles.css .nav): pill nav with the logo in the middle, Masuk + Gabung on
     the right while signed out, and the menu button on small screens.
     Each of the three menus opens a card, like the Tenang AI header: a heading on the left, picture cards,
     and a foot row of smaller links. Text is [Indonesian, English]; `p` is the page a link belongs to. */
  const SIJ = "https://rfim.github.io/stirring-up-joy/";   /* Stirring Up Joy has its own site; we only link out */
  const MENU = {
    cerita: { label: ["Cerita IBUK", "IBUK Stories"], href: "cerita/", pages: ["cerita", "buku", "podcast"],
      head: ["Setiap ibu punya cerita.", "Every mother has a story."],
      cards: [
        { h: "cerita/", p: "cerita", e: ["Baca", "Read"], t: ["Cerita para ibu", "Mothers' stories"], w: [["baca", "cerita"], ["read the", "stories"]], pol: ["cerita/rima-nadhira", "cerita/kiki-ramiza"] },
        { h: "cerita/#composer", e: ["Tulis", "Write"], t: ["Cerita Anda", "Your own story"], w: [["tulis", "ceritamu"], ["write", "yours"]], obj: "note" },
        { h: "buku/", p: "buku", e: ["Buku", "Book"], t: ["Rumah di Rantau", "Rumah di Rantau"], w: [["rumah di", "rantau"], ["rumah di", "rantau"]], obj: "book" },
        { h: "podcast/", p: "podcast", e: ["Podcast", "Podcast"], t: ["Mom Cast", "Mom Cast"], w: [["mom", "cast"], ["mom", "cast"]], obj: "mic" },
      ],
      foot: [{ h: "cerita/?topik=buku", t: ["Cerita dari buku", "Stories from the book"] }, { h: "layanan/", p: "layanan", t: ["Semua layanan", "All services"] }] },
    tentang: { label: ["Tentang", "About"], href: "tentang/", pages: ["tentang", "visi-misi", "identitas", "program", "tanya-jawab", "layanan"],
      head: ["Jauh dari rumah, tidak sendirian.", "Far from home, never alone."],
      cards: [
        { h: "tentang/", p: "tentang", e: ["Komunitas", "Community"], t: ["Apa itu IBUK?", "What is IBUK?"], w: [["apa itu", "IBUK?"], ["what is", "IBUK?"]], obj: "mark" },
        { h: "visi-misi/", p: "visi-misi", e: ["Arah", "Direction"], t: ["Visi & misi", "Vision & mission"], w: [["visi", "& misi"], ["vision", "& mission"]], obj: "spark" },
        { h: "identitas/", p: "identitas", e: ["Identitas", "Identity"], t: ["Cerita di balik logo", "The story behind the logo"], w: [["makna", "logo"], ["logo", "story"]], obj: "plate" },
        { h: "program/", p: "program", e: ["Kegiatan", "Activities"], t: ["Program", "Programmes"], w: [["enam", "program"], ["six", "teams"]], pills: ["Talks", "Guides", "Meet-up"] },
      ],
      foot: [{ h: "tanya-jawab/", p: "tanya-jawab", t: ["Tanya jawab", "FAQ"] }, { h: "layanan/", p: "layanan", t: ["Semua layanan", "All services"] }] },
    tim: { label: ["Tim", "Team"], href: "tim/", pages: ["tim", "relawan"],
      head: ["Dari ibu, untuk ibu.", "By mothers, for mothers."],
      cards: [
        { h: "tim/", p: "tim", e: ["Relawan", "Volunteers"], t: ["Semua tim", "All teams"], w: [["kenalan", "tim IBUK"], ["meet the", "team"]], pol: ["team/weca-naziah", "team/rezania-mochtar"] },
        { h: "tim/#team-core", e: ["Pengurus", "Committee"], t: ["Tim inti", "Core team"], w: [["core", "team"], ["core", "team"]], pol: ["team/dhita-nabella", "team/btary-aktrisa"] },
        { h: "relawan/", p: "relawan", e: ["Ikut serta", "Take part"], t: ["Jadi relawan", "Become a volunteer"], w: [["call for", "volunteer"], ["call for", "volunteer"]], obj: "circle" },
      ],
      foot: [["membership", "Membership"], ["creative", "Creative"], ["cast", "Cast"], ["guides", "Guides"], ["talks", "Talks"], ["meetup", "Meet-up"]].map(([k, n]) => ({ h: "tim/#team-" + k, t: [n, n] })) },
  };
  /* the object on each poster */
  const OBJ = {
    note: '<svg class="mm-o o-note" viewBox="0 0 60 66"><rect x="4" y="6" width="42" height="54" rx="4" fill="#f3f0e6"/><path d="M12 20h26M12 29h26M12 38h17" stroke="#205035" stroke-width="2.4" stroke-linecap="round" opacity=".55"/><g transform="rotate(38 44 34)"><rect x="40" y="8" width="9" height="40" rx="2" fill="#ecb53c"/><path d="M40 48h9l-4.5 9z" fill="#f3f0e6"/><path d="M43 53.5h3l-1.5 3.5z" fill="#1d2a21"/><rect x="40" y="8" width="9" height="6" rx="2" fill="#d8336e"/></g></svg>',
    mic: '<svg class="mm-o o-mic" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#ecb53c"/><g fill="none" stroke="#205035" stroke-width="3.2" stroke-linecap="round"><rect x="26" y="15" width="12" height="22" rx="6" fill="#205035"/><path d="M19 32a13 13 0 0 0 26 0M32 45v6"/></g><g fill="none" stroke="#ecb53c" stroke-width="2.6" stroke-linecap="round" opacity=".7"><path d="M4 22a30 30 0 0 0 0 20"/><path d="M60 22a30 30 0 0 1 0 20"/></g></svg>',
    spark: '<svg class="mm-o o-spark" viewBox="0 0 64 64"><path d="M30 4c2 14 6 18 20 20-14 2-18 6-20 20-2-14-6-18-20-20 14-2 18-6 20-20z" fill="#ecb53c"/><path d="M52 38c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9z" fill="#f3f0e6"/><circle cx="12" cy="50" r="3.5" fill="#d8336e"/></svg>',
  };
  /* English for everything the shell draws; app.js adds these to its dictionary on pages with the ID/EN switch */
  const navEN = { "nav.tentang": "About", "nav.tim": "Team", "nav.acara": "Events", "nav.app": "App mode", "ft.app": "App mode", "ft.home": "Home", "ft.services": "Services", "ft.faq": "FAQ", "ft.sij": "Stirring Up Joy · order food" };
  Object.entries(MENU).forEach(([k, m]) => {
    navEN[`mm.${k}.h`] = m.head[1];
    m.cards.forEach((c, i) => { navEN[`mm.${k}.c${i}.e`] = c.e[1]; navEN[`mm.${k}.c${i}.t`] = c.t[1]; navEN[`mm.${k}.c${i}.a`] = c.w[1][0]; navEN[`mm.${k}.c${i}.b`] = c.w[1][1]; });
    m.foot.forEach((c, i) => { navEN[`mm.${k}.f${i}`] = c.t[1]; });
  });
  const CHEV = '<svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* Menu cards: hover and keyboard focus open them through CSS. This adds the arrow button (the only way in
     on touch screens and in the phone menu), Escape, click-away, closing after a choice, and makes sure
     only one card is ever open: pointing at another item, or away, closes a card that was opened by a click. */
  function bindNav(top) {
    const nds = [...top.querySelectorAll(".nd")], menu = top.querySelector(".menu-btn");
    const pointer = matchMedia("(min-width: 861px) and (hover: hover)");
    const close = n => { n.classList.remove("open"); n.querySelector(".nd-t").setAttribute("aria-expanded", "false"); };
    const shut = keep => nds.forEach(n => { if (n !== keep) close(n); });
    const drop = n => { if (n.contains(document.activeElement)) document.activeElement.blur(); };   /* :focus-within would keep it open */
    nds.forEach(n => {
      const t = n.querySelector(".nd-t");
      t.addEventListener("click", () => { const o = !n.classList.contains("open"); shut(n); n.classList.toggle("open", o); n.classList.toggle("shut", !o); t.setAttribute("aria-expanded", String(o)); });
      n.addEventListener("mouseenter", () => { if (!pointer.matches) return; nds.forEach(o => { if (o !== n) { close(o); drop(o); } }); });
      n.addEventListener("mouseleave", () => { n.classList.remove("shut"); if (pointer.matches) { close(n); drop(n); } });
      n.addEventListener("focusout", e => { if (!n.contains(e.relatedTarget)) n.classList.remove("shut"); });
      n.querySelector(".sub").addEventListener("click", e => {
        if (!e.target.closest("a")) return;
        shut(); n.classList.add("shut");
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        top.classList.remove("open"); if (menu) menu.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("click", e => { if (!e.target.closest(".nd")) shut(); });
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      const n = document.activeElement && document.activeElement.closest ? document.activeElement.closest(".nd") : null;
      shut(); if (n) { n.classList.add("shut"); n.querySelector(".nd-t").focus(); }
    });
  }
  /* opt.lang: add the ID/EN switch (pages whose text carries data-i18n and load app.js) */
  function shell(page, opt = {}) {
    const root = document.documentElement;
    document.body.classList.add(page === "home" ? "home" : "app");
    const brand = cls => `<a href="${ROOT}" class="brand${cls}" aria-label="Ibu Berdaya UK (IBUK), ke beranda"><span class="brand-mark"><img src="${ROOT}assets/mark.png" alt=""></span><span class="brand-word" aria-hidden="true"><i>I</i><span class="bw-r" style="--w:1.4em">bu</span><span class="bw-g"></span><i>B</i><span class="bw-r" style="--w:3.6em">erdaya</span><span class="bw-g"></span><i>U</i><i>K</i></span></a>`;
    const cur = c => c.p && c.p === page && !c.h.includes("#") ? ' aria-current="page"' : "";
    /* a small poster in the style of IBUK's Instagram posts: green ground, a white word over a gold one,
       and one object (tilted photo frames, the book, the logo ...). Decorative: the label sits under it. */
    const art = (c, k, i) => {
      const img = (src, cls) => `<img class="${cls}" src="${ROOT}assets/${src}" alt="" loading="lazy">`;
      const o = c.pol ? c.pol.map((f, n) => `<span class="mm-pol p${n}">${img(f + ".jpg", "")}</span>`).join("")
        : c.pills ? `<span class="mm-pills">${c.pills.map(t => `<i>${esc(t)}</i>`).join("")}</span>`
        : c.obj === "book" ? img("buku/sampul.jpg", "mm-o o-book")
        : c.obj === "mark" ? `<span class="mm-o o-mark">${img("logo.png", "")}</span>`
        : c.obj === "plate" ? `<span class="mm-pol p1 o-plate">${img("logo-full.png", "")}</span>`
        : c.obj === "circle" ? `<span class="mm-o o-circle">${img("team/semua.jpg", "")}</span>`
        : OBJ[c.obj];
      return `<span class="mm-art" aria-hidden="true">${o}<span class="mm-w"><i data-i18n="mm.${k}.c${i}.a">${esc(c.w[0][0])}</i><b data-i18n="mm.${k}.c${i}.b">${esc(c.w[0][1])}</b></span></span>`;
    };
    const nd = k => {
      const m = MENU[k], on = m.pages.includes(page);
      const cards = m.cards.map((c, i) => `<a class="mm-card" href="${ROOT}${c.h}"${cur(c)}>${art(c, k, i)}<span class="mm-eyebrow" data-i18n="mm.${k}.c${i}.e">${esc(c.e[0])}</span><b class="mm-title" data-i18n="mm.${k}.c${i}.t">${esc(c.t[0])}</b></a>`).join("");
      const foot = m.foot.map((c, i) => `<a href="${ROOT}${c.h}"${cur(c)} data-i18n="mm.${k}.f${i}">${esc(c.t[0])}</a>`).join("");
      const label = k === "cerita" ? '<span class="wm-s" data-i18n="wm.s">Cerita</span><span class="wm-w">IBUK</span>' : `<span data-i18n="nav.${k}">${esc(m.label[0])}</span>`;
      return `<div class="nd${on ? " on" : ""}"><a class="nl${k === "cerita" ? " nl-wm" : ""}" href="${ROOT}${m.href}"${page === k ? ' aria-current="page"' : ""}>${label}</a><button type="button" class="nd-t" aria-expanded="false" aria-controls="sub-${k}" aria-label="Menu ${esc(m.label[0])}">${CHEV}</button><div class="sub mm" id="sub-${k}"><p class="mm-head" data-i18n="mm.${k}.h">${esc(m.head[0])}</p><div class="mm-body">${cards}</div><div class="mm-foot">${foot}</div></div></div>`;
    };
    const acara = ["acara", "rsvp"].includes(page);
    const top = document.createElement("header");
    top.className = "nav"; top.id = "nav";
    top.innerHTML = `<div class="wrap nav-inner">
      <div class="util-pill"><button type="button" class="mode-btn" aria-label="Mode gelap / dark mode" aria-pressed="${root.dataset.mode === "dark"}">
        <svg class="i-moon" viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" fill="currentColor"/></svg>
        <svg class="i-sun" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></svg>
      </button>${opt.lang ? '<div class="lang" role="group" aria-label="Bahasa / Language"><button type="button" data-lang="id" aria-pressed="true">ID</button><button type="button" data-lang="en" aria-pressed="false">EN</button></div>' : ""}</div>
      ${brand(" brand-m")}
      <nav class="nav-pill" aria-label="Utama"><span class="np-l">${nd("cerita")}${nd("tentang")}</span>${brand("")}<span class="np-r"><a class="nl${acara ? " on" : ""}" href="${ROOT}acara/"${page === "acara" ? ' aria-current="page"' : ""} data-i18n="nav.acara">Acara</a>${nd("tim")}</span><a class="nl nl-m" href="${ROOT}gabung/"${page === "gabung" ? ' aria-current="page"' : ""} data-i18n="nav.join">Gabung</a><a class="nl nl-m acct-link" href="${ROOT}masuk/"${page === "masuk" ? ' aria-current="page"' : ""} data-i18n="nav.login">Masuk</a><a class="nl nl-m nl-app" href="${ROOT}aplikasi/"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span data-i18n="nav.app">Mode aplikasi</span></a></nav>
      <div class="nav-r">
        <a href="${ROOT}masuk/" class="nav-login acct-link" aria-label="Masuk" title="Masuk"${page === "masuk" ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 19.5c.9-3.4 3.6-5.2 7-5.2s6.1 1.8 7 5.2"/></g></svg></a>
        <a href="${ROOT}gabung/" class="pbtn pbtn-sm pbtn-gold join-btn"><span class="pbtn-t" data-i18n="nav.join">Gabung</span><span class="pbtn-i"><svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5h11M8 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
        <a href="${ROOT}aplikasi/" class="app-btn" aria-label="Buka mode aplikasi" title="Mode aplikasi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
        <button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>
      </div></div>`;
    const skip = document.querySelector("a.skip");   /* the skip link stays the first thing in the page */
    if (skip) skip.after(top); else document.body.prepend(top);
    const menu = top.querySelector(".menu-btn");
    menu.addEventListener("click", () => menu.setAttribute("aria-expanded", String(top.classList.toggle("open"))));
    bindNav(top);
    // phones have no hover: on the home page the mark shows its word once, unfolds it into the full name, then tucks it away
    const bm = top.querySelector(".brand-m");
    if (bm && page === "home" && matchMedia("(hover: none)").matches) {
      bm.classList.add("logo-play");
      setTimeout(() => bm.classList.remove("logo-play"), 5600);
    }
    const foot = document.createElement("footer");
    foot.className = "app-foot";
    foot.innerHTML = `<div class="wrap"><span>© ${new Date().getFullYear()} IBUK · Ibu Berdaya di UK</span><span class="af-links"><a href="${ROOT}" data-i18n="ft.home">Beranda</a><a href="${ROOT}layanan/" data-i18n="ft.services">Layanan</a><a href="${ROOT}tanya-jawab/" data-i18n="ft.faq">Tanya jawab</a><a href="${ROOT}aplikasi/" data-i18n="ft.app">Mode aplikasi</a><a href="${ROOT}privasi/" data-i18n="foot.privacy">Privasi</a><a href="https://www.instagram.com/ibuberdaya.uk/" target="_blank" rel="noopener">Instagram</a><a class="af-sij" href="${SIJ}" target="_blank" rel="noopener"><span data-i18n="ft.sij">Stirring Up Joy · pesan makanan</span> ↗</a></span></div>`;
    document.body.appendChild(foot);
    const mb = top.querySelector(".mode-btn");
    mb.addEventListener("click", () => {
      root.dataset.mode = root.dataset.mode === "dark" ? "light" : "dark";
      try { localStorage.setItem("ibuk-mode", root.dataset.mode); } catch (e) {}
      mb.setAttribute("aria-pressed", String(root.dataset.mode === "dark"));
    });
    session().then(u => {
      if (!u) return;
      top.querySelectorAll(".acct-link").forEach(a => {
        a.removeAttribute("data-i18n");   /* the language switch must not turn the name back into "Masuk" */
        a.href = ROOT + "anggota/";
        if (a.classList.contains("nav-login")) {   /* the quiet profile button turns into the member's initials */
          a.textContent = initials(u.name || "Akun"); a.classList.add("in");
          a.setAttribute("aria-label", "Halaman anggota" + (u.name ? ": " + u.name : "")); a.title = u.name || "Halaman anggota";
        } else a.textContent = "Halaman anggota";
        if (page === "anggota") a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
    });
  }

  /* ---------- workspace shell: the member area and the backoffice share it ----------
     Instead of the public header, the menu runs down the left (a drawer behind a menu button on phones).
     The page fills .bo-nav and #pane itself; this only builds the frame and its fixed controls. */
  function side(app, { sub, home, user, who, links = "" }) {
    document.body.classList.add("app", "bo-on");
    app.className = "";
    const dark = () => document.documentElement.dataset.mode === "dark";
    const mark = `<span class="brand-mark"><img src="${ROOT}assets/mark.png" alt=""></span>`;
    app.innerHTML = `<div class="bo-app">
      <header class="bo-bar"><button type="button" class="bo-burger" aria-label="Buka menu" aria-expanded="false" aria-controls="bo-side"><span></span><span></span><span></span></button><b id="bo-here">${esc(sub)}</b>${mark}</header>
      <div class="bo-scrim"></div>
      <aside class="bo-side" id="bo-side">
        <a class="bo-brand" href="#${home}">${mark}<span><b>IBUK</b><small>${esc(sub)}</small></span></a>
        <nav class="bo-nav" aria-label="Menu"></nav>
        <div class="bo-foot">
          <div class="bo-me"><span class="av">${esc(initials(user.name || user.email))}</span><div><b>${esc(user.name || user.email || "Ibu")}</b><small>${esc(who)}</small></div></div>
          <div class="bo-links"><a href="${ROOT}">Lihat situs ↗</a>${links}<button type="button" id="bo-mode">${dark() ? "Mode terang" : "Mode gelap"}</button><button type="button" id="bo-out">Keluar</button></div>
        </div>
      </aside>
      <section class="bo-main bo" id="pane"></section></div>`;
    const frame = app.querySelector(".bo-app"), nav = app.querySelector(".bo-nav"), burger = app.querySelector(".bo-burger"), here = app.querySelector("#bo-here");
    const drawer = on => { frame.classList.toggle("open", on); burger.setAttribute("aria-expanded", String(on)); burger.setAttribute("aria-label", on ? "Tutup menu" : "Buka menu"); };
    burger.addEventListener("click", () => drawer(!frame.classList.contains("open")));
    app.querySelector(".bo-scrim").addEventListener("click", () => drawer(false));
    addEventListener("keydown", e => { if (e.key === "Escape") drawer(false); });
    nav.addEventListener("click", e => { if (e.target.closest("a")) drawer(false); });
    app.querySelector("#bo-mode").addEventListener("click", e => {
      const r = document.documentElement; r.dataset.mode = dark() ? "light" : "dark";
      try { localStorage.setItem("ibuk-mode", r.dataset.mode); } catch (err) {}
      e.currentTarget.textContent = dark() ? "Mode terang" : "Mode gelap";
    });
    app.querySelector("#bo-out").addEventListener("click", async () => { await signOut(); location.href = ROOT; });
    return { nav, pane: app.querySelector("#pane"), here: t => { here.textContent = t; } };
  }

  /* ---------- small form helpers ---------- */
  const val = (f, n) => (f.elements[n]?.value ?? "").trim();
  const checked = (f, n) => [...f.querySelectorAll(`[name="${n}"]:checked`)].map(i => i.value);
  function bad(f, n, msg) {
    const el = f.querySelector(`[data-f="${n}"]`); if (!el) return;
    el.classList.toggle("bad", !!msg);
    const e = el.querySelector(".err"); if (e) e.textContent = msg || "";
    el.querySelectorAll("input,textarea,select").forEach(i => msg ? i.setAttribute("aria-invalid", "true") : i.removeAttribute("aria-invalid"));
  }
  function focusFirstBad(f) { const b = f.querySelector(".f-field.bad"); if (b) { b.scrollIntoView({ block: "center", behavior: "smooth" }); (b.querySelector("input,textarea,select") || b).focus({ preventScroll: true }); } }
  async function busy(btn, fn) {
    if (!btn) return fn();
    if (btn.disabled) return new Promise(() => {});   /* already sending: ignore a double submit */
    const t = btn.innerHTML; btn.disabled = true; btn.textContent = "Mengirim…";
    try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = t; }
  }
  const waOk = v => /^\+?[\d\s()-]{8,20}$/.test(v);

  return { AUTH, API, ROOT, esc, initials, rupiah, fmtDate, fmtTime, ago, avatar, session, signUp, signIn, signOut, google, api, rpc, profile, roles, shell, side, bindNav, navEN, SIJ, toast, val, checked, bad, focusFirstBad, busy, waOk };
})();
