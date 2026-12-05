/* Cerita IBUK (microblog), halaman anggota, and admin. */
(() => {
  const { esc, api, session, profile, roles, toast, avatar, ago, fmtDate, rupiah, ROOT } = IBUK;
  const page = document.body.dataset.page;
  const app = document.getElementById("app");
  IBUK.shell(page);
  const head = (eyebrow, h1, p) => `<div class="page-head"><p class="eyebrow">${eyebrow}</p><h1>${h1}</h1>${p ? `<p>${p}</p>` : ""}</div>`;
  const enc = encodeURIComponent;
  const TOPICS = ["Cerita", "Merantau", "Pengasuhan", "Sekolah anak", "Studi", "Kerja", "Dapur", "Kesehatan", "Tips"];
  const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const BUBBLE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const SHARE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4l4 4M5 13v6h14v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  /* ============================ CERITA ============================ */
  async function cerita() {
    const q = new URLSearchParams(location.search);
    let filter = q.get("topik") || "semua";
    app.innerHTML = `<div class="wrap"><div class="narrow">
      ${head("Cerita IBUK", `Setiap ibu punya <span class="script">cerita.</span>`, "Cerita pendek dari ibu-ibu Indonesia di Inggris: tentang merantau, mengasuh, belajar, dan bertumbuh. Baca, beri peluk, dan tulis ceritamu sendiri.")}
      <div id="composer"></div>
      <div class="tchips" role="group" aria-label="Saring cerita">${[["semua", "Semua"], ["buku", "📖 Rumah di Rantau"], ["anggota", "Dari anggota"], ...TOPICS.map(t => [t, t])].map(([k, l]) => `<button type="button" class="tchip" data-k="${esc(k)}" aria-pressed="${k === filter}">${esc(l)}</button>`).join("")}</div>
      <div id="feed" aria-live="polite"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>
    </div></div>`;
    const feedEl = app.querySelector("#feed"), compEl = app.querySelector("#composer");
    const [user, prof] = await Promise.all([session(), profile().catch(() => null)]);
    let mine = new Set(), mod = false;
    if (user) [mine, mod] = await Promise.all([api("/story_hugs?select=story_id&user_id=eq." + enc(user.id)).then(r => new Set(r.map(x => x.story_id))), roles().then(r => r.includes("stories") || r.includes("super_admin"))]);

    /* composer */
    if (!user) compEl.innerHTML = `<div class="card" style="margin-bottom:16px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:200px"><h3 style="margin:0">Punya cerita untuk dibagikan?</h3><p class="muted small" style="margin:2px 0 0">Masuk atau gabung dulu supaya ceritamu tercatat atas namamu.</p></div><a class="btn sm ghost" href="${ROOT}masuk/?next=cerita">Masuk</a><a class="btn sm gold" href="${ROOT}gabung/">Gabung IBUK</a></div>`;
    else if (!prof) compEl.innerHTML = `<div class="card" style="margin-bottom:16px"><h3>Satu langkah lagi sebelum menulis</h3><p class="muted small">Lengkapi pendaftaran anggota supaya cerita tampil dengan nama dan kota Ibu.</p><a class="btn sm gold" href="${ROOT}gabung/">Lengkapi pendaftaran</a></div>`;
    else {
      compEl.innerHTML = `<form class="card composer f" style="margin-bottom:16px;gap:10px" novalidate>
        <div style="display:flex;gap:12px;align-items:center">${avatar(prof.name)}<div><b style="font-size:15px">${esc(prof.name)}</b><br><small class="muted">${esc(prof.uk_city || "UK")}</small></div></div>
        <input type="text" name="title" maxlength="140" placeholder="Judul (opsional)" aria-label="Judul cerita (opsional)">
        <textarea name="body" maxlength="1000" placeholder="Apa cerita Ibu hari ini?" aria-label="Isi cerita" required></textarea>
        <div class="row2"><select name="topic" aria-label="Topik">${TOPICS.map(t => `<option>${t}</option>`).join("")}</select><span class="count" aria-live="off">0/1000</span><button class="btn sm gold" type="submit">Bagikan</button></div>
        ${prof.member_status !== "verified" ? `<p class="note warn" style="margin:0">Keanggotaan Ibu masih ditinjau. Cerita akan tampil untuk semua setelah disetujui tim IBUK.</p>` : ""}
        <p class="small muted" style="margin:0">Cerita tampil untuk publik dengan nama dan kota Ibu. Jangan tulis alamat, nomor telepon, atau nama lengkap anak.</p>
      </form>`;
      const cf = compEl.querySelector("form"), cnt = cf.querySelector(".count");
      cf.elements.body.addEventListener("input", () => { cnt.textContent = cf.elements.body.value.length + "/1000"; });
      cf.addEventListener("submit", async e => {
        e.preventDefault();
        const body = cf.elements.body.value.trim(); if (!body) return cf.elements.body.focus();
        try {
          const [s] = await IBUK.busy(e.submitter, () => api("/stories", { method: "POST", body: { body, title: cf.elements.title.value.trim() || null, topic: cf.elements.topic.value }, prefer: "return=representation" }));
          cf.reset(); cnt.textContent = "0/1000";
          toast(s.status === "published" ? "Cerita dibagikan 🤍" : "Cerita terkirim, menunggu tinjauan tim IBUK");
          load();
        } catch (err) { toast(err.message); }
      });
    }

    /* feed */
    let stories = [];
    async function load() {
      let path = "/stories_feed?select=*&order=published_at.desc.nullsfirst,created_at.desc&limit=100";
      if (filter === "buku") path += "&source=eq.book"; else if (filter === "anggota") path += "&source=eq.member"; else if (filter !== "semua") path += "&topic=eq." + enc(filter);
      try { stories = await api(path); } catch (e) { feedEl.innerHTML = `<p class="note bad">Cerita gagal dimuat: ${esc(e.message)}</p>`; return; }
      render();
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
    }
    function card(s) {
      const book = s.source === "book", own = user && s.author_id === user.id;
      return `<article class="story" id="${book ? esc(s.slug) : "c" + s.id}" data-id="${s.id}">
        <div class="story-head">${avatar(s.author_name, s.photo)}<div class="who"><b>${esc(s.author_name)}</b><small>${book ? "Penulis Rumah di Rantau" : esc(s.author_city || "UK") + " · " + ago(s.published_at || s.created_at)}</small></div><span class="chip ${book ? "dark" : "green"}">${esc(s.topic)}</span></div>
        ${s.status !== "published" ? `<p style="margin:0 0 10px"><span class="chip gold">${s.status === "pending" ? "Menunggu tinjauan" : "Disembunyikan"}</span></p>` : ""}
        ${s.title ? `<h3>${esc(s.title)}</h3>` : ""}
        <p class="body">${esc(s.body)}</p>
        ${book ? `<p class="from-book">📖 Cuplikan dari buku <a href="${ROOT}buku/">Rumah di Rantau</a></p>` : ""}
        <div class="story-foot">
          <button type="button" class="hug" aria-pressed="${mine.has(s.id)}" aria-label="Peluk cerita ini">${HEART}<span>${s.hug_count ? s.hug_count + " " : ""}Peluk</span></button>
          <button type="button" class="rep-btn" aria-expanded="false">${BUBBLE}<span>${s.reply_count ? s.reply_count + " " : ""}Balasan</span></button>
          <button type="button" class="share-btn" aria-label="Bagikan tautan cerita">${SHARE}<span>Bagikan</span></button>
          <span class="sp"></span>
          ${mod && s.status !== "published" ? `<button type="button" class="btn sm" data-act="published">Terbitkan</button>` : ""}
          ${mod && s.status === "published" && !book ? `<button type="button" class="btn sm ghost" data-act="hidden">Sembunyikan</button>` : ""}
          ${own ? `<button type="button" class="btn sm danger" data-act="delete">Hapus</button>` : ""}
        </div>
        <div class="replies" hidden></div>
      </article>`;
    }
    function render() {
      feedEl.innerHTML = stories.length ? stories.map(card).join("") : `<div class="empty"><p>Belum ada cerita di sini.</p>${prof ? "<p>Jadilah yang pertama menulis. 🤍</p>" : ""}</div>`;
    }
    app.querySelector(".tchips").addEventListener("click", e => {
      const b = e.target.closest(".tchip"); if (!b) return;
      filter = b.dataset.k;
      app.querySelectorAll(".tchip").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      history.replaceState(null, "", filter === "semua" ? location.pathname : "?topik=" + enc(filter));
      feedEl.innerHTML = `<div class="skel"></div><div class="skel"></div>`; load();
    });
    const needLogin = () => { toast("Masuk dulu untuk ikut berinteraksi"); setTimeout(() => location.href = ROOT + "masuk/?next=cerita", 900); };
    async function openReplies(art, s) {
      const box = art.querySelector(".replies"); box.hidden = false;
      box.innerHTML = `<p class="small muted">Memuat…</p>`;
      const rs = await api(`/story_replies?select=*&story_id=eq.${s.id}&order=created_at.asc`);
      box.innerHTML = rs.map(r => `<div class="reply">${avatar(r.author_name)}<div class="bub"><b>${esc(r.author_name)} <small class="muted" style="font-weight:400">· ${ago(r.created_at)}</small></b><span>${esc(r.body)}</span></div></div>`).join("")
        + (prof ? `<form class="reply-form"><input name="body" maxlength="500" placeholder="Tulis balasan yang hangat…" aria-label="Balasan" required><button class="btn sm" type="submit">Kirim</button></form>`
          : `<p class="small muted" style="margin:0">${user ? `<a href="${ROOT}gabung/">Lengkapi pendaftaran</a>` : `<a href="${ROOT}masuk/?next=cerita">Masuk</a>`} untuk membalas.</p>`);
      box.querySelector("form")?.addEventListener("submit", async e => {
        e.preventDefault(); const inp = e.target.elements.body; if (!inp.value.trim()) return;
        try { await api("/story_replies", { method: "POST", body: { story_id: s.id, body: inp.value.trim() } }); s.reply_count++; art.querySelector(".rep-btn span").textContent = s.reply_count + " Balasan"; openReplies(art, s); }
        catch (err) { toast(err.message); }
      });
    }
    feedEl.addEventListener("click", async e => {
      const art = e.target.closest(".story"); if (!art) return;
      const s = stories.find(x => x.id == art.dataset.id);
      const hug = e.target.closest(".hug"), rep = e.target.closest(".rep-btn"), sh = e.target.closest(".share-btn"), act = e.target.closest("[data-act]");
      try {
        if (hug) {
          if (!user) return needLogin();
          const on = mine.has(s.id);
          if (on) { await api(`/story_hugs?story_id=eq.${s.id}&user_id=eq.${enc(user.id)}`, { method: "DELETE" }); mine.delete(s.id); s.hug_count--; }
          else { await api("/story_hugs", { method: "POST", body: { story_id: s.id } }); mine.add(s.id); s.hug_count++; }
          hug.setAttribute("aria-pressed", String(!on)); hug.querySelector("span").textContent = (s.hug_count ? s.hug_count + " " : "") + "Peluk";
        } else if (rep) {
          const open = rep.getAttribute("aria-expanded") === "true";
          rep.setAttribute("aria-expanded", String(!open));
          if (open) art.querySelector(".replies").hidden = true; else await openReplies(art, s);
        } else if (sh) {
          const url = location.origin + location.pathname + "#" + art.id;
          if (navigator.share) await navigator.share({ title: s.title || "Cerita IBUK", text: `${s.title || "Cerita"} oleh ${s.author_name}`, url }).catch(() => {});
          else { await navigator.clipboard.writeText(url); toast("Tautan cerita disalin"); }
        } else if (act) {
          if (act.dataset.act === "delete") { if (!confirm("Hapus cerita ini? Tindakan ini tidak bisa dibatalkan.")) return; await api(`/stories?id=eq.${s.id}`, { method: "DELETE" }); toast("Cerita dihapus"); }
          else { await api(`/stories?id=eq.${s.id}`, { method: "PATCH", body: { status: act.dataset.act } }); toast(act.dataset.act === "published" ? "Cerita diterbitkan" : "Cerita disembunyikan"); }
          load();
        }
      } catch (err) { toast(err.message); }
    });
    load();
  }

  /* ============================ ANGGOTA ============================ */
  const ST = { pending: ["gold", "Menunggu verifikasi"], verified: ["green", "Anggota terverifikasi"], rejected: ["rose", "Belum dapat diterima"] };
  const VOL = { new: ["gold", "Baru masuk"], reviewing: ["gold", "Ditinjau"], accepted: ["green", "Diterima"], not_now: ["", "Belum saat ini"] };
  const ORD = { new: ["gold", "Menunggu rincian"], awaiting_payment: ["gold", "Menunggu pembayaran"], paid: ["green", "Lunas"], printing: ["green", "Dicetak"], shipped: ["green", "Dikirim"], cancelled: ["rose", "Dibatalkan"] };
  const ATT = { in_person: "Hadir langsung", online: "Hadir online", not_attending: "Belum bisa hadir" };
  const chip = ([c, l]) => `<span class="chip ${c}">${l}</span>`;
  async function anggota() {
    const user = await session();
    if (!user) return location.replace(ROOT + "masuk/?next=anggota");
    app.innerHTML = `<div class="wrap"><div class="mid"><div class="skel"></div><div class="skel"></div></div></div>`;
    const uid = enc(user.id);
    const [prof, links, rs, vol, ord, st, rl] = await Promise.all([
      profile(), api("/member_links?select=*&order=sort").catch(() => []),
      api(`/rsvps?select=*,events(title,starts_at,slug)&user_id=eq.${uid}&order=created_at.desc`), api(`/volunteer_applications?select=*&user_id=eq.${uid}&order=created_at.desc`),
      api(`/book_orders?select=*&user_id=eq.${uid}&order=created_at.desc`), api(`/stories_feed?select=*&author_id=eq.${uid}&order=created_at.desc`), roles(),
    ]);
    const row = (t, s, right) => `<div class="list-row"><div class="grow"><b>${t}</b><small>${s}</small></div>${right}</div>`;
    const empty = (t, href, cta) => `<p class="muted small" style="margin:6px 0 12px">${t}</p><a class="btn sm ghost" href="${ROOT}${href}">${cta}</a>`;
    app.innerHTML = `<div class="wrap"><div class="mid">
      <div class="hero-card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <div style="flex:1;min-width:200px"><span class="chip">${prof ? ST[prof.member_status][1] : "Belum mendaftar"}</span><h2 style="margin-bottom:4px">Halo, ${esc((prof?.name || user.name || "Ibu").split(" ")[0])}</h2><span style="opacity:.8;font-size:14px">${esc(user.email)}${prof?.uk_city ? " · " + esc(prof.uk_city) : ""}</span></div>
        ${rl.length ? `<a class="btn gold sm" href="${ROOT}admin/">Buka admin</a>` : ""}<button class="btn sm ghost" id="out" style="color:var(--cream);border-color:rgba(251,243,223,.4)">Keluar</button>
      </div>
      ${!prof ? `<div class="card"><h2>Lengkapi pendaftaran anggota</h2><p class="muted">Isi formulir singkat untuk bergabung dengan komunitas dan grup WhatsApp IBUK.</p><a class="btn gold" href="${ROOT}gabung/">Mulai (5 menit)</a></div>` : ""}
      <div class="grid2" style="align-items:start;margin-top:16px">
        <div>
          <div class="card"><h2>Komunitas WhatsApp</h2>${!prof ? `<p class="muted small">Tersedia setelah mendaftar.</p>` : prof.member_status !== "verified" ? `<p class="muted small" style="margin:6px 0 0">Tautan grup muncul di sini setelah tim Membership memverifikasi pendaftaran Ibu (biasanya 1–3 hari).</p>` : links.length ? `<div class="list">${links.map(l => row(esc(l.label), "Khusus anggota, mohon tidak dibagikan", `<a class="btn sm" href="${esc(l.url)}" target="_blank" rel="noopener">Buka grup</a>`)).join("")}</div>` : `<p class="muted small">Tautan grup akan segera ditambahkan tim Membership.</p>`}</div>
          <div class="card"><h2>Acara saya</h2>${rs.length ? `<div class="list">${rs.map(r => row(esc(r.events.title), fmtDate(r.events.starts_at, { day: "numeric", month: "long", year: "numeric" }), `<span class="chip ${r.attendance === "not_attending" ? "" : "green"}">${ATT[r.attendance]}${r.attendance === "in_person" ? " · " + r.party_size : ""}</span>`)).join("")}</div>` : empty("Belum ada RSVP.", "rsvp/", "RSVP acara berikutnya")}</div>
          <div class="card"><h2>Mom Cast</h2><p class="muted small" style="margin:6px 0 12px">Podcast IBUK, dari ibu untuk ibu.</p><a class="btn sm ghost" href="https://open.spotify.com/show/3X0q2swq9qjsobljjqjM91" target="_blank" rel="noopener">Dengarkan di Spotify ↗</a></div>
        </div>
        <div>
          <div class="card"><h2>Cerita saya</h2>${st.length ? `<div class="list">${st.map(s => row(esc(s.title || s.body.slice(0, 60) + (s.body.length > 60 ? "…" : "")), `${ago(s.created_at)} · ${s.hug_count} peluk · ${s.reply_count} balasan`, `<span class="chip ${s.status === "published" ? "green" : "gold"}">${s.status === "published" ? "Terbit" : s.status === "pending" ? "Ditinjau" : "Disembunyikan"}</span>`)).join("")}</div><a class="btn sm ghost" style="margin-top:12px" href="${ROOT}cerita/">Tulis lagi</a>` : empty("Belum ada cerita. Setiap ibu punya cerita.", "cerita/", "Tulis cerita pertama")}</div>
          <div class="card"><h2>Relawan</h2>${vol.length ? `<div class="list">${vol.map(v => row(v.divisions.map(esc).join(", "), "Dikirim " + ago(v.created_at), chip(VOL[v.status]))).join("")}</div>` : empty("Punya waktu dan semangat untuk berbagi?", "relawan/", "Daftar jadi relawan")}</div>
          <div class="card"><h2>Pesanan buku</h2>${ord.length ? `<div class="list">${ord.map(o => row(`${esc(o.ref)} · ${o.qty} eksemplar`, `${rupiah(o.qty * o.unit_price_idr)}${o.shipping_idr != null ? " + ongkir " + rupiah(o.shipping_idr) : " + ongkir (dihitung tim)"}`, chip(ORD[o.status]))).join("")}</div>` : empty("Rumah di Rantau: kisah para ibu Indonesia di Inggris Raya.", "buku/", "Pesan buku")}</div>
          <div class="card"><h2>Stirring Up Joy</h2><p class="muted small" style="margin:6px 0 12px">Khusus London · jumlah terbatas. Pemesanan lewat situs Stirring Up Joy sendiri.</p><a class="btn sm ghost" href="${IBUK.SIJ}" target="_blank" rel="noopener">Pesan makanan ↗</a></div>
        </div>
      </div></div></div>`;
    app.querySelector("#out").addEventListener("click", async () => { await IBUK.signOut(); location.href = ROOT; });
  }

  /* ============================ ADMIN ============================ */
  async function admin() {
    const user = await session();
    if (!user) return location.replace(ROOT + "masuk/?next=admin");
    const rl = await roles(), has = r => rl.includes("super_admin") || rl.includes(r);
    if (!rl.length) { app.innerHTML = `<div class="wrap"><div class="narrow">${head("Admin", "Belum ada akses admin", "Halaman ini untuk tim relawan IBUK. Minta Core team menambahkan peran ke akun " + esc(user.email) + ".")}<a class="btn ghost" href="${ROOT}anggota/">Ke halaman anggota</a></div></div>`; return; }
    const TABS = [["anggota", "Anggota", "membership"], ["cerita", "Cerita", "stories"], ["rsvp", "RSVP", "events"], ["relawan", "Relawan", "membership"], ["buku", "Pesanan buku", "content"], ["tautan", "Tautan grup WA", "membership"]].filter(t => has(t[2]));
    let tab = TABS[0][0];
    app.innerHTML = `<div class="wrap">${head("Admin IBUK", "Ruang kerja relawan", "Peran Anda: " + rl.map(esc).join(", "))}
      <div class="tabs2" role="tablist">${TABS.map(([k, l]) => `<button type="button" class="tchip" role="tab" data-k="${k}">${l}</button>`).join("")}</div><div id="pane"></div></div>`;
    const pane = app.querySelector("#pane");
    const sel = (cur, map, attr) => `<select ${attr}>${Object.entries(map).map(([k, v]) => `<option value="${k}"${k === cur ? " selected" : ""}>${Array.isArray(v) ? v[1] : v}</option>`).join("")}</select>`;
    const tbl = (heads, rows) => rows.length ? `<div class="card tbl-wrap"><table class="tbl"><thead><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>` : `<div class="empty">Belum ada data.</div>`;
    const wa = (num, msg) => `https://wa.me/${String(num).replace(/\D/g, "")}?text=${enc(msg)}`;
    const V = {
      async anggota() {
        const ps = await api("/profiles?select=*&order=created_at.desc&limit=500");
        const n = s => ps.filter(p => p.member_status === s).length;
        return `<div class="kpis"><div class="kpi"><b>${ps.length}</b><span>Pendaftar</span></div><div class="kpi"><b>${n("pending")}</b><span>Menunggu verifikasi</span></div><div class="kpi"><b>${n("verified")}</b><span>Terverifikasi</span></div></div>` +
          tbl(["Nama", "Kota", "Status di UK", "Peran", "Daftar", "Keanggotaan", ""], ps.map(p => `<tr><td><b>${esc(p.name)}</b><br><span class="muted">${esc(p.email || "")}<br>${esc(p.whatsapp || "")}</span></td><td>${esc(p.uk_city || "–")}${p.london_area ? `<br><span class="muted">${esc(p.london_area.split(":")[0])}</span>` : ""}</td><td>${esc(p.study_status)}</td><td>${p.community_roles.map(esc).join(", ")}${p.core_team_interest ? '<br><span class="chip gold">minat core team</span>' : ""}</td><td>${ago(p.created_at)}</td><td>${sel(p.member_status, ST, `data-t="profiles" data-col="member_status" data-key="user_id" data-id="${esc(p.user_id)}"`)}</td><td>${p.whatsapp ? `<a class="btn sm ghost" target="_blank" rel="noopener" href="${wa(p.whatsapp, `Halo ${p.name.split(" ")[0]}, selamat bergabung di komunitas IBUK! 🤍 Pendaftaran Ibu sudah kami verifikasi. Tautan grup WhatsApp ada di ${ROOT}anggota/`)}">WhatsApp</a>` : ""}</td></tr>`));
      },
      async cerita() {
        const ss = await api("/stories_feed?select=*&source=eq.member&order=created_at.desc&limit=200");
        return tbl(["Penulis", "Cerita", "Dikirim", "Status"], ss.map(s => `<tr><td><b>${esc(s.author_name)}</b><br><span class="muted">${esc(s.author_city || "")}</span></td><td style="max-width:520px">${s.title ? `<b>${esc(s.title)}</b><br>` : ""}${esc(s.body)}</td><td>${ago(s.created_at)}</td><td>${sel(s.status, { pending: "Ditinjau", published: "Terbit", hidden: "Disembunyikan" }, `data-t="stories" data-col="status" data-key="id" data-id="${s.id}"`)}</td></tr>`));
      },
      async rsvp() {
        const rs = await api("/rsvps?select=*,events(title)&order=created_at.desc&limit=1000");
        const ip = rs.filter(r => r.attendance === "in_person");
        return `<div class="kpis"><div class="kpi"><b>${ip.reduce((a, r) => a + r.party_size, 0)}</b><span>Orang hadir langsung</span></div><div class="kpi"><b>${ip.length}</b><span>Keluarga hadir langsung</span></div><div class="kpi"><b>${rs.filter(r => r.attendance === "online").length}</b><span>Hadir online</span></div><div class="kpi"><b>${rs.filter(r => r.attendance === "not_attending").length}</b><span>Belum bisa hadir</span></div></div>` +
          tbl(["Nama", "Acara", "Kehadiran", "Jumlah", "Potluck", "Dikirim"], rs.map(r => `<tr><td><b>${esc(r.full_name)}</b></td><td>${esc(r.events.title)}</td><td>${ATT[r.attendance]}</td><td>${r.attendance === "in_person" ? r.party_size : "–"}</td><td>${esc(r.potluck || "–")}</td><td>${ago(r.created_at)}</td></tr>`));
      },
      async relawan() {
        const vs = await api("/volunteer_applications?select=*&order=created_at.desc&limit=500");
        return tbl(["Nama", "Kota", "Kegiatan", "Divisi pilihan", "Dikirim", "Status", ""], vs.map(v => `<tr><td><b>${esc(v.full_name)}</b>${v.nickname ? ` (${esc(v.nickname)})` : ""}<br><span class="muted">${esc(v.whatsapp)}</span></td><td>${esc(v.uk_city)}${v.arrival_year ? `<br><span class="muted">sejak ${v.arrival_year}</span>` : ""}</td><td>${v.activities.map(esc).join(", ")}</td><td>${v.divisions.map(d => `<span class="chip green">${esc(d)}</span>`).join(" ")}</td><td>${ago(v.created_at)}</td><td>${sel(v.status, VOL, `data-t="volunteer_applications" data-col="status" data-key="id" data-id="${v.id}"`)}</td><td><a class="btn sm ghost" target="_blank" rel="noopener" href="${wa(v.whatsapp, `Halo ${v.nickname || v.full_name.split(" ")[0]}, terima kasih sudah mendaftar jadi relawan IBUK! 🤍`)}">WhatsApp</a></td></tr>`));
      },
      async buku() {
        const os = await api("/book_orders?select=*&order=created_at.desc&limit=1000");
        const live = os.filter(o => o.status !== "cancelled");
        return `<div class="kpis"><div class="kpi"><b>${live.length}</b><span>Pesanan</span></div><div class="kpi"><b>${live.reduce((a, o) => a + o.qty, 0)}</b><span>Eksemplar</span></div><div class="kpi"><b>${os.filter(o => o.status === "new").length}</b><span>Perlu dihitung ongkir</span></div></div>` +
          tbl(["Ref", "Pemesan", "Jml", "Penerima & alamat", "Via penulis", "Ongkir (Rp)", "Status"], os.map(o => `<tr><td><b>${esc(o.ref)}</b><br><span class="muted">${ago(o.created_at)}</span></td><td>${esc(o.buyer_name)}<br><span class="muted">${esc(o.buyer_whatsapp)}<br>${esc(o.buyer_email)}</span></td><td>${o.qty}<br><span class="muted">${rupiah(o.qty * o.unit_price_idr)}</span></td><td style="max-width:260px">${esc(o.recipient_name)} · ${esc(o.recipient_whatsapp)}<br><span class="muted">${esc(o.address)}</span></td><td>${esc(o.via_author || "–")}</td><td><input type="number" min="0" step="1000" value="${o.shipping_idr ?? ""}" style="width:100px;padding:6px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink)" data-t="book_orders" data-col="shipping_idr" data-key="id" data-id="${o.id}" aria-label="Ongkos kirim ${esc(o.ref)}"></td><td>${sel(o.status, ORD, `data-t="book_orders" data-col="status" data-key="id" data-id="${o.id}"`)}</td></tr>`));
      },
      async tautan() {
        const ls = await api("/member_links?select=*&order=sort");
        return `<div class="card"><h2>Tautan grup WhatsApp</h2><p class="muted small">Hanya anggota terverifikasi yang bisa melihat tautan ini di halaman anggota.</p>
          <div class="list">${ls.map(l => `<div class="list-row"><div class="grow"><b>${esc(l.label)}</b><small>${esc(l.url)}</small></div><button class="btn sm danger" data-del="${esc(l.key)}">Hapus</button></div>`).join("") || `<p class="muted small">Belum ada tautan.</p>`}</div>
          <form id="addlink" class="f" style="margin-top:16px"><div class="grid2"><input type="text" name="label" placeholder="Nama grup, mis. Grup IBUK UK" required aria-label="Nama grup"><input type="text" name="url" placeholder="https://chat.whatsapp.com/…" required aria-label="Tautan grup"></div><div><button class="btn sm" type="submit">Tambah tautan</button></div></form></div>`;
      },
    };
    async function show(k) {
      tab = k;
      app.querySelectorAll(".tabs2 .tchip").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === k)));
      pane.innerHTML = `<div class="skel"></div>`;
      try { pane.innerHTML = await V[k](); } catch (e) { pane.innerHTML = `<p class="note bad">${esc(e.message)}</p>`; }
    }
    app.querySelector(".tabs2").addEventListener("click", e => { const b = e.target.closest(".tchip"); if (b) show(b.dataset.k); });
    pane.addEventListener("change", async e => {
      const el = e.target.closest("[data-t]"); if (!el) return;
      const v = el.type === "number" ? (el.value === "" ? null : +el.value) : el.value;
      try { await api(`/${el.dataset.t}?${el.dataset.key}=eq.${enc(el.dataset.id)}`, { method: "PATCH", body: { [el.dataset.col]: v } }); toast("Tersimpan"); }
      catch (err) { toast(err.message); show(tab); }
    });
    pane.addEventListener("click", async e => {
      const d = e.target.closest("[data-del]"); if (!d) return;
      if (!confirm("Hapus tautan ini?")) return;
      try { await api("/member_links?key=eq." + enc(d.dataset.del), { method: "DELETE" }); show("tautan"); } catch (err) { toast(err.message); }
    });
    pane.addEventListener("submit", async e => {
      if (e.target.id !== "addlink") return; e.preventDefault();
      const f = e.target, url = f.elements.url.value.trim();
      if (!/^https:\/\//.test(url)) return toast("Tautan harus diawali https://");
      try { await api("/member_links", { method: "POST", body: { key: "wa-" + Date.now(), label: f.elements.label.value.trim(), url, sort: Date.now() % 100000 } }); show("tautan"); } catch (err) { toast(err.message); }
    });
    show(tab);
  }

  ({ cerita, anggota, admin })[page]().catch(e => { app.innerHTML = `<div class="wrap"><div class="narrow"><p class="note bad">Halaman gagal dimuat: ${esc(e.message)}. <button class="linkbtn" onclick="location.reload()">Coba lagi</button></p></div></div>`; });
})();
