/* Cerita IBUK (microblog), laid out like a magazine: one cover story, the rest as short cards, and a
   reader that opens over the page for the full story, its hugs and its replies.
   The member area lives in member.js, the backoffice in admin.js. */
(() => {
  const { esc, api, session, profile, roles, toast, avatar, ago, fmtDate, rupiah, ROOT } = IBUK;
  const page = document.body.dataset.page;
  const app = document.getElementById("app");
  IBUK.shell(page);
  const enc = encodeURIComponent;
  const TOPICS = ["Cerita", "Merantau", "Pengasuhan", "Sekolah anak", "Studi", "Kerja", "Dapur", "Kesehatan", "Tips"];
  const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const BUBBLE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const PEN = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  /* a story's opening words, cut at a word, for cards that have no title or need an excerpt */
  const lede = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const c = t.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(" "), n * .6)).replace(/[\s,;:.]+$/, "") + "…"; };
  /* headline and excerpt of a card: the title and the opening, or (untitled) the opening split in two */
  const parts = (s, n, m) => { if (s.title) return [s.title, lede(s.body, m)]; const h = lede(s.body, n), flat = s.body.replace(/\s+/g, " ").trim(); return [h, lede(flat.slice(h.replace(/…$/, "").length), m)]; };
  const SHARE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4l4 4M5 13v6h14v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  /* ============================ CERITA ============================ */
  async function cerita() {
    const q = new URLSearchParams(location.search);
    let filter = q.get("topik") || "semua";
    app.innerHTML = `<div class="wrap mag-page">
      <header class="mag-head">
        <div><h1 class="ph ph-a"><span class="ph-s">Setiap ibu punya</span> <span class="ph-b">cerita.</span></h1>
          <p class="mag-lead">Cerita pendek dari ibu-ibu Indonesia di Inggris: tentang merantau, mengasuh, belajar, dan bertumbuh.</p></div>
        <button type="button" class="btn gold" id="write" aria-expanded="false" aria-controls="composer">${PEN} Tulis cerita</button>
      </header>
      <div id="composer" hidden></div>
      <div class="tchips" role="group" aria-label="Saring cerita">${[["semua", "Semua"], ["buku", "📖 Rumah di Rantau"], ["anggota", "Dari anggota"], ...TOPICS.map(t => [t, t])].map(([k, l]) => `<button type="button" class="tchip" data-k="${esc(k)}" aria-pressed="${k === filter}">${esc(l)}</button>`).join("")}</div>
      <div id="feed" aria-live="polite"><div class="skel"></div><div class="skel"></div></div>
    </div>`;
    const feedEl = app.querySelector("#feed"), compEl = app.querySelector("#composer"), writeBtn = app.querySelector("#write");
    const compose = on => { compEl.hidden = !on; writeBtn.setAttribute("aria-expanded", String(on)); if (on) compEl.querySelector("textarea, a")?.focus(); };
    writeBtn.addEventListener("click", () => compose(compEl.hidden));
    const [user, prof] = await Promise.all([session(), profile().catch(() => null)]);
    let mine = new Set(), mod = false;
    if (user) [mine, mod] = await Promise.all([api("/story_hugs?select=story_id&user_id=eq." + enc(user.id)).then(r => new Set(r.map(x => x.story_id))), roles().then(r => r.includes("stories") || r.includes("super_admin"))]);

    /* composer */
    if (!user) compEl.innerHTML = `<div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:200px"><h3 style="margin:0">Punya cerita untuk dibagikan?</h3><p class="muted small" style="margin:2px 0 0">Masuk atau gabung dulu supaya ceritamu tercatat atas namamu.</p></div><a class="btn sm ghost" href="${ROOT}masuk/?next=cerita">Masuk</a><a class="btn sm gold" href="${ROOT}gabung/">Gabung IBUK</a></div>`;
    else if (!prof) compEl.innerHTML = `<div class="card"><h3>Satu langkah lagi sebelum menulis</h3><p class="muted small">Lengkapi pendaftaran anggota supaya cerita tampil dengan nama dan kota Ibu.</p><a class="btn sm gold" href="${ROOT}gabung/">Lengkapi pendaftaran</a></div>`;
    else {
      compEl.innerHTML = `<form class="card composer f" style="gap:10px" novalidate>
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
          cf.reset(); cnt.textContent = "0/1000"; compose(false);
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
      /* a shared link (cerita/#slug) opens that story straight away */
      const linked = location.hash && stories.find(x => sid(x) === decodeURIComponent(location.hash.slice(1)));
      if (linked && !dlg.open) openReader(linked);
    }
    const sid = s => s.source === "book" ? s.slug : "c" + s.id;
    const by = s => s.source === "book" ? "Penulis Rumah di Rantau" : esc(s.author_city || "UK") + " · " + ago(s.published_at || s.created_at);
    const counts = s => `<span class="mag-n">${s.hug_count ? `<span>${HEART}${s.hug_count}</span>` : ""}${s.reply_count ? `<span>${BUBBLE}${s.reply_count}</span>` : ""}</span>`;
    const flag = s => s.status !== "published" ? `<span class="chip gold">${s.status === "pending" ? "Menunggu tinjauan" : "Disembunyikan"}</span>` : "";
    /* the cover: the newest published story, large, on IBUK green */
    function cover(s) {
      const book = s.source === "book", [h, x] = parts(s, 110, 300);
      return `<article class="mag-cover" data-id="${s.id}">
        <p class="mag-k"><span class="chip gold">${book ? "Dari buku Rumah di Rantau" : "Cerita terbaru"}</span><span>${esc(s.topic)}</span>${flag(s)}</p>
        <h2><button type="button" class="mag-open">${esc(h)}</button></h2>
        ${x ? `<p class="mag-x">${esc(x)}</p>` : ""}
        <div class="mag-by">${avatar(s.author_name, s.photo)}<div><b>${esc(s.author_name)}</b><small>${by(s)}</small></div>${counts(s)}</div>
        <span class="mag-go" aria-hidden="true">Baca cerita <svg width="14" height="10" viewBox="0 0 14 10"><path d="M1 5h11M8 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </article>`;
    }
    function mini(s) {
      const book = s.source === "book", [h, x] = parts(s, 90, 220);
      return `<article class="mag-card" data-id="${s.id}">
        <p class="mag-k"><span class="chip ${book ? "dark" : "green"}">${esc(s.topic)}</span>${flag(s)}</p>
        <h3><button type="button" class="mag-open">${esc(h)}</button></h3>
        ${x ? `<p class="mag-x">${esc(x)}</p>` : ""}
        <div class="mag-by">${avatar(s.author_name, s.photo)}<div><b>${esc(s.author_name)}</b><small>${by(s)}</small></div>${counts(s)}</div>
      </article>`;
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
    let shown = 5;   /* two cards beside the cover and one row of three; "more" adds two rows at a time */
    function render() {
      if (!stories.length) { feedEl.innerHTML = `<div class="empty"><p>Belum ada cerita di sini.</p>${prof ? "<p>Jadilah yang pertama menulis. 🤍</p>" : ""}</div>`; return; }
      const top = stories.find(s => s.status === "published") || stories[0], rest = stories.filter(s => s !== top), left = rest.length - shown;
      feedEl.innerHTML = `<div class="mag${rest.length ? "" : " solo"}">${cover(top)}${rest.slice(0, shown).map(mini).join("")}</div>
        ${left > 0 ? `<p class="mag-more"><button type="button" class="btn ghost" id="more">Tampilkan ${Math.min(6, left)} cerita lagi</button></p>` : ""}`;
    }
    /* the reader: the full story over the page. Esc, the cross or a click outside closes it. */
    const dlg = document.createElement("dialog"); dlg.className = "reader"; dlg.setAttribute("aria-label", "Cerita"); document.body.append(dlg);
    function openReader(s) {
      dlg.innerHTML = `<button type="button" class="reader-x" aria-label="Tutup cerita">×</button>${card(s)}`;
      if (!dlg.open) dlg.showModal();
      dlg.scrollTop = 0; document.documentElement.style.overflow = "hidden";
      history.replaceState(null, "", location.pathname + location.search + "#" + sid(s));
    }
    dlg.addEventListener("close", () => { document.documentElement.style.overflow = ""; history.replaceState(null, "", location.pathname + location.search); render(); });
    app.querySelector(".tchips").addEventListener("click", e => {
      const b = e.target.closest(".tchip"); if (!b) return;
      filter = b.dataset.k;
      app.querySelectorAll(".tchip").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      history.replaceState(null, "", filter === "semua" ? location.pathname : "?topik=" + enc(filter));
      shown = 5; feedEl.innerHTML = `<div class="skel"></div><div class="skel"></div>`; load();
    });
    feedEl.addEventListener("click", e => {
      if (e.target.closest("#more")) { shown += 6; return render(); }
      const art = e.target.closest("[data-id]"); if (!art) return;
      const s = stories.find(x => x.id == art.dataset.id); if (s) openReader(s);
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
    dlg.addEventListener("click", async e => {
      if (e.target === dlg || e.target.closest(".reader-x")) return dlg.close();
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
          dlg.close(); load();
        }
      } catch (err) { toast(err.message); }
    });
    load();
  }

  cerita().catch(e => { app.innerHTML = `<div class="wrap"><div class="narrow"><p class="note bad">Halaman gagal dimuat: ${esc(e.message)}. <button class="linkbtn" onclick="location.reload()">Coba lagi</button></p></div></div>`; });
})();
