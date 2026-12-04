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
  "nav.about": "About", "nav.programs": "Programmes", "nav.events": "Events", "nav.team": "Team", "nav.join": "Join",
  "hero.eyebrow": "Indonesian mothers' community in the UK",
  "hero.h1a": "Connect, learn,", "hero.h1b": "and", "hero.h1c": "grow together.",
  "hero.lead": "IBUK is a home for Indonesian mothers across the United Kingdom. A place to share stories, lift each other up and learn something new: far from home, but never alone.",
  "cta.volunteer": "Volunteer with us", "pr.spotify": "Listen on Spotify", "cta.about": "Meet IBUK",
  "proof.f": "Instagram followers", "proof.t": "volunteer teams", "proof.v": "volunteer mums",
  "ev.next": "Next event", "ev.when": "Sunday, 20 December 2026 · 2 pm", "ev.zoom": "Also on Zoom", "ev.more": "Find out more",
  "strip.h": "Working with", "strip.diaspora": "Indonesian diaspora in the UK",
  "about.eyebrow": "About us", "about.h": "What is IBUK?",
  "about.lead": "IBUK (Ibu Berdaya di UK, Empowered Mothers in the UK) is a community where Indonesian mothers in the UK can connect, learn and grow together. It is run entirely by volunteers: mothers, for mothers.",
  "p1.t": "Connect", "p1.d": "Meet other Indonesian mothers near you, from London to Edinburgh, in person and online.",
  "p2.t": "Learn", "p2.d": "Talks, classes and practical guides on life, parenting and work in the UK.",
  "p3.t": "Grow", "p3.d": "A safe space to support each other, look after your mental health and develop yourself.",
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
  "team.eyebrow": "Our team", "team.h": "Meet the", "team.h2": "volunteer mums.",
  "team.lead": "IBUK is run by mothers who make time between studying, working and looking after their families.",
  "join.eyebrow": "Join", "join.h": "There's a place for you here.",
  "j1.t": "Join the WhatsApp group", "j1.d": "Fill in a short form to join the IBUK community WhatsApp group.", "j1.b": "WhatsApp join form",
  "j2.t": "Come to an event", "j2.d": "Join a meet-up, Mom Talks or a family gathering, on your own or with the family.", "j2.b": "See events",
  "j3.t": "Volunteer", "j3.d": "Pick one of six teams. No experience needed, just the wish to share.",
  "sij.p": "Missing home cooking? Order food from the Stirring in Joy kitchen.",
  "sij.b": "Order food", "sij.n": "London only · limited", "sij.f": "Stirring in Joy · order food",
  "lk.eyebrow": "Links", "lk.h": "All IBUK links",
  "lk.vol": "Become an IBUK volunteer", "lk.cast": "Mom Cast IBUK", "lk.wa": "Join the IBUK WhatsApp community",
  "lk.book": "Order the book Rumah di Rantau", "lk.rsvp": "RSVP Year-End Gathering", "lk.ig": "IBUK on Instagram",
  "lk.wa2": "IBUK WhatsApp group", "lk.book2": "Book: Rumah di Rantau",
  "faq.h": "Frequently asked questions",
  "q1": "Who can join IBUK?", "a1": "Any Indonesian mother living in the United Kingdom, whether studying, working or at home, in any city.",
  "q2": "Is there a membership fee?", "a2": "Most IBUK activities are open and free. If an event has a fee, we announce it on Instagram.",
  "q3": "I don't live in London. Can I still take part?", "a3": "Of course. Many activities are online on Zoom, and meet-ups happen in different cities.",
  "q4": "How do I become a volunteer?", "a4": "Fill in the form at bit.ly/DaftarVolunteerIBUK and the Membership & Outreach team will be in touch.",
  "foot.h": "Empowered mothers, happy families.",
  "foot.p": "A community for Indonesian mothers in the United Kingdom to connect, learn and grow together.",
  "foot.explore": "Explore", "foot.contact": "Connect",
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
  try { localStorage.setItem("ibuk-lang", l); } catch (e) {}
}

/* ---- team tabs + polaroids ---- */
const tabs = document.querySelector("#team .tabs");
const panels = document.getElementById("team-panels");
let activeTeam = "all";
const initials = n => n.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase();
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function polaroids(t) {
  return `<div class="polaroids">${t.people.map((p, i) => {
    const person = typeof p === "string" ? { n: p } : p;
    const [c1, c2] = SWATCH[(i + t.key.length) % SWATCH.length];
    const ph = person.photo ? `<img src="${esc(person.photo)}" alt="" loading="lazy">` : initials(person.n);
    return `<figure class="polaroid" style="margin:0"><div class="ph" style="--c1:${c1};--c2:${c2}">${ph}</div><b>${esc(person.n)}</b><small>${person.role ? esc(person.role[lang]) : ""}</small></figure>`;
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
      <p class="team-count">${lang === "en" ? `${total} volunteer mums across ${TEAMS.length} teams` : `${total} ibu relawan di ${TEAMS.length} tim`}</p>
      ${TEAMS.map(t => `<div class="team-group"><div class="team-title"><h3>${esc(t.name[0])} <span class="script">${t.name[1]}</span></h3></div>${polaroids(t)}</div>`).join("")}
    </div>`;
  panels.innerHTML = all + TEAMS.map(t => `
    <div class="team-panel${t.key === activeTeam ? " on" : ""}" role="tabpanel" id="panel-${t.key}" aria-labelledby="tab-${t.key}">
      <div class="team-title"><h3>${esc(t.name[0])} <span class="script">${t.name[1]}</span></h3><p>${esc(t[lang])}</p></div>
      ${polaroids(t)}
    </div>`).join("");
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

let saved = "id";
try { saved = localStorage.getItem("ibuk-lang") || "id"; } catch (e) {}
setLang(saved);
