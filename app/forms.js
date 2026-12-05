/* IBUK native forms. Each one replaces a Google Form and keeps every question of the original:
   rsvp    ← bit.ly/YearEndGatheringIBUK-PPIUK     buku   ← bit.ly/PesanRumahdiRantau
   relawan ← bit.ly/DaftarVolunteerIBUK            gabung ← bit.ly/ibuberdaya.uk (join WA komunitas)
   plus masuk (login). */
(() => {
  const { esc, api, rpc, session, profile, toast, val, checked, bad, focusFirstBad, busy, waOk, rupiah, fmtDate, fmtTime, ROOT } = IBUK;
  const page = document.body.dataset.page;
  const app = document.getElementById("app");
  IBUK.shell(page);

  const F = (n, label, inner, o = {}) => `<div class="f-field" data-f="${n}">${o.group ? `<span class="lab" id="l-${n}">` : `<label for="f-${n}">`}${label}${o.req ? '<span class="req" aria-hidden="true">*</span>' : ""}${o.opt ? '<span class="optl">opsional</span>' : ""}${o.group ? "</span>" : "</label>"}${o.hint ? `<span class="hint">${o.hint}</span>` : ""}${inner}<p class="err" role="alert"></p></div>`;
  const inp = (n, type = "text", attrs = "") => `<input id="f-${n}" name="${n}" type="${type}" ${attrs}>`;
  const area = (n, attrs = "") => `<textarea id="f-${n}" name="${n}" ${attrs}></textarea>`;
  const opts = (n, type, list, cls = "") => `<div class="opts ${cls}" role="${type === "radio" ? "radiogroup" : "group"}" aria-labelledby="l-${n}">${list.map(o => { const [v, l, s] = Array.isArray(o) ? o : [o, o]; return `<label class="opt${type === "checkbox" ? " check" : ""}"><input type="${type}" name="${n}" value="${esc(v)}"><span class="box"></span><span><b>${l}</b>${s ? `<small>${s}</small>` : ""}</span></label>`; }).join("")}</div>`;
  const head = (eyebrow, h1, p, cls) => `<div class="page-head">${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}<h1${cls ? ` class="${cls}"` : ""}>${h1}</h1>${p ? `<p>${p}</p>` : ""}</div>`;
  const done = (icon, h, p) => `<div class="done-hero"><div class="tick" aria-hidden="true">${icon}</div><h1 tabindex="-1" id="done-h">${h}</h1><p>${p}</p></div>`;
  const showDone = html => { document.body.classList.remove("ov-on"); app.innerHTML = `<div class="wrap"><div class="narrow">${html}</div></div>`; scrollTo(0, 0); document.getElementById("done-h")?.focus(); };
  const fail = (f, e) => { const n = f.querySelector(".form-err"); n.hidden = false; n.textContent = e.message; n.scrollIntoView({ block: "center", behavior: "smooth" }); };
  const yearOk = v => !v || (/^\d{4}$/.test(v) && +v >= 1950 && +v <= new Date().getFullYear() + 10);
  function stepper(wrap, min, max, onChange) {
    const out = wrap.querySelector("output"), hid = wrap.querySelector("input[type=hidden]");
    wrap.addEventListener("click", e => {
      const b = e.target.closest("button[data-d]"); if (!b) return;
      const v = Math.min(max, Math.max(min, +hid.value + +b.dataset.d));
      hid.value = v; out.textContent = v; onChange && onChange(v);
    });
  }
  const stepperHtml = (n, v, label) => `<div class="stepper" role="group" aria-label="${label}"><button type="button" data-d="-1" aria-label="Kurangi">−</button><output aria-live="polite">${v}</output><button type="button" data-d="1" aria-label="Tambah">+</button><input type="hidden" name="${n}" value="${v}"></div>`;

  /* ---- One view (buku, relawan): the story on the left, a short stepped form on the right. Each step
     fits the screen, so on a laptop the page itself never scrolls. steps = [[key, next-button label]] ---- */
  const ovShell = (a, b, cls = "") => { document.body.classList.add("ov-on"); app.innerHTML = `<div class="ov ${cls}"><aside class="ov-a">${a}</aside><section class="ov-b">${b}</section></div>`; };
  const ovForm = (steps, note, body) => `<div class="ov-prog"><div class="steps-bar" aria-hidden="true">${steps.map(() => "<i></i>").join("")}</div><div class="step-meta"><span id="step-n"></span><span>${note}</span></div></div>
    <form class="ov-form" novalidate>${body}<p class="note bad form-err" role="alert" hidden></p>
      <div class="f-actions"><button type="button" class="btn ghost" id="back">Kembali</button><button class="btn gold" type="submit" id="next">Lanjut</button></div></form>`;
  function wizard(f, steps, onShow) {
    const pane = f.closest(".ov-b"), bars = [...pane.querySelectorAll(".steps-bar i")], meta = pane.querySelector("#step-n");
    const back = f.querySelector("#back"), next = f.querySelector("#next");
    const w = { i: 0, key: () => steps[w.i][0], last: () => w.i === steps.length - 1 };
    w.show = (n, focus) => {
      w.i = n;
      const sec = f.querySelector(`[data-step="${steps[n][0]}"]`);
      f.querySelectorAll("[data-step]").forEach(s => s.hidden = s !== sec);
      bars.forEach((b, k) => b.className = k < n ? "on" : k === n ? "now" : "");
      meta.textContent = `Langkah ${n + 1} dari ${steps.length}`;
      back.hidden = n === 0; next.textContent = steps[n][1];
      f.querySelector(".form-err").hidden = true;
      onShow && onShow(steps[n][0]);
      if (focus) { sec.scrollTop = 0; if (pane.getBoundingClientRect().top < 0) pane.scrollIntoView({ behavior: "smooth" }); sec.querySelector("h2").focus({ preventScroll: true }); }
    };
    back.addEventListener("click", () => w.show(w.i - 1, true));
    w.show(0);
    return w;
  }

  /* ============================ RSVP ============================ */
  async function rsvp() {
    app.innerHTML = `<div class="wrap"><div class="narrow"><div class="skel"></div><div class="skel"></div></div></div>`;
    const slug = new URLSearchParams(location.search).get("e");
    const [ev] = await api(`/events?select=*&${slug ? "slug=eq." + encodeURIComponent(slug) : "rsvp_open=is.true&order=starts_at.asc"}&limit=1`);
    if (!ev) { app.innerHTML = `<div class="wrap"><div class="narrow">${head("Acara", "Belum ada acara yang dibuka", "Pantau Instagram @ibuberdaya.uk untuk kabar acara berikutnya.")}</div></div>`; return; }
    const [hc, prof, user] = await Promise.all([api("/rpc/event_headcount", { method: "POST", body: { slug: ev.slug } }).catch(() => null), profile().catch(() => null), session()]);
    const people = hc ? hc.in_person_people + hc.online : 0;
    const when = `${fmtDate(ev.starts_at)} · ${fmtTime(ev.starts_at)}${ev.ends_at ? "–" + fmtTime(ev.ends_at) : ""} GMT`;
    app.innerHTML = `<div class="wrap"><div class="narrow">
      ${head("RSVP", esc(ev.title), esc(ev.description || ""))}
      <div class="hero-card">
        <span class="chip">${ev.partner ? "IBUK × " + esc(ev.partner) : "IBUK"}</span>
        <ul style="margin-top:14px">
          <li><span>📅</span><span>${when}</span></li>
          <li><span>📍</span><span>Langsung: ${esc(ev.venue)}, ${esc(ev.address)} · <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.venue + ", " + ev.address)}" target="_blank" rel="noopener">peta</a></span></li>
          ${ev.zoom_url ? `<li><span>💻</span><span>Online: <a href="${esc(ev.zoom_url)}" target="_blank" rel="noopener">Zoom</a> · Meeting ID ${esc(ev.zoom_meeting_id || "")}</span></li>` : ""}
          ${people ? `<li><span>🤍</span><span>${people} orang sudah RSVP</span></li>` : ""}
        </ul>
      </div>
      ${ev.rsvp_open ? `<form class="card f" novalidate>
        ${F("full_name", "Nama lengkap", inp("full_name", "text", `autocomplete="name" maxlength="120" value="${esc(prof?.name || user?.name || "")}"`), { req: 1 })}
        ${F("attendance", "Apakah akan hadir?", opts("attendance", "radio", [["in_person", "Iya, hadir langsung"], ["online", "Iya, hadir online"], ["not_attending", "Belum bisa hadir"]]), { req: 1, group: 1 })}
        <div id="inperson" hidden class="f">
          ${F("party_size", "Hadir berapa orang totalnya?", stepperHtml("party_size", 1, "Jumlah orang"), { req: 1, group: 1, hint: "Ibu + pasangan + anak" })}
          ${ev.potluck ? F("potluck", "Kita rencana potluck nih, mau bawa makanan/minuman apa?", inp("potluck", "text", `maxlength="200" placeholder="mis. risoles, es buah"`), { opt: 1, hint: "Kalau masih bingung, tulis saja “belum tahu”. Bebas, boleh bawa apa pun!" }) : ""}
        </div>
        <p class="note bad form-err" role="alert" hidden></p>
        <div class="f-actions"><span class="muted small">Tidak perlu akun untuk RSVP.</span><button class="btn gold" type="submit">Kirim RSVP</button></div>
      </form>` : `<p class="note warn">RSVP untuk acara ini sudah ditutup.</p>`}
    </div></div>`;
    const f = app.querySelector("form"); if (!f) return;
    stepper(f.querySelector(".stepper"), 1, 20);
    f.addEventListener("change", e => { if (e.target.name === "attendance") { f.querySelector("#inperson").hidden = e.target.value !== "in_person"; bad(f, "attendance"); } });
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const att = checked(f, "attendance")[0];
      bad(f, "full_name", val(f, "full_name") ? "" : "Mohon isi nama lengkap.");
      bad(f, "attendance", att ? "" : "Pilih salah satu.");
      if (f.querySelector(".f-field.bad")) return focusFirstBad(f);
      try {
        const r = await busy(e.submitter, () => rpc("submit_rsvp", { event: ev.slug, full_name: val(f, "full_name"), attendance: att, party_size: att === "in_person" ? val(f, "party_size") : "0", potluck: att === "in_person" ? val(f, "potluck") : "" }));
        rsvpDone(ev, r, val(f, "full_name"));
      } catch (err) { fail(f, err); }
    });
  }
  function ics(ev) {
    const z = d => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, "");
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IBUK//RSVP//ID", "BEGIN:VEVENT", "UID:" + ev.slug + "@ibuk", "DTSTAMP:" + z(Date.now()), "DTSTART:" + z(ev.starts_at), "DTEND:" + z(ev.ends_at || new Date(new Date(ev.starts_at).getTime() + 3 * 36e5)), "SUMMARY:" + ev.title, "LOCATION:" + (ev.venue + ", " + ev.address).replace(/,/g, "\\,"), ev.zoom_url ? "DESCRIPTION:Zoom: " + ev.zoom_url : "", "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
    return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
  }
  function rsvpDone(ev, r, name) {
    const no = r.attendance === "not_attending";
    showDone(`${done(no ? "🤍" : "✓", no ? "Terima kasih sudah mengabari" : "RSVP diterima", no ? "Semoga bisa bertemu di acara berikutnya. Kalau rencana berubah, isi RSVP lagi saja." : `Sampai jumpa, ${esc(name.split(" ")[0])}! Simpan detailnya di bawah ini.`)}
      ${no ? "" : `<div class="card"><h2>${esc(ev.title)}</h2>
        <dl class="kv" style="margin-top:12px">
          <dt>Hadir</dt><dd>${r.attendance === "in_person" ? `Langsung · ${r.party_size} orang` : "Online lewat Zoom"}</dd>
          <dt>Waktu</dt><dd>${fmtDate(ev.starts_at, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · ${fmtTime(ev.starts_at)} GMT</dd>
          ${r.attendance === "in_person" ? `<dt>Tempat</dt><dd>${esc(ev.venue)}<br><span class="muted" style="font-weight:400">${esc(ev.address)}</span></dd>` : `<dt>Zoom</dt><dd><a href="${esc(ev.zoom_url)}" target="_blank" rel="noopener">Buka tautan Zoom</a><br><span class="muted" style="font-weight:400">ID ${esc(ev.zoom_meeting_id || "")}</span></dd>`}
        </dl>
        <div class="f-actions" style="margin-top:18px"><a class="btn" href="${ics(ev)}" download="${esc(ev.slug)}.ics">＋ Tambah ke kalender</a><a class="btn ghost" href="${ROOT}cerita/">Baca Cerita IBUK</a></div>
      </div>`}`);
  }

  /* ============================ BUKU ============================ */
  async function buku() {
    app.innerHTML = `<div class="wrap"><div class="narrow"><div class="skel"></div><div class="skel"></div></div></div>`;
    const [[bk], prof, user] = await Promise.all([api("/books?select=*&slug=eq.rumah-di-rantau"), profile().catch(() => null), session()]);
    const steps = [["pesan", "Lanjut ke pengiriman"], ["kirim", "Periksa pesanan"], ["cek", "Kirim pesanan"]];
    /* the cover and the four notes on it come from IBUK's own cover-reveal post */
    ovShell(`<div class="bk-top">
        <div class="bk-art"><img src="${ROOT}assets/buku/sampul.jpg" width="324" height="506" alt="Sampul buku Rumah di Rantau: sebuah keluarga duduk bersama di sofa, memandang jendela yang memperlihatkan Indonesia dan Inggris"></div>
        <div class="bk-copy">
          <span class="chip">Pre-order · IBUK × SAGA</span>
          <h1 id="bk-h" class="ph"><span class="ph-s">Rumah di</span> <span class="ph-b">Rantau</span></h1>
          <p class="bk-sub">${esc(bk.subtitle)}</p>
          <p class="price">${rupiah(bk.price_idr)} <small>per eksemplar, belum termasuk ongkos kirim</small></p>
        </div>
      </div>
      <div class="bk-more"><details class="bk-info" open><summary>Info kirim dan bayar</summary><ul class="bk-facts" aria-label="Sebelum memesan"><li><span>🚚</span><span>Dikirim dari ${esc(bk.ships_from)}</span></li><li><span>🇮🇩</span><span>Saat ini hanya ke alamat di Indonesia. Untuk ke UK, silakan diatur secara pribadi.</span></li><li><span>🖨️</span><span>Dicetak sesuai jumlah pesanan selama masa pre-order</span></li><li><span>💬</span><span>Ongkos kirim dan cara bayar dikirim tim lewat WhatsApp atau email</span></li></ul></details>
      <ul class="bk-means" aria-label="Makna sampul"><li>Rumah yang melampaui tempat</li><li>Dua negeri, satu perjalanan</li><li>Bertumbuh sebagai IBUK</li><li>Keluarga sebagai tempat pulang</li></ul>
      <a class="bk-link" href="${ROOT}cerita/?topik=buku">Baca cuplikan cerita</a></div>`,
      bk.preorder_open ? ovForm(steps, "Belum ada pembayaran di langkah ini", `
        <section data-step="pesan" class="f">
          <h2 tabindex="-1">Data pemesan</h2>
          ${F("qty", "Jumlah buku", `<div class="qty-row">${stepperHtml("qty", 1, "Jumlah buku")}<span id="subtotal" class="muted"></span></div>`, { req: 1, group: 1 })}
          ${F("buyer_name", "Nama lengkap pemesan", inp("buyer_name", "text", `autocomplete="name" maxlength="120" value="${esc(prof?.name || user?.name || "")}"`), { req: 1 })}
          <div class="grid2">
            ${F("buyer_whatsapp", "Nomor WhatsApp", inp("buyer_whatsapp", "tel", `autocomplete="tel" inputmode="tel" placeholder="+62 / +44 …" value="${esc(prof?.whatsapp || "")}"`), { req: 1 })}
            ${F("buyer_email", "Alamat email", inp("buyer_email", "email", `autocomplete="email" value="${esc(user?.email || "")}"`), { req: 1 })}
          </div>
          <p class="small muted" style="margin:0">Sertakan kode negara pada nomor WhatsApp. Rincian pembayaran dikirim ke email ini.</p>
        </section>
        <section data-step="kirim" class="f" hidden>
          <h2 tabindex="-1">Pengiriman</h2>
          <label class="opt check"><input type="checkbox" name="same" checked><span class="box"></span><span><b>Penerima sama dengan pemesan</b></span></label>
          <div id="recv" class="grid2" hidden>
            ${F("recipient_name", "Nama penerima paket", inp("recipient_name", "text", `maxlength="120"`), { req: 1 })}
            ${F("recipient_whatsapp", "Nomor WhatsApp penerima", inp("recipient_whatsapp", "tel", `inputmode="tel" placeholder="+62 …"`), { req: 1 })}
          </div>
          ${F("address", "Alamat lengkap di Indonesia", area("address", `maxlength="600" autocomplete="street-address" placeholder="Jalan, nomor, RT/RW, kelurahan, kecamatan, kota, provinsi, kode pos"`), { req: 1, hint: "Mohon tuliskan juga kode posnya ya!" })}
          ${F("via_author", "Pesan melalui penulis? Tuliskan nama penulisnya", inp("via_author", "text", `maxlength="120" placeholder="Kalau pesan langsung, lewati saja"`), { opt: 1 })}
        </section>
        <section data-step="cek" class="f" hidden>
          <h2 tabindex="-1">Periksa pesanan</h2>
          <dl class="kv ov-sum" id="sum"></dl>
          <div class="f-field" data-f="confirmed"><label class="opt check"><input type="checkbox" name="confirmed" value="1"><span class="box"></span><span>Saya memastikan seluruh data pemesanan dan alamat pengiriman sudah benar. Saya memahami harga buku belum termasuk ongkos kirim, dan rincian total pembayaran akan disampaikan kemudian lewat WhatsApp atau email oleh tim Rumah di Rantau.</span></label><p class="err" role="alert"></p></div>
        </section>`)
      : `<div class="ov-closed"><h2>Pre-order sedang ditutup</h2><p class="note warn">Pantau Instagram @ibuberdaya.uk untuk periode berikutnya.</p><a class="btn ghost" href="${ROOT}cerita/?topik=buku">Baca cuplikan cerita</a></div>`, "ov-bk");
    if (matchMedia("(max-width: 900px)").matches) app.querySelector(".bk-info").open = false;   /* phones: one tap away, so the form starts on the first screen */
    const f = app.querySelector("form"); if (!f) return;
    const sub = f.querySelector("#subtotal"); const upd = q => sub.textContent = `Subtotal ${rupiah(q * bk.price_idr)} + ongkir`;
    stepper(f.querySelector(".stepper"), 1, 100, upd); upd(1);
    f.elements.same.addEventListener("change", e => f.querySelector("#recv").hidden = e.target.checked);
    const data = () => {
      const same = f.elements.same.checked;
      const d = { book: bk.slug, buyer_name: val(f, "buyer_name"), buyer_whatsapp: val(f, "buyer_whatsapp"), buyer_email: val(f, "buyer_email"), qty: val(f, "qty"), address: val(f, "address"), via_author: val(f, "via_author"), confirmed: f.elements.confirmed.checked };
      d.recipient_name = same ? d.buyer_name : val(f, "recipient_name");
      d.recipient_whatsapp = same ? d.buyer_whatsapp : val(f, "recipient_whatsapp");
      return d;
    };
    const w = wizard(f, steps, k => {
      if (k !== "cek") return;
      const d = data();
      f.querySelector("#sum").innerHTML = `<dt>Pemesan</dt><dd>${esc(d.buyer_name)}<small>${esc(d.buyer_whatsapp)} · ${esc(d.buyer_email)}</small></dd>
        <dt>Jumlah</dt><dd>${esc(d.qty)} eksemplar</dd><dt>Subtotal buku</dt><dd>${rupiah(d.qty * bk.price_idr)}</dd><dt>Ongkos kirim</dt><dd class="muted" style="font-weight:400">dihitung tim</dd>
        <dt>Dikirim ke</dt><dd>${esc(d.recipient_name)}<small>${esc(d.address)}</small></dd>${d.via_author ? `<dt>Melalui penulis</dt><dd>${esc(d.via_author)}</dd>` : ""}`;
    });
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const d = data(), same = f.elements.same.checked, step = w.key();
      if (step === "pesan") {
        bad(f, "buyer_name", d.buyer_name ? "" : "Mohon isi nama pemesan.");
        bad(f, "buyer_whatsapp", waOk(d.buyer_whatsapp) ? "" : "Isi nomor beserta kode negara, mis. +62 812 3456 7890.");
        bad(f, "buyer_email", /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.buyer_email) ? "" : "Format email belum benar.");
      } else if (step === "kirim") {
        bad(f, "recipient_name", same || d.recipient_name ? "" : "Mohon isi nama penerima.");
        bad(f, "recipient_whatsapp", same || waOk(d.recipient_whatsapp) ? "" : "Isi nomor WhatsApp penerima.");
        bad(f, "address", d.address.length >= 10 ? "" : "Mohon isi alamat lengkap beserta kode pos.");
      } else bad(f, "confirmed", d.confirmed ? "" : "Mohon centang persetujuan ini.");
      const sec = f.querySelector(`[data-step="${step}"]`);
      if (sec.querySelector(".f-field.bad")) return focusFirstBad(sec);
      if (!w.last()) return w.show(w.i + 1, true);
      try {
        const r = await busy(f.querySelector("#next"), () => rpc("place_book_order", d));
        showDone(`${done("✓", "Pesanan diterima", "Terima kasih telah menjadi bagian dari perjalanan Rumah di Rantau. 🌷")}
          <div class="card"><dl class="kv"><dt>Nomor pesanan</dt><dd>${esc(r.ref)}</dd><dt>Jumlah</dt><dd>${r.qty} eksemplar</dd><dt>Subtotal buku</dt><dd>${rupiah(r.subtotal_idr)}</dd><dt>Ongkos kirim</dt><dd class="muted" style="font-weight:400">dihitung tim</dd></dl>
          <ol class="tl"><li class="on"><b>Pesanan masuk</b><small>${esc(r.ref)}</small></li><li><b>Rincian total & cara bayar</b><small>dikirim ke WhatsApp / email Anda</small></li><li><b>Dikonfirmasi setelah pembayaran</b></li></ol>
          <a class="btn ghost" href="${ROOT}cerita/?topik=buku">Baca cuplikan cerita penulis</a></div>`);
      } catch (err) { fail(f, err); }
    });
  }

  /* ============================ RELAWAN ============================ */
  /* value, label, what the team does, and the same in a few words for the small tiles on phones */
  const DIV = [
    ["MomCast", "MomCast", "Mengoordinasikan dan memproduksi podcast IBUK, dari perencanaan topik sampai publikasi.", "Podcast IBUK"],
    ["MomTalk", "MomTalk", "Merancang dan memfasilitasi sesi diskusi dan berbagi antaranggota di grup WhatsApp IBUK.", "Diskusi di grup WhatsApp"],
    ["MomMeetUp", "MomMeetup", "Merencanakan dan mengoordinasikan kumpul komunitas, tatap muka maupun daring.", "Kumpul komunitas"],
    ["MomGuides", "MomGuides", "Menyusun panduan praktis dan informatif untuk kebutuhan para ibu di UK.", "Panduan untuk ibu di UK"],
    ["Membership", "Membership", "Mendata anggota, menyambut anggota baru, dan menjaga komunikasi dengan anggota.", "Menyambut anggota baru"],
    ["Creative Team", "Creative Team", "Membuat desain dan materi publikasi, serta membantu mengelola media sosial IBUK.", "Desain dan media sosial"],
  ].map(([v, l, d, short]) => [v, l, `<span class="d-l">${d}</span><span class="d-s">${short}</span>`]);
  async function relawan() {
    const [prof, user] = await Promise.all([profile().catch(() => null), session()]);
    const steps = [["divisi", "Lanjut"], ["ibu", "Lanjut"], ["uk", "Daftar jadi relawan"]];
    ovShell(`<span class="chip">Relawan 2026/2027</span>
      <h1 class="ph ph-e"><span class="ph-s">Halo,</span> <span class="ph-b">Ibuk!</span> <span class="ph-em">👋</span></h1>
      <p class="ov-lead">Sebagai relawan, Ibu ikut menjalankan kegiatan dan mengembangkan komunitas IBUK. <span class="ov-more">Peran dan tingkat keterlibatan bisa disesuaikan dengan waktu, minat, dan kenyamanan Ibu.</span></p>
      <ol class="ov-tl" aria-label="Setelah mendaftar"><li><b>Isi formulir</b><small>Tiga langkah singkat, sekitar dua menit</small></li><li><b>Tim IBUK menghubungi</b><small>lewat WhatsApp</small></li><li><b>Sesi perkenalan</b><small>dan pembahasan tiap divisi</small></li></ol>`,
      ovForm(steps, "Tim IBUK menghubungi lewat WhatsApp", `
        <section data-step="divisi" class="f">
          <div class="f-field" data-f="divisions">
            <h2 tabindex="-1" id="l-divisions">Tertarik di divisi mana?</h2>
            <span class="hint">Boleh pilih lebih dari satu. Masih ragu? Tidak apa-apa, nanti ada sesi perkenalan tiap divisi.</span>
            ${opts("divisions", "checkbox", DIV, "two")}<p class="err" role="alert"></p>
          </div>
        </section>
        <section data-step="ibu" class="f" hidden>
          <h2 tabindex="-1">Tentang Ibu</h2>
          <div class="grid2">
            ${F("full_name", "Nama lengkap", inp("full_name", "text", `autocomplete="name" maxlength="120" value="${esc(prof?.name || user?.name || "")}"`), { req: 1 })}
            ${F("nickname", "Nama panggilan", inp("nickname", "text", `maxlength="60"`), { opt: 1 })}
          </div>
          ${F("whatsapp", "Nomor WhatsApp", inp("whatsapp", "tel", `autocomplete="tel" inputmode="tel" placeholder="+44 …" value="${esc(prof?.whatsapp || "")}"`), { req: 1, hint: "Sertakan kode negara (mis. +62, +44)" })}
        </section>
        <section data-step="uk" class="f" hidden>
          <h2 tabindex="-1">Ibu di UK</h2>
          <div class="grid2">
            ${F("uk_city", "Kota tinggal di UK", inp("uk_city", "text", `maxlength="80" value="${esc(prof?.uk_city || "")}"`), { req: 1 })}
            ${F("arrival_year", "Tahun kedatangan di UK", inp("arrival_year", "text", `inputmode="numeric" maxlength="4" placeholder="mis. 2024" value="${esc(prof?.arrival_year || "")}"`), { opt: 1 })}
          </div>
          ${F("activities", "Kegiatan di UK", opts("activities", "checkbox", [["Dependant mums", "Dependant mum"], ["Student mums", "Student mum"], ["Working mums", "Working mum"]], "row") + `<input name="activity_other" type="text" maxlength="80" placeholder="Lainnya (tulis di sini)" style="margin-top:8px" aria-label="Kegiatan lainnya">`, { req: 1, group: 1 })}
        </section>`), "ov-rl");
    const f = app.querySelector("form"), w = wizard(f, steps);
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const acts = checked(f, "activities"); if (val(f, "activity_other")) acts.push(val(f, "activity_other"));
      const d = { full_name: val(f, "full_name"), nickname: val(f, "nickname"), whatsapp: val(f, "whatsapp"), arrival_year: val(f, "arrival_year"), uk_city: val(f, "uk_city"), activities: acts, divisions: checked(f, "divisions") };
      const step = w.key();
      if (step === "divisi") bad(f, "divisions", d.divisions.length ? "" : "Pilih minimal satu divisi.");
      else if (step === "ibu") {
        bad(f, "full_name", d.full_name ? "" : "Mohon isi nama lengkap.");
        bad(f, "whatsapp", waOk(d.whatsapp) ? "" : "Isi nomor WhatsApp beserta kode negara, mis. +44 7700 900123.");
      } else {
        bad(f, "uk_city", d.uk_city ? "" : "Mohon isi kota tinggal di UK.");
        bad(f, "arrival_year", yearOk(d.arrival_year) ? "" : "Tulis tahun dengan 4 angka, mis. 2024.");
        bad(f, "activities", acts.length ? "" : "Pilih minimal satu.");
      }
      const sec = f.querySelector(`[data-step="${step}"]`);
      if (sec.querySelector(".f-field.bad")) return focusFirstBad(sec);
      if (!w.last()) return w.show(w.i + 1, true);
      try {
        const r = await busy(f.querySelector("#next"), () => rpc("submit_volunteer", d));
        showDone(`${done("🤍", "Pendaftaran diterima", "Terima kasih sudah mau ikut menggerakkan IBUK. Sampai bertemu! ✨")}
          <div class="card"><h3>Divisi pilihan</h3><p>${r.divisions.map(x => `<span class="chip green">${esc(x)}</span>`).join(" ")}</p>
          <ol class="tl"><li class="on"><b>Formulir terkirim</b></li><li><b>Tim IBUK menghubungi lewat WhatsApp</b></li><li><b>Sesi perkenalan dan pembahasan tiap divisi</b></li></ol>
          ${user ? `<a class="btn ghost" href="${ROOT}anggota/">Lihat status di halaman anggota</a>` : `<p class="small muted" style="margin:0">Belum gabung komunitas? <a href="${ROOT}gabung/">Daftar anggota</a> untuk masuk grup WhatsApp IBUK.</p>`}</div>`);
      } catch (err) { fail(f, err); }
    });
  }

  /* ============================ MASUK ============================ */
  const NEXT = { cerita: 1, anggota: 1, gabung: 1, admin: 1, rsvp: 1, buku: 1, relawan: 1, aplikasi: 1 };
  async function masuk() {
    const q = new URLSearchParams(location.search);
    const next = NEXT[q.get("next")] ? q.get("next") : "anggota";
    const go = () => location.href = ROOT + next + "/";
    if (await session()) return go();
    app.innerHTML = `<div class="wrap"><div class="narrow" style="max-width:440px">
      ${head("Akun IBUK", "Selamat datang, Ibu", "Masuk untuk menulis cerita, melihat status pendaftaran, dan membuka grup WhatsApp IBUK.")}
      <form class="card f" novalidate>
        <button type="button" class="btn ghost block" id="g"><b style="color:#4285f4">G</b> Lanjut dengan Google</button>
        <div class="or">atau dengan email</div>
        ${F("email", "Email", inp("email", "email", `autocomplete="email"`), { req: 1 })}
        ${F("password", "Kata sandi", inp("password", "password", `autocomplete="current-password"`), { req: 1 })}
        <p class="note bad form-err" role="alert" hidden></p>
        <button class="btn block" type="submit">Masuk</button>
        <p class="small muted" style="margin:0;text-align:center">Belum punya akun? <a href="${ROOT}gabung/">Gabung IBUK</a></p>
      </form></div></div>`;
    const f = app.querySelector("form");
    f.querySelector("#g").addEventListener("click", e => IBUK.google(ROOT + next + "/").catch(err => fail(f, err)));
    f.addEventListener("submit", async e => {
      e.preventDefault();
      bad(f, "email", val(f, "email") ? "" : "Mohon isi email.");
      bad(f, "password", f.elements.password.value ? "" : "Mohon isi kata sandi.");
      if (f.querySelector(".f-field.bad")) return focusFirstBad(f);
      try { await busy(e.submitter, () => IBUK.signIn(val(f, "email"), f.elements.password.value)); go(); } catch (err) { fail(f, err); }
    });
  }

  /* ============================ GABUNG (join WA komunitas) ============================ */
  const LONDON = ["West Inner Areas: Postcodes W, W10, W11, W12, W14, parts of SW, W1", "West Outer (Ealing–Hounslow): UB, TW, W5, W7, W13, parts of W", "North West (Harrow / Wembley / Brent): HA, NW2, NW9, NW10, NW4 (some areas)", "North / North East: N, EN, parts of NW (NW4, NW7, NW11)", "Central / Inner London: WC, EC, W1, SW1, NW1, parts of W", "East/Inner East: E, E14, IG, RM, parts of SE16, E6", "South West: SW, KT, TW", "South / South East: SE, CR, BR, parts of DA"];
  const DRAFT = "ibuk-join-draft";
  async function gabung() {
    app.innerHTML = `<div class="wrap"><div class="narrow"><div class="skel"></div></div></div>`;
    let user = await session();
    const prof = user ? await profile().catch(() => null) : null;
    if (prof) return joinStatus(prof);
    const steps = [
      ...(user ? [] : [["akun", "Buat akun"]]),
      ["a", "Identitas & domisili"], ["b", "Keluarga"], ["c", "Pendidikan, aktivitas & minat"], ["e", "Peran dalam komunitas"], ["f", "Persetujuan"],
    ];
    app.innerHTML = `<div class="wrap"><div class="narrow">
      ${head("", `<span class="ph-s">Selamat datang di</span> <span class="ph-b">IBUK</span> <span class="ph-em">✨</span>`, "Ruang aman dan suportif bagi ibu-ibu Indonesia di Inggris. Sebagai langkah awal untuk saling mengenal, isi formulir ini sesuai kenyamanan Ibu. Hanya perlu sekitar 5 menit.", "ph ph-d")}
      <div class="steps-bar" aria-hidden="true">${steps.map(() => "<i></i>").join("")}</div>
      <div class="step-meta"><span id="step-n"></span><span>Tersimpan otomatis di perangkat ini</span></div>
      <form class="card f" novalidate>
        <section data-step="akun" class="f" hidden>
          <h2 tabindex="-1">Buat akun</h2>
          <p class="muted small" style="margin:-10px 0 0">Akun ini dipakai untuk melihat status pendaftaran, membuka grup WhatsApp, dan menulis cerita.</p>
          <button type="button" class="btn ghost block" id="g"><b style="color:#4285f4">G</b> Lanjut dengan Google</button>
          <div class="or">atau dengan email</div>
          ${F("email", "Email", inp("email", "email", `autocomplete="email"`), { req: 1 })}
          ${F("password", "Buat kata sandi", inp("password", "password", `autocomplete="new-password" minlength="8"`), { req: 1, hint: "Minimal 8 karakter" })}
          <p class="small muted" style="margin:0">Sudah punya akun? <a href="${ROOT}masuk/?next=gabung">Masuk</a></p>
        </section>
        <section data-step="a" class="f" hidden>
          <h2 tabindex="-1">🧩 Identitas & domisili</h2>
          ${F("name", "Nama", inp("name", "text", `autocomplete="name" maxlength="120"`), { req: 1 })}
          ${F("whatsapp", "Nomor WhatsApp", inp("whatsapp", "tel", `autocomplete="tel" inputmode="tel" placeholder="+44 …"`), { req: 1, hint: "Nomor ini yang akan dimasukkan ke grup WhatsApp IBUK." })}
          ${F("instagram", "Akun Instagram", inp("instagram", "text", `maxlength="60" placeholder="@…"`), { opt: 1 })}
          <div class="grid2">
            ${F("home_city_id", "Kota domisili di Indonesia", inp("home_city_id", "text", `maxlength="80"`), { opt: 1 })}
            ${F("uk_city", "Kota tinggal di UK", inp("uk_city", "text", `maxlength="80"`), { opt: 1, hint: "Memudahkan kami mengatur kegiatan offline" })}
          </div>
          <div id="london" hidden>${F("london_area", "Wilayah London yang paling dekat dengan tempat tinggal Ibu", `<select id="f-london_area" name="london_area"><option value="">Pilih wilayah</option>${LONDON.map(x => `<option>${esc(x)}</option>`).join("")}</select>`, { opt: 1 })}</div>
          ${F("arrival_year", "Tahun kedatangan di UK", inp("arrival_year", "text", `inputmode="numeric" maxlength="4" placeholder="mis. 2024"`), { opt: 1 })}
        </section>
        <section data-step="b" class="f" hidden>
          <h2 tabindex="-1">👶 Keluarga</h2>
          <p class="muted small" style="margin:-10px 0 0">Membantu kami menyesuaikan kegiatan dan program dengan usia anak. Semua opsional.</p>
          ${F("children_count", "Jumlah anak", inp("children_count", "text", `inputmode="numeric" maxlength="2"`), { opt: 1 })}
          <div class="grid2">
            ${F("eldest_birth_year", "Tahun lahir anak tertua", inp("eldest_birth_year", "text", `inputmode="numeric" maxlength="4"`), { opt: 1 })}
            <div id="youngest">${F("youngest_birth_year", "Tahun lahir anak termuda", inp("youngest_birth_year", "text", `inputmode="numeric" maxlength="4"`), { opt: 1, hint: "Kosongkan jika memiliki 1 anak" })}</div>
          </div>
        </section>
        <section data-step="c" class="f" hidden>
          <h2 tabindex="-1">🎓 Pendidikan, aktivitas & minat</h2>
          <p class="muted small" style="margin:-10px 0 0">Setiap anggota IBUK punya potensi dan cerita yang berharga. Info ini membantu kami mengenalinya.</p>
          ${F("education", "Riwayat pendidikan", inp("education", "text", `maxlength="500"`), { opt: 1 })}
          ${F("work_background", "Latar belakang pekerjaan (sebelum / saat ini)", inp("work_background", "text", `maxlength="500"`), { opt: 1 })}
          ${F("hobbies", "Hobi / aktivitas yang Ibu nikmati", area("hobbies", `maxlength="1000" placeholder="mis. memasak nasi padang, pilates, maraton"`), { opt: 1 })}
          ${F("study_status", "Apakah Ibu sedang menjalani studi di UK?", opts("study_status", "radio", ["Ya, Master's degree", "Ya, PhD", "Tidak (dependent)", "Tidak (bekerja)", ["__other", "Lainnya"]]) + `<input name="study_other" type="text" maxlength="100" placeholder="Tuliskan" style="margin-top:8px" aria-label="Status lainnya" hidden>`, { req: 1, group: 1 })}
          <div id="student" class="f" hidden>
            <h3 style="margin:4px 0 -6px">Untuk student mums</h3>
            <div class="grid2">${F("university", "Nama universitas", inp("university", "text", `maxlength="160"`), { opt: 1 })}${F("course", "Nama jurusan", inp("course", "text", `maxlength="160"`), { opt: 1 })}</div>
            ${F("research_topic", "Topik riset / project", inp("research_topic", "text", `maxlength="300"`), { opt: 1 })}
            <div class="grid2">${F("study_start", "Tahun mulai studi", inp("study_start", "text", `inputmode="numeric" maxlength="4"`), { opt: 1 })}${F("study_end", "Tahun akhir studi (perkiraan)", inp("study_end", "text", `inputmode="numeric" maxlength="4"`), { opt: 1 })}</div>
            ${F("funding", "Pendanaan / beasiswa studi", inp("funding", "text", `maxlength="160"`), { opt: 1, hint: "Untuk berbagi pengalaman soal sumber pendanaan. Silakan dijawab sesuai kenyamanan." })}
          </div>
        </section>
        <section data-step="e" class="f" hidden>
          <h2 tabindex="-1">🤍 Peran dalam komunitas</h2>
          ${F("community_roles", "Bersedia terlibat sebagai", opts("community_roles", "checkbox", ["Peserta", "Moderator / host", "Narasumber / sharer"]), { req: 1, group: 1, hint: "Boleh pilih lebih dari satu" })}
          <div id="sharer" class="f" hidden>
            ${F("sharer_topics", "Topik yang berkenan Ibu bagikan", area("sharer_topics", `maxlength="1000"`), { opt: 1, hint: "Keahlian profesional atau pengalaman hidup di UK, mis. sekolah anak, adaptasi, kerja/studi" })}
            ${F("sharer_skills", "Keterampilan yang berkenan Ibu bagikan", area("sharer_skills", `maxlength="1000"`), { opt: 1, hint: "mis. mengedit video/foto, memimpin sesi yoga, kerajinan tangan, peluang bisnis" })}
          </div>
          ${F("topic_ideas", "Usulan topik yang ingin dibahas", area("topic_ideas", `maxlength="1000"`), { opt: 1, hint: "Khususnya untuk MomCast dan Weekend Mom Talks" })}
          ${F("core_team_interest", "Apakah Ibu tertarik masuk core team?", opts("core_team_interest", "radio", [["true", "Ya, tertarik"], ["false", "Tidak, mungkin lain waktu"]], "row"), { req: 1, group: 1, hint: "Tim inti yang mengoordinasikan kegiatan dan mengembangkan IBUK. Peran bisa disesuaikan dengan waktu dan kenyamanan." })}
          ${F("book_writing_interest", "Apakah Ibu tertarik menulis buku untuk komunitas?", opts("book_writing_interest", "radio", [["true", "Ya, tertarik"], ["false", "Tidak, terima kasih"]], "row"), { req: 1, group: 1 })}
        </section>
        <section data-step="f" class="f" hidden>
          <h2 tabindex="-1">🔒 Persetujuan</h2>
          <details class="priv"><summary>Ringkasan Pemberitahuan Privasi</summary><ul><li>Data dipakai hanya untuk keperluan internal komunitas IBUK: verifikasi anggota, grup WhatsApp, undangan acara dan sharing.</li><li>Hanya tim Membership dan Core IBUK yang dapat melihat data ini.</li><li>Data tidak dijual atau dibagikan ke pihak lain.</li><li>Ibu dapat meminta data diubah atau dihapus kapan saja.</li></ul><p style="margin:10px 0 0"><a href="${ROOT}privasi/" target="_blank">Baca selengkapnya</a></p></details>
          <div class="f-field" data-f="privacy_consent"><label class="opt check"><input type="checkbox" name="privacy_consent"><span class="box"></span><span>Saya telah membaca dan menyetujui Pemberitahuan Privasi komunitas IBUK.<span class="req">*</span></span></label><p class="err" role="alert"></p></div>
          <div class="f-field" data-f="data_consent"><label class="opt check"><input type="checkbox" name="data_consent"><span class="box"></span><span>Saya bersedia data ini disimpan oleh IBUK untuk keperluan internal komunitas & undangan sharing.<span class="req">*</span></span></label><p class="err" role="alert"></p></div>
        </section>
        <p class="note bad form-err" role="alert" hidden></p>
        <div class="f-actions"><button type="button" class="btn ghost" id="back">Kembali</button><button class="btn gold" type="submit" id="next">Lanjut</button></div>
      </form></div></div>`;
    const f = app.querySelector("form"), bars = [...app.querySelectorAll(".steps-bar i")];
    let i = 0;
    /* restore draft (never stores email or password) */
    try { const d = JSON.parse(localStorage.getItem(DRAFT) || "{}"); for (const [k, v] of Object.entries(d)) { const els = f.querySelectorAll(`[name="${k}"]`); if (!els.length) continue; if (els[0].type === "radio" || els[0].type === "checkbox") els.forEach(el => el.checked = [].concat(v).includes(el.value) || v === true); else els[0].value = v; } } catch (e) {}
    if (user && !f.elements.name.value) f.elements.name.value = user.name || "";
    const save = () => { const d = {}; new FormData(f).forEach((v, k) => { if (k === "email" || k === "password") return; d[k] = k in d ? [].concat(d[k], v) : v; }); try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch (e) {} };
    function cond() {
      f.querySelector("#london").hidden = !/london/i.test(val(f, "uk_city"));
      f.querySelector("#youngest").hidden = val(f, "children_count") === "1";
      const st = checked(f, "study_status")[0] || "";
      f.querySelector("#student").hidden = !st.startsWith("Ya");
      f.elements.study_other.hidden = st !== "__other";
      f.querySelector("#sharer").hidden = !checked(f, "community_roles").includes("Narasumber / sharer");
    }
    function show(n, focus) {
      i = n;
      f.querySelectorAll("[data-step]").forEach(s => s.hidden = s.dataset.step !== steps[i][0]);
      bars.forEach((b, k) => b.className = k < i ? "on" : k === i ? "now" : "");
      app.querySelector("#step-n").textContent = `Langkah ${i + 1} dari ${steps.length} · ${steps[i][1]}`;
      f.querySelector("#back").style.visibility = i === 0 ? "hidden" : "";
      f.querySelector("#next").textContent = i === steps.length - 1 ? "Kirim pendaftaran" : "Lanjut";
      f.querySelector(".form-err").hidden = true; cond();
      if (focus) { scrollTo({ top: 0, behavior: "smooth" }); f.querySelector(`[data-step="${steps[i][0]}"] h2`).focus({ preventScroll: true }); }
    }
    f.addEventListener("input", () => { cond(); save(); });
    f.addEventListener("change", () => { cond(); save(); });
    f.querySelector("#back").addEventListener("click", () => show(i - 1, true));
    f.querySelector("#g").addEventListener("click", () => { save(); IBUK.google(ROOT + "gabung/").catch(err => fail(f, err)); });
    function validate(step) {
      const y = n => bad(f, n, yearOk(val(f, n)) ? "" : "Tulis tahun dengan 4 angka.");
      if (step === "akun") {
        bad(f, "email", /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val(f, "email")) ? "" : "Format email belum benar.");
        bad(f, "password", f.elements.password.value.length >= 8 ? "" : "Kata sandi minimal 8 karakter.");
      } else if (step === "a") {
        bad(f, "name", val(f, "name") ? "" : "Mohon isi nama.");
        bad(f, "whatsapp", waOk(val(f, "whatsapp")) ? "" : "Isi nomor WhatsApp beserta kode negara, mis. +44 7700 900123.");
        y("arrival_year");
      } else if (step === "b") {
        bad(f, "children_count", /^\d{0,2}$/.test(val(f, "children_count")) ? "" : "Tulis dengan angka.");
        y("eldest_birth_year"); y("youngest_birth_year");
      } else if (step === "c") {
        const st = checked(f, "study_status")[0];
        bad(f, "study_status", !st ? "Pilih salah satu." : st === "__other" && !val(f, "study_other") ? "Mohon tuliskan." : "");
        y("study_start"); y("study_end");
      } else if (step === "e") {
        bad(f, "community_roles", checked(f, "community_roles").length ? "" : "Pilih minimal satu.");
        bad(f, "core_team_interest", checked(f, "core_team_interest").length ? "" : "Pilih salah satu.");
        bad(f, "book_writing_interest", checked(f, "book_writing_interest").length ? "" : "Pilih salah satu.");
      } else if (step === "f") {
        bad(f, "privacy_consent", f.elements.privacy_consent.checked ? "" : "Mohon centang untuk melanjutkan.");
        bad(f, "data_consent", f.elements.data_consent.checked ? "" : "Mohon centang untuk melanjutkan.");
      }
      const sec = f.querySelector(`[data-step="${step}"]`);
      if (sec.querySelector(".f-field.bad")) { focusFirstBad(sec); return false; }
      return true;
    }
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const step = steps[i][0], btn = f.querySelector("#next");
      if (!validate(step)) return;
      try {
        if (step === "akun") {
          user = await busy(btn, () => IBUK.signUp(val(f, "email").split("@")[0], val(f, "email"), f.elements.password.value));
          const p = await profile(true).catch(() => null);
          if (p) return joinStatus(p);
        }
        if (i < steps.length - 1) return show(i + 1, true);
        const num = n => val(f, n) ? +val(f, n) : null, txt = n => val(f, n) || null;
        const st = checked(f, "study_status")[0], student = st.startsWith("Ya"), sharer = checked(f, "community_roles").includes("Narasumber / sharer");
        const row = {
          name: val(f, "name"), whatsapp: val(f, "whatsapp"), instagram: txt("instagram"), home_city_id: txt("home_city_id"), uk_city: txt("uk_city"),
          london_area: /london/i.test(val(f, "uk_city")) ? txt("london_area") : null, arrival_year: num("arrival_year"),
          children_count: num("children_count"), eldest_birth_year: num("eldest_birth_year"), youngest_birth_year: val(f, "children_count") === "1" ? null : num("youngest_birth_year"),
          education: txt("education"), work_background: txt("work_background"), hobbies: txt("hobbies"), study_status: st === "__other" ? val(f, "study_other") : st,
          university: student ? txt("university") : null, course: student ? txt("course") : null, research_topic: student ? txt("research_topic") : null,
          study_start: student ? num("study_start") : null, study_end: student ? num("study_end") : null, funding: student ? txt("funding") : null,
          community_roles: checked(f, "community_roles"), sharer_topics: sharer ? txt("sharer_topics") : null, sharer_skills: sharer ? txt("sharer_skills") : null, topic_ideas: txt("topic_ideas"),
          core_team_interest: checked(f, "core_team_interest")[0] === "true", book_writing_interest: checked(f, "book_writing_interest")[0] === "true",
          privacy_consent: true, data_consent: true,
        };
        const [p] = await busy(btn, () => api("/profiles", { method: "POST", body: row, prefer: "return=representation" }));
        try { localStorage.removeItem(DRAFT); } catch (e2) {}
        joinStatus(p, true);
      } catch (err) { fail(f, err); }
    });
    show(0);
  }
  function joinStatus(p, fresh) {
    const v = p.member_status === "verified", rej = p.member_status === "rejected";
    showDone(`${done(v ? "✓" : rej ? "🤍" : "⏳", v ? `Halo, ${esc(p.name.split(" ")[0])}!` : rej ? "Pendaftaran belum dapat diterima" : fresh ? "Pendaftaran diterima" : "Pendaftaran sedang ditinjau", v ? "Ibu sudah menjadi anggota IBUK. Tautan grup WhatsApp ada di halaman anggota." : rej ? "Silakan hubungi tim Membership lewat Instagram @ibuberdaya.uk." : "Terima kasih sudah bersedia menjadi bagian dari perjalanan ini ✨ Tim Membership akan memverifikasi, lalu tautan grup WhatsApp muncul di halaman anggota.")}
      <div class="card"><ol class="tl" style="margin-top:0"><li class="on"><b>Daftar</b><small>Selesai</small></li><li class="${v ? "on" : ""}"><b>Diverifikasi tim Membership</b><small>${v ? "Selesai" : "Biasanya 1–3 hari"}</small></li><li class="${v ? "on" : ""}"><b>Masuk grup WhatsApp IBUK</b><small>Tautan khusus anggota</small></li></ol>
      <div class="f-actions"><a class="btn" href="${ROOT}anggota/">Halaman anggota</a><a class="btn ghost" href="${ROOT}cerita/">Tulis cerita pertama</a></div>
      ${v ? "" : `<p class="note" style="margin:16px 0 0">Sambil menunggu, Ibu sudah bisa <a href="${ROOT}rsvp/">RSVP acara</a>, <a href="${ROOT}buku/">pesan buku</a>, dan menulis cerita.</p>`}</div>`);
  }

  ({ rsvp, buku, relawan, masuk, gabung })[page]().catch(e => { app.innerHTML = `<div class="wrap"><div class="narrow"><p class="note bad">Halaman gagal dimuat: ${esc(e.message)}. <button class="linkbtn" onclick="location.reload()">Coba lagi</button></p></div></div>`; });
})();
