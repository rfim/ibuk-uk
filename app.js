/* IBUK site: team data, language switch (ID default, EN), dark mode, menu, reveal. */

/* ---- Team (from the @ibuberdaya.uk "meet the team" posts) ----
   To add a photo: put it in assets/team/ and set photo: "assets/team/file.jpg". */
const TEAMS = [
  { key: "core", name: ["Core", "team"],
    id: "Pengurus inti yang menjaga arah dan keberlangsungan IBUK.",
    en: "The core committee that keeps IBUK on course.",
    people: [
      { n: "Dhita Nabella", role: { id: "Ketua", en: "Chair" } },
      { n: "Btary Aktrisa Y.S", role: { id: "Sekretaris", en: "Secretary" } },
      { n: "Bela Nagari", role: { id: "Bendahara", en: "Treasurer" } },
    ] },
  { key: "membership", name: ["Mom Membership & Outreach", "team"],
    id: "Menyambut anggota baru dan merangkul ibu-ibu Indonesia di seluruh UK.",
    en: "Welcoming new members and reaching Indonesian mothers across the UK.",
    people: ["Weca Naziah", "Onylla Meininda", "Ausi Sekarismi", "Lurima Gustiwati", "Laila Mauhibah", "Jesika Sebayang", "Argiesta Destantria"] },
  { key: "creative", name: ["Mom Creative", "team"],
    id: "Desain, materi publikasi, dan media sosial IBUK.",
    en: "Design, publications and IBUK's social media.",
    people: ["Nindya Utimadini", "Milla Carmellita", "Rezky Aulia"] },
  { key: "cast", name: ["Mom Cast", "team"],
    id: "Podcast IBUK, dari perencanaan topik sampai publikasi.",
    en: "The IBUK podcast, from choosing topics to publishing.",
    people: ["Rezania Mochtar", "Widya Ayuningtiyas", "Lidiya Alfiyanti", "Jessica Ingrid", "Kania Sany"] },
  { key: "guides", name: ["Mom Guides", "team"],
    id: "Panduan praktis untuk hidup dan mengasuh anak di Inggris.",
    en: "Practical guides to living and raising children in the UK.",
    people: ["Adini Thahira", "Lita Fitriyani", "Rhona Yunita"] },
  { key: "talks", name: ["Mom Talks", "team"],
    id: "Sesi diskusi dan berbagi antaranggota di grup WhatsApp IBUK.",
    en: "Discussion and sharing sessions for members in the IBUK WhatsApp group.",
    people: ["Shinta Mawarsri", "Sherly Adila", "Sakinah Azzahra", "Sayyidati Mirah"] },
  { key: "meetup", name: ["Mom Meet-up", "team"],
    id: "Kopdar dan family gathering di berbagai kota.",
    en: "Meet-ups and family gatherings in cities across the UK.",
    people: ["Rezky Aulia", "Arifah Shabrina"] },
];

const SWATCH = [["#d9ead3", "#a7c9a3"], ["#fde7b0", "#f2c25a"], ["#f8d3df", "#e98aab"], ["#e6efd9", "#b9cf98"], ["#fbe3c6", "#efb27a"]];

/* ---- English copy (keys match data-i18n; Bahasa Indonesia lives in the HTML) ---- */
const EN = {
  "skip": "Skip to content",
  "bar.text": "Year-End Family Gathering · 20 December 2026, London & Zoom.",
  "bar.link": "RSVP now",
  "nav.about": "About", "nav.programs": "Programmes", "nav.events": "Events", "nav.team": "Team", "nav.join": "Join", "wm.s": "Stories", "sm.c1": "Read the stories", "sm.c2": "Write your story", "sm.c3": "Stories from the book", "sm.c4": "The book: Rumah di Rantau", "sm.c5": "Mom Cast podcast",
  "sm.a1": "What is IBUK?", "sm.a2": "Vision & mission", "sm.a3": "The story behind the logo", "sm.a4": "Programmes", "sm.a5": "Questions & answers",
  "sm.t0": "All volunteers", "sm.t1": "Core team", "sm.t8": "Become a volunteer", "nav.stories": "Stories", "nav.login": "Sign in",
  "hero.eyebrow": "Indonesian mothers' community in the UK",
  "hero.h1a": "Connect, learn,", "hero.h1b": "and", "hero.h1c": "grow together.",
  "hero.lead": "IBUK is a home for Indonesian mothers across the United Kingdom. A place to share stories, lift each other up and learn something new: far from home, but never alone.",
  "cta.volunteer": "Volunteer with us", "pr.spotify": "Listen here", "cta.read": "Read mums' stories", "cta.join": "Join the community",
  "proof.s": "stories from mums abroad", "proof.t": "volunteer teams", "proof.v": "volunteer mums",
  "ev.next": "Next event", "ev.when": "Sunday, 20 December 2026 · 2 pm", "ev.zoom": "Also on Zoom", "ev.more": "Find out more",
  "strip.h": "Working with", "strip.diaspora": "Indonesian diaspora in the UK",
  "about.eyebrow": "About us", "about.h": "What is IBUK?",
  "st.eyebrow": "IBUK Stories", "st.h": "Every mum has a", "st.h2": "story.",
  "st.lead": "Short stories from Indonesian mothers in the UK: on moving abroad, parenting, studying and growing. Read, send a hug, then write your own. Stories are written in Indonesian.",
  "st.all": "Read all stories", "st.write": "Write your story",
  "bk.eyebrow": "The IBUK book", "bk.b": "Order the book", "bk.more": "Meet the authors",
  "bk.p": "A collection of stories by Indonesian mothers living in the UK, written by the mums themselves. Rp135,000, delivered to addresses in Indonesia.",
  "about.lead": "Ibu Berdaya di UK (IBUK, Empowered Mothers in the UK) is a community that offers a safe and supportive space for Indonesian mothers living in the UK.",
  "about.lead2": "IBUK is a place to support one another, share stories and experiences, learn together, and grow as mothers and as individuals.",
  "vis.k": "Vision", "vis.t": "To build a community where Indonesian mothers living in the UK can feel more confident and never feel alone.",
  "mis.k": "Mission",
  "m1": "Support one another to grow together",
  "m2": "Share stories, make life easier and strengthen each other",
  "m3": "Build friendships, ease loneliness and create a community where mothers feel heard",
  "lg.k": "What our logo means", "lg.more": "The story behind the logo",
  "lg1.t": "Mother and child silhouette", "lg1.d": "Warm affection that gives strength.",
  "lg2.t": "UK flag", "lg2.d": "A place to grow, be empowered and contribute.",
  "lg3.t": "Indonesian flag", "lg3.d": "Holding firmly to our Indonesian identity.",
  "lg4.t": "Leaves", "lg4.d": "The process of growing, developing and giving meaning.",
  "lg5.t": "The colour green", "lg5.d": "A symbol of resilience and empowerment.",
  "st.1": "mums for mums",
  "col.a": "Far from home,", "col.b": "never alone.",
  "col.p": "From casual chats to mental health training, IBUK is here for every chapter of your life in Britain.",
  "prog.eyebrow": "Programmes", "prog.h": "One community, many ways to take part.",
  "prog.lead": "Each programme is run by its own volunteer team. Pick the one closest to your interests.",
  "pr.talks": "Plans and hosts discussion and sharing sessions for members in the IBUK WhatsApp group.",
  "pr.guides": "Writes practical, useful guides for the needs of mothers in the UK.",
  "pr.meet": "Plans and coordinates community gatherings, in person and online.",
  "pr.cast": "Produces the IBUK podcast, from choosing topics to publishing.",
  "pr.creative": "Designs publications and helps run IBUK's social media.",
  "pr.member": "Keeps the member list, welcomes new members and stays in touch with the community.",
  "band1": "Got some time and the wish to give back? Become an IBUK volunteer.",
  "evs.eyebrow": "Events", "evs.h": "See you at the next one.",
  "evs.lead": "We always announce news first on Instagram @ibuberdaya.uk.",
  "ev.with": "With PPI UK",
  "ev.desc": "Close the year with the whole IBUK family: share a meal, play with the children and celebrate a year together. Join in person or on Zoom.",
  "ev.rsvp": "RSVP for the Year-End Gathering", "ev.rsvp2": "RSVP now",
  "ev.past": "Past event", "ev.r.k": "PKJS training",
  "ev.r.d": "Basic Mental Health Care training (PKJS) to strengthen the mental resilience of the Indonesian diaspora community in the United Kingdom.",
  "ev.photos": "See the photos",
  "team.eyebrow": "Our team", "team.h": "meet the", "team.h2": "team",
  "team.lead": "IBUK is run by mothers who make time between studying, working and looking after their families.",
  "join.eyebrow": "Join", "join.h": "There's a place for you here.",
  "j1.t": "Join the community", "j1.d": "Fill in the sign-up form on this site. Once you are verified, the IBUK WhatsApp group links appear on your member page.", "j1.b": "Sign up",
  "j2.t": "Come to an event", "j2.d": "Join a meet-up, Mom Talks or a family gathering, on your own or with the family.", "j2.b": "See events",
  "j3.t": "Volunteer", "j3.d": "Pick one of six teams. No experience needed, just the wish to share.",
  "sij.p": "Missing home cooking? Order food from the Stirring in Joy kitchen.",
  "sij.b": "Order food", "sij.n": "London only · limited", "sij.f": "Stirring in Joy · order food",
  "lk.eyebrow": "Services", "lk.h": "Everything in one place",
  "lk.lead": "No need to jump to another form. Everything is filled in right here on the IBUK site (forms are in Indonesian).",
  "lk.story": "Read &amp; write IBUK Stories", "lk.story.s": "Hug and reply to stories",
  "lk.wa": "Join the community &amp; IBUK WhatsApp group", "lk.wa.s": "Member form",
  "lk.rsvp": "RSVP Year-End Gathering", "lk.rsvp.s": "20 Dec 2026 · London &amp; Zoom",
  "lk.book": "Order the book Rumah di Rantau",
  "lk.vol": "Become an IBUK volunteer", "lk.vol.s": "6 teams",
  "lk.cast": "Mom Cast IBUK", "lk.cast.s": "Podcast · play here",
  "lk.member": "Member page", "lk.member.s": "Your status, events and orders",
  "lk.ig": "IBUK on Instagram", "lk.book2": "Book: Rumah di Rantau",
  "faq.h": "Frequently asked questions",
  "q1": "Who can join IBUK?", "a1": "Any Indonesian mother living in the United Kingdom, whether studying, working or at home, in any city.",
  "q2": "Is there a membership fee?", "a2": "Most IBUK activities are open and free. If an event has a fee, we announce it on Instagram.",
  "q3": "I don't live in London. Can I still take part?", "a3": "Of course. Many activities are online on Zoom, and meet-ups happen in different cities.",
  "q4": "How do I become a volunteer?", "a4": 'Fill in the <a href="relawan/">volunteer form</a> on this site and pick the teams you are interested in. The IBUK team will contact you on WhatsApp for an introduction session.',
  "q5": "How do I get into the IBUK WhatsApp group?", "a5": 'Fill in the <a href="gabung/">member form</a>. Once the Membership team has verified your sign-up, the group links appear on your member page.',
  "q6": "Who can write in IBUK Stories?", "a6": "Any member. Stories from verified members are published straight away; others are reviewed by the IBUK team first. Anyone can read without signing in.",
  "q7": "How is my data used?", "a7": 'We explain the details on the <a href="privasi/">Privacy</a> page.',
  "foot.h": "Empowered mothers, happy families.",
  "foot.p": "A community for Indonesian mothers in the United Kingdom to connect, learn and grow together.",
  "foot.explore": "Explore", "foot.contact": "Connect", "foot.login": "Member sign-in", "foot.privacy": "Privacy",
  "foot.made": 'Made with <span class="heart">♥</span> for Indonesian mothers in the UK',
};

const root = document.documentElement;
const ID = {};
document.querySelectorAll("[data-i18n]").forEach(el => { const k = el.dataset.i18n; if (!(k in ID)) ID[k] = el.innerHTML; });
let lang = "id";

function setLang(l) {
  lang = l;
  root.lang = l;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.dataset.i18n;
    const v = l === "en" ? EN[k] : ID[k];
    if (v != null) el.innerHTML = v;
  });
  document.querySelectorAll(".lang button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
  renderTeam();
  syncAcct();
  renderCast();
  try { localStorage.setItem("ibuk-lang", l); } catch (e) {}
}

/* ---- team tabs + polaroids ---- */
const tabs = document.querySelector("#team .tabs");
const panels = document.getElementById("team-panels");
let activeTeam = "all";
const initials = n => n.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase();
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* every volunteer's photo comes from IBUK's own team posts: assets/team/<first-two-names>.jpg */
const photoOf = n => "assets/team/" + n.toLowerCase().replace(/[^a-z ]/g, "").trim().split(/\s+/).slice(0, 2).join("-") + ".jpg";
const teamTitle = (t, tag) => `<${tag} class="tt"><span class="tt-n">${esc(t.name[0])}</span> <span class="tt-t">${t.name[1]}</span></${tag}>`;
function polaroids(t) {
  return `<div class="polaroids">${t.people.map((p, i) => {
    const person = typeof p === "string" ? { n: p } : p;
    const [c1, c2] = SWATCH[(i + t.key.length) % SWATCH.length];
    return `<figure class="polaroid">${person.role ? `<figcaption class="role">${esc(person.role[lang])}</figcaption>` : ""}<div class="pf"><div class="ph" style="--c1:${c1};--c2:${c2}"><img src="${esc(person.photo || photoOf(person.n))}" alt="" loading="lazy" width="300" height="290" data-i="${esc(initials(person.n))}"></div><b>${esc(person.n)}</b></div></figure>`;
  }).join("")}</div>`;
}
const TAB_KEYS = ["all", ...TEAMS.map(t => t.key)];
function tabLabel(k) {
  if (k === "all") return lang === "en" ? "Everyone" : "Semua";
  if (k === "core") return lang === "en" ? "Core" : "Inti";
  return TEAMS.find(t => t.key === k).name[0].replace(/^Mom /, "").replace(" & Outreach", "");
}
function renderTeam() {
  tabs.innerHTML = TAB_KEYS.map(k => `<button type="button" role="tab" id="tab-${k}" aria-controls="panel-${k}" aria-selected="${k === activeTeam}" data-k="${k}">${esc(tabLabel(k))}</button>`).join("");
  const total = new Set(TEAMS.flatMap(t => t.people.map(p => typeof p === "string" ? p : p.n))).size;
  const all = `<div class="team-panel${activeTeam === "all" ? " on" : ""} team-all" role="tabpanel" id="panel-all" aria-labelledby="tab-all">
      <figure class="team-banner"><img src="assets/team/semua.jpg" width="788" height="738" loading="lazy" alt="${lang === "en" ? "The faces of IBUK's volunteer mums, side by side" : "Wajah para ibu relawan IBUK, berdampingan"}"></figure>
      <p class="team-count">${lang === "en" ? `${total} volunteer mums across ${TEAMS.length} teams` : `${total} ibu relawan di ${TEAMS.length} tim`}</p>
      ${TEAMS.map(t => `<div class="team-group"><div class="team-title">${teamTitle(t, "h3")}</div>${polaroids(t)}</div>`).join("")}
    </div>`;
  panels.innerHTML = all + TEAMS.map(t => `
    <div class="team-panel${t.key === activeTeam ? " on" : ""}" role="tabpanel" id="panel-${t.key}" aria-labelledby="tab-${t.key}">
      <div class="team-title">${teamTitle(t, "h3")}<p>${esc(t[lang])}</p></div>
      ${polaroids(t)}
    </div>`).join("");
  panels.querySelectorAll(".ph img").forEach(im => im.addEventListener("error", () => im.replaceWith(im.dataset.i), { once: true }));
}
tabs.addEventListener("click", e => {
  const b = e.target.closest("button[data-k]");
  if (!b) return;
  activeTeam = b.dataset.k;
  renderTeam();
  document.getElementById("tab-" + activeTeam).focus();
});
tabs.addEventListener("keydown", e => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const i = TAB_KEYS.indexOf(activeTeam);
  activeTeam = TAB_KEYS[(i + (e.key === "ArrowRight" ? 1 : TAB_KEYS.length - 1)) % TAB_KEYS.length];
  renderTeam();
  document.getElementById("tab-" + activeTeam).focus();
});

/* ---- controls ---- */
document.querySelectorAll(".lang button").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
const modeBtn = document.querySelector(".mode-btn");
const syncMode = () => modeBtn.setAttribute("aria-pressed", String(root.dataset.mode === "dark"));
modeBtn.addEventListener("click", () => {
  root.dataset.mode = root.dataset.mode === "dark" ? "light" : "dark";
  try { localStorage.setItem("ibuk-mode", root.dataset.mode); } catch (e) {}
  syncMode();
});
syncMode();

const nav = document.getElementById("nav");
const menuBtn = document.querySelector(".menu-btn");
menuBtn.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(open));
});
document.querySelectorAll(".nav-pill a").forEach(a => a.addEventListener("click", () => { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }));
if (typeof IBUK !== "undefined" && IBUK.bindNav) IBUK.bindNav(nav);   /* sub menus: arrow buttons, Escape, click-away */


const sijTab = document.querySelector(".sij-tab");
const sijSec = document.getElementById("stirring-in-joy");
const hero = document.getElementById("top");
const onScroll = () => {
  nav.classList.toggle("scrolled", scrollY > 40);
  const r = sijSec.getBoundingClientRect();
  const nearStrip = r.top < innerHeight && r.bottom > 0;
  sijTab.classList.toggle("show", scrollY > hero.offsetHeight * .8 && !nearStrip);
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* reveal on scroll */
const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" }) : null;
document.querySelectorAll(".rv").forEach(el => io ? io.observe(el) : el.classList.add("in"));

document.getElementById("yr").textContent = new Date().getFullYear();

/* ---- signed-in members: "Masuk" links become a link to the member page ---- */
let acctName = null;
function syncAcct() {
  if (!acctName) return;
  document.querySelectorAll(".acct-link").forEach(a => {
    a.href = "anggota/";
    a.textContent = a.classList.contains("nav-login") ? acctName : (lang === "en" ? "Member page" : "Halaman anggota");
  });
}
const api = typeof IBUK !== "undefined" ? IBUK : null;   /* app/ibuk.js; the page still works without it */
if (api) api.session().then(u => { if (u) { acctName = (u.name || (lang === "en" ? "My page" : "Akun saya")).split(" ")[0]; syncAcct(); } });

/* ---- latest stories from the microblog (static cards in the HTML are the fallback) ---- */
const storiesEl = document.getElementById("home-stories");
if (api && storiesEl) api.api("/stories_feed?select=id,author_name,author_city,title,body,topic,source,slug,photo,hug_count,reply_count&status=eq.published&order=published_at.desc&limit=6").then(rows => {
  if (!rows || !rows.length) return;
  const e = api.esc;
  storiesEl.innerHTML = rows.map(s => {
    const meta = [s.hug_count ? `🤍 ${s.hug_count}` : "", s.reply_count ? `💬 ${s.reply_count}` : ""].filter(Boolean).join(" · ");
    return `<a class="scard" href="cerita/#${e(s.slug || "c" + s.id)}"><span class="scard-top">${api.avatar(s.author_name, s.photo)}<span><b>${e(s.author_name)}</b><small>${e(s.source === "book" ? "Rumah di Rantau" : s.author_city || "UK")}</small></span></span>${s.title ? `<h3>${e(s.title)}</h3>` : ""}<p>${e(s.body)}</p><span class="scard-foot"><span class="chip">${e(s.topic || "Cerita")}</span><span>${meta}</span></span></a>`;
  }).join("");
}).catch(() => {});

/* ---- Mom Cast: the Spotify player loads only when asked for ---- */
const castBtn = document.querySelector(".cast-btn");
const castBox = document.getElementById("cast-player");
const SHOW = "3X0q2swq9qjsobljjqjM91";
function renderCast() {
  if (!castBox || castBox.hidden) return;
  const link = castBox.querySelector("p a");
  if (link) link.textContent = lang === "en" ? "Open in Spotify ↗" : "Buka di Spotify ↗";
}
function openCast(focus) {
  if (castBox.hidden) {
    castBox.hidden = false;
    castBtn.setAttribute("aria-expanded", "true");
    if (!castBox.firstChild) castBox.innerHTML = `<iframe src="https://open.spotify.com/embed/show/${SHOW}" title="Mom Cast IBUK" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe><p><a href="https://open.spotify.com/show/${SHOW}" target="_blank" rel="noopener"></a></p>`;
    renderCast();
  }
  if (focus) { castBtn.scrollIntoView({ block: "center", behavior: "smooth" }); castBtn.focus({ preventScroll: true }); }
}
if (castBtn) {
  castBtn.addEventListener("click", () => {
    if (castBox.hidden) openCast(false);
    else { castBox.hidden = true; castBtn.setAttribute("aria-expanded", "false"); }
  });
  document.querySelectorAll("[data-cast-open]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); openCast(true); }));
  if (location.hash === "#momcast") openCast(false);
  addEventListener("hashchange", () => { if (location.hash === "#momcast") openCast(false); });
}

let saved = "id";
try { saved = localStorage.getItem("ibuk-lang") || "id"; } catch (e) {}
setLang(saved);

/* #team-core, #team-talks ... (from the Tim sub menu, also from other pages) open that team's tab */
function teamFromHash() {
  const m = location.hash.match(/^#team-([a-z]+)$/);
  if (!m || !TAB_KEYS.includes(m[1])) return;
  activeTeam = m[1];
  renderTeam();
  document.getElementById("team").scrollIntoView();
}
addEventListener("hashchange", teamFromHash);
teamFromHash();
