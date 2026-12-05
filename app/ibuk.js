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
  /* Same header as the home page (styles.css .nav): pill nav with the logo in the middle,
     Masuk + Gabung on the right while signed out, and the menu button on small screens. */
  /* The three sub menus. Each row: [href from the site root, label, page key it belongs to, modifier].
     "-" is a divider. `pages` lists the inner pages that light the parent up. */
  const MENU = {
    cerita: { label: "Cerita IBUK", href: "cerita/", pages: ["cerita", "buku"], sub: [["cerita/", "Baca cerita", "cerita"], ["cerita/#composer", "Tulis cerita"], ["cerita/?topik=buku", "Cerita dari buku"], "-", ["buku/", "Buku Rumah di Rantau", "buku"], ["#momcast", "Podcast Mom Cast"]] },
    tentang: { label: "Tentang", href: "#about", pages: ["identitas"], sub: [["#about", "Apa itu IBUK?"], ["#visi", "Visi & misi"], ["identitas/", "Cerita di balik logo", "identitas"], ["#programs", "Program"], ["#faq", "Tanya jawab"]] },
    tim: { label: "Tim", href: "#team", pages: ["relawan"], two: true, sub: [["#team", "Semua relawan", "", "full"], ["#team-core", "Tim inti"], ["#team-membership", "Membership & Outreach"], ["#team-creative", "Creative"], ["#team-cast", "Cast"], ["#team-guides", "Guides"], ["#team-talks", "Talks"], ["#team-meetup", "Meet-up"], "-", ["relawan/", "Jadi relawan", "relawan", "full"]] },
  };
  const CHEV = '<svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* Sub menus: hover and keyboard focus open them through CSS; this adds the arrow button (the only way in
     on touch screens and in the phone menu), Escape, click-away, and closing after a choice. */
  function bindNav(top) {
    const nds = [...top.querySelectorAll(".nd")], menu = top.querySelector(".menu-btn");
    const shut = keep => nds.forEach(n => { if (n !== keep) { n.classList.remove("open"); n.querySelector(".nd-t").setAttribute("aria-expanded", "false"); } });
    nds.forEach(n => {
      const t = n.querySelector(".nd-t");
      t.addEventListener("click", () => { const o = !n.classList.contains("open"); shut(n); n.classList.toggle("open", o); n.classList.toggle("shut", !o); t.setAttribute("aria-expanded", String(o)); });
      n.addEventListener("mouseleave", () => n.classList.remove("shut"));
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
  function shell(page) {
    const root = document.documentElement;
    document.body.classList.add("app");
    const brand = cls => `<a href="${ROOT}" class="brand${cls}" aria-label="IBUK, ke beranda"><span class="brand-mark"><img src="${ROOT}assets/logo.png" alt=""></span><span class="brand-word">IBUK</span></a>`;
    const nd = k => {
      const m = MENU[k], on = m.pages.includes(page);
      const rows = m.sub.map(r => r === "-" ? "<hr>" : `<a href="${ROOT}${r[0]}"${r[3] ? ` class="${r[3]}"` : ""}${r[2] && r[2] === page ? ' aria-current="page"' : ""}>${esc(r[1])}</a>`).join("");
      const label = k === "cerita" ? '<span class="wm-s">Cerita</span><span class="wm-w">IBUK</span>' : esc(m.label);
      return `<div class="nd${on ? " on" : ""}"><a class="nl${k === "cerita" ? " nl-wm" : ""}" href="${ROOT}${m.href}"${page === k ? ' aria-current="page"' : ""}>${label}</a><button type="button" class="nd-t" aria-expanded="false" aria-controls="sub-${k}" aria-label="Submenu ${esc(m.label)}">${CHEV}</button><div class="sub${m.two ? " sub-2" : ""}" id="sub-${k}">${rows}</div></div>`;
    };
    const top = document.createElement("header");
    top.className = "nav"; top.id = "nav";
    top.innerHTML = `<div class="wrap nav-inner">
      <div class="util-pill"><button type="button" class="mode-btn" aria-label="Mode gelap" aria-pressed="${root.dataset.mode === "dark"}">
        <svg class="i-moon" viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" fill="currentColor"/></svg>
        <svg class="i-sun" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></svg>
      </button></div>
      ${brand(" brand-m")}
      <nav class="nav-pill" aria-label="Utama"><span class="np-l">${nd("cerita")}${nd("tentang")}</span>${brand("")}<span class="np-r"><a class="nl" href="${ROOT}rsvp/"${page === "rsvp" ? ' aria-current="page"' : ""}>Acara</a>${nd("tim")}</span><a class="nl nl-m" href="${ROOT}gabung/"${page === "gabung" ? ' aria-current="page"' : ""}>Gabung</a><a class="nl nl-m acct-link" href="${ROOT}masuk/"${page === "masuk" ? ' aria-current="page"' : ""}>Masuk</a></nav>
      <div class="nav-r">
        <a href="${ROOT}masuk/" class="nav-login acct-link">Masuk</a>
        <a href="${ROOT}gabung/" class="pbtn pbtn-sm pbtn-gold join-btn"><span class="pbtn-t">Gabung</span><span class="pbtn-i"><svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5h11M8 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
        <button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>
      </div></div>`;
    document.body.prepend(top);
    const menu = top.querySelector(".menu-btn");
    menu.addEventListener("click", () => menu.setAttribute("aria-expanded", String(top.classList.toggle("open"))));
    bindNav(top);
    const foot = document.createElement("footer");
    foot.className = "app-foot";
    foot.innerHTML = `<div class="wrap"><span>© ${new Date().getFullYear()} IBUK · Ibu Berdaya di UK</span><span><a href="${ROOT}">Beranda</a> · <a href="${ROOT}privasi/">Privasi</a> · <a href="https://www.instagram.com/ibuberdaya.uk/" target="_blank" rel="noopener">Instagram</a></span></div>`;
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

  return { AUTH, API, ROOT, esc, initials, rupiah, fmtDate, fmtTime, ago, avatar, session, signUp, signIn, signOut, google, api, rpc, profile, roles, shell, bindNav, toast, val, checked, bad, focusFirstBad, busy, waOk };
})();
