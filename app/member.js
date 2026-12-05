/* Member area (anggota/): a member's own things, in the same left-menu frame as the backoffice.
   The menu has five themes; each opens a sub menu with the member's own list first and the matching
   action on the public site after it. Only one sub menu is open at a time. */
(() => {
  const { esc, api, session, profile, roles, ago, fmtDate, rupiah, ROOT } = IBUK;
  const app = document.getElementById("app");
  const enc = encodeURIComponent;
  const first = n => String(n || "Ibu").trim().split(/\s+/)[0];
  const chip = (c, l) => `<span class="chip ${c}">${esc(l)}</span>`;

  const ST = { pending: ["gold", "Menunggu verifikasi"], verified: ["green", "Anggota terverifikasi"], rejected: ["rose", "Belum dapat diterima"] };
  const VOL = { new: ["gold", "Baru masuk"], reviewing: ["gold", "Ditinjau"], accepted: ["green", "Diterima"], not_now: ["", "Belum saat ini"] };
  const ORD = { new: ["gold", "Menunggu rincian"], awaiting_payment: ["gold", "Menunggu pembayaran"], paid: ["green", "Lunas"], printing: ["green", "Dicetak"], shipped: ["green", "Dikirim"], cancelled: ["rose", "Dibatalkan"] };
  const STEPS = [["new", "Dipesan"], ["awaiting_payment", "Rincian"], ["paid", "Lunas"], ["printing", "Dicetak"], ["shipped", "Dikirim"]];
  const STORY = { pending: ["gold", "Ditinjau"], published: ["green", "Terbit"], hidden: ["", "Disembunyikan"] };
  const ATT = { in_person: "Hadir langsung", online: "Hadir online", not_attending: "Belum bisa hadir" };
  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON = {
    beranda: ic("M4 11.5 12 4l8 7.5V20h-5v-5H9v5H4z"),
    komunitas: ic("M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19c.4-2.9 2.6-4.5 5.5-4.5s5.1 1.6 5.5 4.5M16 11a2.5 2.5 0 1 0 0-5M17.5 14.7c1.7.5 2.8 1.9 3 4.3"),
    cerita: ic("M4 5h16v11H10l-5 4v-4H4z"),
    buku: ic("M6 4h12v16H6zM9.5 4v16"),
    relawan: ic("M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"),
    lain: ic("M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"),
    kerja: ic("M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"),
    grup: ic("M9 15l6-6M10.5 6.5l1-1a4 4 0 0 1 5.7 5.7l-1 1M13.5 17.5l-1 1a4 4 0 0 1-5.7-5.7l1-1"),
    acara: ic("M5 6h14v14H5zM5 10h14M9 3v4M15 3v4"),
  };
  const CHEV = `<svg class="bo-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;

  async function main() {
    const user = await session();
    if (!user) return location.replace(ROOT + "masuk/?next=anggota");
    document.body.classList.add("app", "bo-on");
    app.className = "";
    app.innerHTML = `<div class="wrap" style="padding-top:40px"><div class="skel"></div><div class="skel"></div></div>`;
    const uid = enc(user.id);
    const [prof, links, rs, vol, ord, st, rl] = await Promise.all([
      profile(), api("/member_links?select=*&order=sort").catch(() => []),
      api(`/rsvps?select=*,events(title,starts_at,slug)&user_id=eq.${uid}&order=created_at.desc`), api(`/volunteer_applications?select=*&user_id=eq.${uid}&order=created_at.desc`),
      api(`/book_orders?select=*&user_id=eq.${uid}&order=created_at.desc`), api(`/stories_feed?select=*&author_id=eq.${uid}&order=created_at.desc`), roles(),
    ]);
    const status = prof ? prof.member_status : null, verified = status === "verified";

    /* menu: [key, label, icon, sub items]; a sub item is a view here ({ v }) or a page of the site ({ href }) */
    const MENU = [
      ["komunitas", "Komunitas", [{ v: "grup", l: "Grup WhatsApp" }, { v: "acara", l: "Acara saya", n: rs.length }, { href: ROOT + "rsvp/", l: "RSVP acara berikutnya" }]],
      ["cerita", "Cerita", [{ v: "cerita", l: "Cerita saya", n: st.length }, { href: ROOT + "cerita/", l: "Tulis cerita" }]],
      ["buku", "Buku", [{ v: "buku", l: "Pesanan saya", n: ord.length }, { href: ROOT + "buku/", l: "Pesan Rumah di Rantau" }]],
      ["relawan", "Relawan", [{ v: "relawan", l: "Pendaftaran saya", n: vol.length }, { href: ROOT + "relawan/", l: "Daftar jadi relawan" }]],
      ["lain", "Lainnya", [{ href: ROOT + "podcast/", l: "Mom Cast" }, { href: IBUK.SIJ, l: "Stirring Up Joy", ext: true }]],
    ];
    const groupOf = v => (MENU.find(g => g[2].some(i => i.v === v)) || [])[0];
    const S = { view: "beranda", group: null };
    const { nav, pane, here } = IBUK.side(app, {
      sub: "Ruang anggota", home: "beranda", user, who: prof ? ST[status][1] : "Belum mendaftar",
      links: rl.length ? `<a href="${ROOT}admin/">Ruang kerja relawan</a>` : "",
    });

    /* ---------- building blocks ---------- */
    const row = ({ icon, name, sub, right = "", more = "" }) => `<article class="bo-row"><div class="bo-row-main"><span class="av">${icon}</span><div class="bo-who"><b>${esc(name)}</b><small>${esc(sub)}</small></div><div class="bo-acts">${right}</div></div>${more}</article>`;
    const list = (items, fn, empty, href, cta) => items.length ? `<div class="bo-list">${items.map(fn).join("")}</div>` : `<div class="bo-empty">${empty}<br><a class="btn sm gold" style="margin-top:14px" href="${href}">${cta}</a></div>`;
    const steps = o => o.status === "cancelled" ? "" : `<ol class="mb-steps" aria-label="Perjalanan pesanan">${STEPS.map(([k, l], i) => { const at = STEPS.findIndex(s => s[0] === o.status); return `<li class="${i < at ? "done" : i === at ? "now" : ""}"${i === at ? ' aria-current="step"' : ""}>${l}</li>`; }).join("")}</ol>`;
    const tile = (v, n, label, hint) => `<a class="bo-task mb" href="#${v}"><b>${n}</b><span>${label}</span><small>${hint}</small><em>Buka →</em></a>`;

    /* ---------- views ---------- */
    const V = {
      beranda() {
        const next = !prof ? ["Lengkapi pendaftaran anggota", "Isi formulir singkat untuk bergabung dengan komunitas dan grup WhatsApp IBUK.", ROOT + "gabung/", "Mulai (5 menit)"]
          : status === "pending" ? ["Pendaftaran sedang diverifikasi", "Tim Membership biasanya memverifikasi dalam 1–3 hari. Sambil menunggu, baca cerita para ibu.", ROOT + "cerita/", "Baca Cerita IBUK"]
          : status === "rejected" ? ["Pendaftaran belum dapat diterima", "Hubungi tim Membership lewat Instagram @ibuberdaya.uk bila ada yang ingin ditanyakan.", "https://www.instagram.com/ibuberdaya.uk/", "Buka Instagram"]
          : links.length ? ["Gabung grup WhatsApp", "Tautan grup khusus anggota sudah tersedia untuk Ibu.", "#grup", "Lihat tautan grup"]
          : !st.length ? ["Tulis cerita pertamamu", "Setiap ibu punya cerita. Bagikan pengalaman merantau, mengasuh, atau belajar.", ROOT + "cerita/", "Tulis cerita"]
          : ["Ada acara baru?", "Lihat acara IBUK berikutnya dan kabari kehadiran Ibu.", ROOT + "rsvp/", "RSVP acara"];
        return { title: `Halo, ${esc(first(prof ? prof.name : user.name))}`, crumb: prof ? chip(...ST[status]) : chip("", "Belum mendaftar"), sub: esc(user.email) + (prof && prof.uk_city ? " · " + esc(prof.uk_city) : ""),
          body: `<h2 class="bo-h">Langkah berikutnya</h2><div class="bo-event mb-next"><div><b>${next[0]}</b><small>${next[1]}</small></div><a class="btn gold" href="${next[2]}"${/^https/.test(next[2]) && !next[2].startsWith(ROOT) ? ' target="_blank" rel="noopener"' : ""}>${next[3]}</a></div>
            <h2 class="bo-h">Milik saya</h2><div class="bo-tasks">${tile("acara", rs.length, "acara saya", "RSVP yang sudah Ibu kirim.")}${tile("cerita", st.length, "cerita saya", "Cerita yang Ibu tulis di Cerita IBUK.")}${tile("buku", ord.length, "pesanan buku", "Rumah di Rantau.")}${tile("relawan", vol.length, "pendaftaran relawan", "Divisi yang Ibu minati.")}</div>` };
      },
      grup: () => ({ title: "Grup WhatsApp", sub: "Tautan grup khusus anggota. Mohon tidak dibagikan ke luar komunitas.",
        body: !prof ? `<div class="bo-empty">Tautan grup tersedia setelah Ibu mendaftar.<br><a class="btn sm gold" style="margin-top:14px" href="${ROOT}gabung/">Daftar jadi anggota</a></div>`
          : !verified ? `<div class="bo-empty"><b>Sebentar lagi.</b> Tautan grup muncul di sini setelah tim Membership memverifikasi pendaftaran Ibu (biasanya 1–3 hari).</div>`
          : links.length ? `<div class="bo-list">${links.map(l => row({ icon: ICON.grup, name: l.label, sub: "Khusus anggota terverifikasi", right: `<a class="btn sm gold" href="${esc(l.url)}" target="_blank" rel="noopener">Buka grup</a>` })).join("")}</div>`
          : `<div class="bo-empty">Tautan grup akan segera ditambahkan tim Membership.</div>` }),
      acara: () => ({ title: "Acara saya", sub: "RSVP yang sudah Ibu kirim.", tools: `<a class="btn sm ghost" href="${ROOT}rsvp/">RSVP acara berikutnya</a>`,
        body: list(rs, r => row({ icon: ICON.acara, name: r.events.title, sub: fmtDate(r.events.starts_at), right: chip(r.attendance === "not_attending" ? "" : "green", ATT[r.attendance] + (r.attendance === "in_person" ? " · " + r.party_size + " orang" : "")) }), "Belum ada RSVP.", ROOT + "rsvp/", "RSVP acara berikutnya") }),
      cerita: () => ({ title: "Cerita saya", sub: "Cerita yang Ibu tulis. Cerita baru tampil setelah ditinjau tim.", tools: `<a class="btn sm ghost" href="${ROOT}cerita/">Tulis cerita</a>`,
        body: list(st, s => row({ icon: ICON.cerita, name: s.title || s.body.slice(0, 60) + (s.body.length > 60 ? "…" : ""), sub: `${ago(s.created_at)} · ${s.hug_count} peluk · ${s.reply_count} balasan`, right: chip(...STORY[s.status]) }), "Belum ada cerita. Setiap ibu punya cerita.", ROOT + "cerita/", "Tulis cerita pertama") }),
      buku: () => ({ title: "Pesanan saya", sub: "Rumah di Rantau: kisah para ibu Indonesia di Inggris Raya.", tools: `<a class="btn sm ghost" href="${ROOT}buku/">Pesan buku</a>`,
        body: list(ord, o => row({ icon: ICON.buku, name: `${o.ref} · ${o.qty} eksemplar`, sub: rupiah(o.qty * o.unit_price_idr) + (o.shipping_idr != null ? ` + ongkir ${rupiah(o.shipping_idr)} = ${rupiah(o.qty * o.unit_price_idr + o.shipping_idr)}` : " + ongkir (sedang dihitung tim)"), right: chip(...ORD[o.status]), more: steps(o) }), "Belum ada pesanan.", ROOT + "buku/", "Pesan buku") }),
      relawan: () => ({ title: "Pendaftaran relawan", sub: "Divisi yang Ibu minati dan status pendaftarannya.", tools: `<a class="btn sm ghost" href="${ROOT}relawan/">Daftar jadi relawan</a>`,
        body: list(vol, v => row({ icon: ICON.relawan, name: v.divisions.join(", "), sub: "Dikirim " + ago(v.created_at) + (v.assigned_team ? " · ditempatkan di " + v.assigned_team : ""), right: chip(...VOL[v.status]) }), "Punya waktu dan semangat untuk berbagi?", ROOT + "relawan/", "Daftar jadi relawan") }),
    };

    function renderNav() {
      const item = (g, label, subs) => {
        const open = S.group === g, has = !open && subs.some(i => i.v === S.view);
        return `<li${open ? ' class="on"' : has ? ' class="has"' : ""}><button type="button" class="bo-l" data-g="${g}" aria-expanded="${open}">${ICON[g]}<span>${label}</span>${CHEV}</button>
          ${open ? `<ul class="bo-sub">${subs.map(i => i.v ? `<li><a href="#${i.v}"${S.view === i.v ? ' aria-current="true"' : ""}><span>${i.l}</span>${i.n != null ? `<i>${i.n}</i>` : ""}</a></li>` : `<li><a href="${esc(i.href)}"${i.ext ? ' target="_blank" rel="noopener"' : ""}><span>${i.l}</span><i>${i.ext ? "↗" : "→"}</i></a></li>`).join("")}</ul>` : ""}</li>`;
      };
      nav.innerHTML = `<ul><li${S.view === "beranda" ? ' class="on"' : ""}><a class="bo-l" href="#beranda"${S.view === "beranda" ? ' aria-current="page"' : ""}>${ICON.beranda}<span>Beranda</span></a></li></ul>
        <p class="bo-g">Milik saya</p><ul>${MENU.slice(0, 4).map(g => item(...g)).join("")}</ul>
        <p class="bo-g">Jelajahi</p><ul>${item(...MENU[4])}${rl.length ? `<li><a class="bo-l" href="${ROOT}admin/">${ICON.kerja}<span>Ruang kerja relawan</span></a></li>` : ""}</ul>`;
    }
    function show(v) {
      if (!V[v]) v = "beranda";
      S.view = v; S.group = groupOf(v) || null;
      const p = V[v]();
      renderNav();
      here(p.title.replace(/<[^>]+>/g, ""));
      pane.innerHTML = `<header class="bo-top"><div><h1>${p.title}${p.crumb ? ` <span class="mb-crumb">${p.crumb}</span>` : ""}</h1><p>${p.sub}</p></div>${p.tools ? `<div class="bo-tools">${p.tools}</div>` : ""}</header>${p.body}`;
    }
    /* a theme opens its sub menu (and closes the one that was open); it does not leave the current view */
    nav.addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (!b) return; S.group = S.group === b.dataset.g ? null : b.dataset.g; renderNav(); nav.querySelector(`[data-g="${b.dataset.g}"]`).focus(); });
    addEventListener("hashchange", () => { show(location.hash.slice(1)); scrollTo(0, 0); });
    show(location.hash.slice(1));
  }

  main().catch(e => { app.innerHTML = `<div class="wrap"><div class="narrow"><p class="note bad">Halaman gagal dimuat: ${esc(e.message)}. <button class="linkbtn" onclick="location.reload()">Coba lagi</button></p></div></div>`; });
})();
