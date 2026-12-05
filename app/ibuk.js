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
        { h: "cerita/", p: "cerita", e: ["Baca", "Read"], t: ["Cerita para ibu", "Mothers' stories"], faces: ["cerita/rima-nadhira", "cerita/fathimah-fildzah-izzati", "cerita/kiki-ramiza"] },
        { h: "cerita/#composer", e: ["Tulis", "Write"], t: ["Cerita Anda", "Your own story"], ic: "pen" },
        { h: "buku/", p: "buku", e: ["Buku", "Book"], t: ["Rumah di Rantau", "Rumah di Rantau"], img: "assets/buku/sampul.jpg", fit: "book" },
        { h: "podcast/", p: "podcast", e: ["Podcast", "Podcast"], t: ["Mom Cast", "Mom Cast"], ic: "mic" },
      ],
      foot: [{ h: "cerita/?topik=buku", t: ["Cerita dari buku", "Stories from the book"] }, { h: "layanan/", p: "layanan", t: ["Semua layanan", "All services"] }] },
    tentang: { label: ["Tentang", "About"], href: "tentang/", pages: ["tentang", "visi-misi", "identitas", "program", "tanya-jawab", "layanan"],
      head: ["Jauh dari rumah, tidak sendirian.", "Far from home, never alone."],
      cards: [
        { h: "tentang/", p: "tentang", e: ["Komunitas", "Community"], t: ["Apa itu IBUK?", "What is IBUK?"], img: "assets/team/semua.jpg" },
        { h: "visi-misi/", p: "visi-misi", e: ["Arah", "Direction"], t: ["Visi & misi", "Vision & mission"], word: "visi" },
        { h: "identitas/", p: "identitas", e: ["Identitas", "Identity"], t: ["Cerita di balik logo", "The story behind the logo"], img: "assets/logo-full.png", fit: "logo" },
        { h: "program/", p: "program", e: ["Kegiatan", "Activities"], t: ["Program", "Programmes"], ic: "spark" },
      ],
      foot: [{ h: "tanya-jawab/", p: "tanya-jawab", t: ["Tanya jawab", "FAQ"] }, { h: "layanan/", p: "layanan", t: ["Semua layanan", "All services"] }] },
    tim: { label: ["Tim", "Team"], href: "tim/", pages: ["tim", "relawan"],
      head: ["Dari ibu, untuk ibu.", "By mothers, for mothers."],
      cards: [
        { h: "tim/", p: "tim", e: ["Relawan", "Volunteers"], t: ["Semua tim", "All teams"], faces: ["team/weca-naziah", "team/nindya-utimadini", "team/rezania-mochtar"] },
        { h: "tim/#team-core", e: ["Pengurus", "Committee"], t: ["Tim inti", "Core team"], faces: ["team/dhita-nabella", "team/btary-aktrisa", "team/bela-nagari"] },
        { h: "relawan/", p: "relawan", e: ["Ikut serta", "Take part"], t: ["Jadi relawan", "Become a volunteer"], ic: "heart" },
      ],
      foot: [["membership", "Membership"], ["creative", "Creative"], ["cast", "Cast"], ["guides", "Guides"], ["talks", "Talks"], ["meetup", "Meet-up"]].map(([k, n]) => ({ h: "tim/#team-" + k, t: [n, n] })) },
  };
  const ICON = {
    pen: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14 7l3 3"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    spark: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    heart: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>',
  };
  /* English for everything the shell draws; app.js adds these to its dictionary on pages with the ID/EN switch */
  const navEN = { "nav.tentang": "About", "nav.tim": "Team", "nav.acara": "Events", "ft.home": "Home", "ft.services": "Services", "ft.faq": "FAQ", "ft.sij": "Stirring Up Joy · order food" };
  Object.entries(MENU).forEach(([k, m]) => {
    navEN[`mm.${k}.h`] = m.head[1];
    m.cards.forEach((c, i) => { navEN[`mm.${k}.c${i}.e`] = c.e[1]; navEN[`mm.${k}.c${i}.t`] = c.t[1]; });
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
    const brand = cls => `<a href="${ROOT}" class="brand${cls}" aria-label="IBUK, ke beranda"><span class="brand-mark"><img src="${ROOT}assets/logo.png" alt=""></span><span class="brand-word">IBUK</span></a>`;
    const cur = c => c.p && c.p === page && !c.h.includes("#") ? ' aria-current="page"' : "";
    const art = c => c.faces ? `<span class="mm-art faces">${c.faces.map(f => `<img src="${ROOT}assets/${f}.jpg" alt="" loading="lazy">`).join("")}</span>`
      : c.img ? `<span class="mm-art${c.fit ? " " + c.fit : ""}"><img src="${ROOT}${c.img}" alt="" loading="lazy"></span>`
      : c.word ? `<span class="mm-art word"><i>${esc(c.word)}</i></span>`
      : `<span class="mm-art ic"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[c.ic]}</g></svg></span>`;
    const nd = k => {
      const m = MENU[k], on = m.pages.includes(page);
      const cards = m.cards.map((c, i) => `<a class="mm-card" href="${ROOT}${c.h}"${cur(c)}>${art(c)}<span class="mm-eyebrow" data-i18n="mm.${k}.c${i}.e">${esc(c.e[0])}</span><b class="mm-title" data-i18n="mm.${k}.c${i}.t">${esc(c.t[0])}</b></a>`).join("");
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
      <nav class="nav-pill" aria-label="Utama"><span class="np-l">${nd("cerita")}${nd("tentang")}</span>${brand("")}<span class="np-r"><a class="nl${acara ? " on" : ""}" href="${ROOT}acara/"${page === "acara" ? ' aria-current="page"' : ""} data-i18n="nav.acara">Acara</a>${nd("tim")}</span><a class="nl nl-m" href="${ROOT}gabung/"${page === "gabung" ? ' aria-current="page"' : ""} data-i18n="nav.join">Gabung</a><a class="nl nl-m acct-link" href="${ROOT}masuk/"${page === "masuk" ? ' aria-current="page"' : ""} data-i18n="nav.login">Masuk</a></nav>
      <div class="nav-r">
        <a href="${ROOT}masuk/" class="nav-login acct-link" data-i18n="nav.login">Masuk</a>
        <a href="${ROOT}gabung/" class="pbtn pbtn-sm pbtn-gold join-btn"><span class="pbtn-t" data-i18n="nav.join">Gabung</span><span class="pbtn-i"><svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5h11M8 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
        <button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>
      </div></div>`;
    const skip = document.querySelector("a.skip");   /* the skip link stays the first thing in the page */
    if (skip) skip.after(top); else document.body.prepend(top);
    const menu = top.querySelector(".menu-btn");
    menu.addEventListener("click", () => menu.setAttribute("aria-expanded", String(top.classList.toggle("open"))));
    bindNav(top);
    const foot = document.createElement("footer");
    foot.className = "app-foot";
    foot.innerHTML = `<div class="wrap"><span>© ${new Date().getFullYear()} IBUK · Ibu Berdaya di UK</span><span class="af-links"><a href="${ROOT}" data-i18n="ft.home">Beranda</a><a href="${ROOT}layanan/" data-i18n="ft.services">Layanan</a><a href="${ROOT}tanya-jawab/" data-i18n="ft.faq">Tanya jawab</a><a href="${ROOT}privasi/" data-i18n="foot.privacy">Privasi</a><a href="https://www.instagram.com/ibuberdaya.uk/" target="_blank" rel="noopener">Instagram</a><a class="af-sij" href="${SIJ}" target="_blank" rel="noopener"><span data-i18n="ft.sij">Stirring Up Joy · pesan makanan</span> ↗</a></span></div>`;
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
        a.textContent = a.classList.contains("nav-login") ? (u.name || "Akun saya").split(" ")[0] : "Halaman anggota";
        if (page === "anggota") a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
    });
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

  return { AUTH, API, ROOT, esc, initials, rupiah, fmtDate, fmtTime, ago, avatar, session, signUp, signIn, signOut, google, api, rpc, profile, roles, shell, bindNav, navEN, SIJ, toast, val, checked, bad, focusFirstBad, busy, waOk };
})();
