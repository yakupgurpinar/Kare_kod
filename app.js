'use strict';
{
const $ = s => document.querySelector(s), main = $('#main'), dlg = $('#dlg'), L4 = 'ABCD';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const pref = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('kk-' + k)); localStorage.setItem('kk-' + k, JSON.stringify(v)); } catch { return null; } };
const date = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const byName = (a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true });
const roster = c => [...c.students].sort((a, b) => (+a.no || 1e9) - (+b.no || 1e9) || byName(a, b));
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

/* ---------- Kayıt katmanı: önce sayfanın veritabanı, yoksa bu tarayıcı ---------- */
let db = null, ready = false;
const data = { classes: {}, sets: {}, sessions: {} }, loaded = {}, pend = {}, busy = {};
const local = {
  all: c => { try { return JSON.parse(localStorage.getItem('kk:' + c)) || {}; } catch { return {}; } },
  put: (c, id, v) => { const a = local.all(c); v ? a[id] = v : delete a[id]; localStorage.setItem('kk:' + c, JSON.stringify(a)); }
};
const sync = t => { $('#sync').textContent = t; };
const warn = t => { const w = $('#warn'); w.hidden = !t; w.textContent = t || ''; };
// Claude dışında (Vercel vb.) ortak depo yoktur, kayıtlar tarayıcıda durur
const inClaude = !!window.claude?.use;
const LOCAL = !inClaude ? 'Kayıtlar yalnız bu cihazda, bu tarayıcıda duruyor. Tarayıcı verilerini silerseniz kaybolur; “Sınıflar ve kartlar” bölümünden düzenli yedek alın.' : 'Kalıcı kayda bağlanılamadı: veriler şimdilik yalnız bu tarayıcıda duruyor. Claude hesabınızla giriş yapıp sayfayı yenileyin; buradaki kayıtlar kendiliğinden taşınır.';
async function flush(key) {
  if (busy[key]) return; busy[key] = 1;
  const [c, id] = key.split('/');
  while (key in pend) {
    const v = pend[key]; delete pend[key];
    try {
      if (!db) local.put(c, id, v); else if (v) await db.doc(key).set(v); else await db.doc(key).delete();
      if (!Object.keys(pend).length) { sync(db ? 'Kaydedildi ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : 'Yalnız bu tarayıcıda'); if (db) warn(''); }
    } catch (e) {
      if (!(key in pend)) pend[key] = v;
      sync('Kaydedilemedi'); warn('Son değişiklik henüz kaydedilemedi, yeniden deneniyor. Bu sayfayı kapatmayın.');
      if (e?.code === 'quota_exceeded') { warn('Depo dolu, yeni kayıt yapılamıyor. Raporlar bölümünden eski etkinlikleri silin.'); break; }
      await new Promise(r => setTimeout(r, 3000 + Math.random() * 2000));
    }
  }
  busy[key] = 0;
}
function put(c, id, v) {
  v = v && clone(v);
  if (data[c]) v ? data[c][id] = v : delete data[c][id];
  pend[c + '/' + id] = v; if (c !== 'live') sync('Kaydediliyor…'); flush(c + '/' + id);
}
addEventListener('beforeunload', e => { if (Object.keys(pend).length) e.preventDefault(); });
async function loadSessions(cid) {
  if (loaded[cid]) return;
  const list = db ? (await db.collection('sessions').where('classId', '==', cid).get()).docs.map(d => [d.id, clone(d.data())]) : Object.entries(local.all('sessions')).filter(([, v]) => v.classId === cid);
  for (const [id, v] of list) if (!data.sessions[id]) data.sessions[id] = v;
  loaded[cid] = true;
}
const sessionsOf = cid => Object.entries(data.sessions).filter(([, s]) => s.classId === cid).map(([id, s]) => ({ id, ...s })).sort((a, b) => b.start - a.start);

/* ---------- Kart çizimi ---------- */
function cardSvg(id, cls = 'card') {
  const b = codeBits(id); let r = '';
  for (let i = 0; i < 25; i++) if (b[i]) r += `<rect x="${i % 5 + 2.4}" y="${(i / 5 | 0) + 2.4}" width="1.02" height="1.02"/>`;
  const t = [0, 1, 2, 3].map(i => `<text x="4.9" y=".95" transform="rotate(${i * 90} 4.9 4.9)">${L4[i]}</text>`).join('');
  return `<svg class="${cls}" viewBox="0 0 9.8 9.8" role="img" aria-label="Kart ${id + 1}"><rect width="9.8" height="9.8" rx=".35" fill="#fff"/><rect x="1.4" y="1.4" width="7" height="7" fill="#000"/><g fill="#fff">${r}</g><g font-size=".72" font-weight="800" text-anchor="middle" fill="#16130d" font-family="Lexend,sans-serif">${t}</g></svg>`;
}
function cardCanvas(st, cls, strip) {
  const S = 980, u = S / 9.8, c = document.createElement('canvas'); c.width = S; c.height = S + strip;
  const g = c.getContext('2d'), b = codeBits(st.card); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S + strip);
  g.fillStyle = '#000'; g.fillRect(1.4 * u, 1.4 * u, 7 * u, 7 * u); g.fillStyle = '#fff';
  for (let i = 0; i < 25; i++) if (b[i]) g.fillRect((i % 5 + 2.4) * u, ((i / 5 | 0) + 2.4) * u, u, u);
  g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 62px Lexend,sans-serif';
  for (let i = 0; i < 4; i++) { g.save(); g.translate(S / 2, S / 2); g.rotate(i * Math.PI / 2); g.fillText(L4[i], 0, -4.2 * u); g.restore(); }
  g.font = '600 40px Lexend,sans-serif'; g.fillText(`${st.no ? st.no + '  ' : ''}${st.name}  ·  ${cls}  ·  kart ${st.card + 1}`, S / 2, S + strip / 2 - 6, S - 40);
  return c;
}
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error('yüklenemedi')); document.head.append(s); });
let dl = null;
async function saveFile(filename, blob) {
  if (dl) return dl.save({ filename, data: blob });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
}
const ascii = s => s.replace(/[çğıöşüÇĞİÖŞÜ]/g, c => 'cgiosuCGIOSU'['çğıöşüÇĞİÖŞÜ'.indexOf(c)]).replace(/[^\w.-]+/g, '-');
let pdfBlob = null;
async function makePdf(c, per, only) {
  if (!window.jspdf) await script('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  await document.fonts.load('800 40px Lexend').catch(() => {});
  const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), size = { 1: 188, 2: 132, 4: 96 }[per], strip = 90;
  const list = only || roster(c);
  for (let i = 0; i < list.length; i++) {
    const k = i % per; if (i && !k) doc.addPage();
    const cw = per === 4 ? 105 : 210, ch = per === 1 ? 297 : 148.5, x = per === 4 ? k % 2 * 105 : 0, y = per === 1 ? 0 : per === 2 ? k * 148.5 : (k / 2 | 0) * 148.5;
    const h = size * (980 + strip) / 980;
    doc.addImage(cardCanvas(list[i], c.name, strip).toDataURL('image/jpeg', .9), 'JPEG', x + (cw - size) / 2, y + (ch - h) / 2, size, h);
    if (!k && per > 1) { doc.setLineDashPattern([2, 2], 0); doc.setDrawColor(150); doc.line(0, 148.5, 210, 148.5); if (per === 4) doc.line(105, 0, 105, 297); }
    if (i % 5 === 4) await new Promise(r => setTimeout(r));
  }
  return doc.output('blob');
}

/* ---------- Görünümler ---------- */
let view = 'etkinlik', cur = { cls: pref('cls'), set: pref('set'), stu: null, ses: null }, turn = 0, L = null, openErr = '';
const cls = () => data.classes[cur.cls] || null, clsList = () => Object.entries(data.classes).sort((a, b) => byName(a[1], b[1])), setList = () => Object.entries(data.sets).sort((a, b) => byName(a[1], b[1]));
const opts = (list, sel) => list.map(([id, v]) => `<option value="${esc(id)}"${id === sel ? ' selected' : ''}>${esc(v.name)}</option>`).join('');
const tabs = (list, sel, act, add) => `<div class="tabs">${list.map(([id, v]) => `<button data-act="${act}" data-id="${esc(id)}" aria-pressed="${id === sel}">${esc(v.name)}</button>`).join('')}${add}</div>`;

const V = {
  etkinlik() {
    if (L) return liveHtml();
    const cl = clsList(); if (!cls() && cl[0]) cur.cls = cl[0][0]; if (!data.sets[cur.set]) cur.set = setList()[0]?.[0] || null;
    const half = Object.entries(data.sessions).filter(([, s]) => !s.end && data.classes[s.classId]).sort((a, b) => b[1].start - a[1].start)[0];
    const c = cls(), left = cl.length ? `
      <div style="display:grid;gap:14px;max-width:460px">
        <label class="f">Sınıf<select id="pickC" data-ch="pickC">${opts(cl, cur.cls)}</select></label>
        <button class="go" data-act="start" data-oral="1" style="font-size:19px;min-height:58px"${c.students.length ? '' : ' disabled'}>Sorusuz başlat: hemen cevap topla</button>
        <p style="margin:0">Uygulamaya soru yazmanız veya yansıtmanız gerekmez. Soruyu sözlü, kitaptan ya da tahtadan sorun, kartlar okunsun.</p>
        ${setList().length ? `<label class="f">Ya da hazır soru setiyle<select id="pickS" data-ch="pickS">${opts(setList(), cur.set)}</select></label><button data-act="start"${c.students.length ? '' : ' disabled'}>Soru setiyle başlat</button>` : ''}
        ${c.students.length ? `<p style="margin:0">${c.students.length} öğrenci. Sorular bitse de siz “Etkinliği bitir” diyene kadar yeni soruyla sürer.</p>` : '<p style="margin:0">Bu sınıfta henüz öğrenci yok. Önce “Sınıflar ve kartlar” bölümünden listeyi ekleyin.</p>'}
      </div>` : `<p>Sınıf listesini yapıştırın, her öğrenciye kendi kartını yazdırın, sonra kamerayı sınıfa tutun.</p>
      <div class="row"><button class="go" data-act="newClass">İlk sınıfımı ekle</button><button data-act="demo">Örnek sınıfla dene</button></div>`;
    return `<div class="band sun"><div class="in two" style="align-items:center"><div><h1>Sınıf kartını kaldırsın, kamera hepsini okusun</h1>
      ${half ? `<div class="note" style="background:#fff"><p><b>Yarım kalan etkinlik:</b> ${esc(half[1].className)}, ${date(half[1].start)}</p><div class="row"><button data-act="resume" data-id="${esc(half[0])}">Devam et</button><button data-act="closeOld" data-id="${esc(half[0])}">Bitmiş say</button></div></div>` : ''}${left}</div>
      <div><div class="big" id="demoCard" style="transform:rotate(${-turn * 90}deg)">${cardSvg(c?.students[0]?.card ?? 0)}</div>
      <div class="abc" role="group" aria-label="Kartı çevir">${[...L4].map((l, i) => `<button data-act="turn" data-i="${i}" aria-pressed="${i === turn}">${l}</button>`).join('')}</div>
      <p style="text-align:center;margin:12px auto 0">Üstte hangi harf duruyorsa cevap odur.</p></div></div></div>
      <div class="band"><div class="in two"><div><h2>İyi okuma için</h2><p>Kartın deseni parmakla kapanmasın, kart bükülmesin. Arkadan güçlü pencere ışığı gelmesin.</p><p>En arka sıra okunmuyorsa birkaç adım yaklaşın ya da kartları sayfada tek kart olarak basın.</p></div>
      <div><h2>Tahtaya yansıtmak için</h2><p>${db ? 'Bu sayfayı tahtadaki bilgisayarda da açıp “Tahta ekranı”na geçin. Telefonla okuturken soru, sayaç ve sonuç tahtada kendiliğinden değişir.' : '“Tahta ekranı”nı aynı tarayıcıda ikinci bir sekmede açıp tahtaya yansıtın. Başka cihazdan izlemek için kayıtların ortak depoda olması gerekir.'} Orada öğrenci adıyla yanlış cevap gösterilmez.</p></div></div></div>`;
  },
  siniflar() {
    const cl = clsList(); if (!cls() && cl[0]) cur.cls = cl[0][0]; const c = cls();
    return `<div class="band"><div class="in"><h1>Sınıflar ve kartlar</h1>${tabs(cl, cur.cls, 'selC', '<button data-act="newClass">+ Yeni sınıf</button>')}
    ${c ? `<div class="two"><div><label class="f">Sınıf adı<input id="cname" data-ch="cname" value="${esc(c.name)}"></label>
      <h2 class="gap">${c.students.length} öğrenci</h2>${c.students.length ? `<div class="st mut"><span>Kart</span><span>No</span><span>Ad soyad</span><span></span></div>` : ''}
      ${roster(c).map(s => `<div class="st"><b>${s.card + 1}</b><input id="n${s.id}" aria-label="Okul no" inputmode="numeric" data-ch="sno" data-id="${s.id}" value="${esc(s.no)}"><input id="a${s.id}" aria-label="Ad soyad" data-ch="sname" data-id="${s.id}" value="${esc(s.name)}"><button data-act="card" data-id="${s.id}" aria-label="${esc(s.name)} kartını aç">Kartı</button></div>`).join('')}
      <p class="gap"><button class="quiet danger" data-act="delC">Sınıfı ve tüm kayıtlarını sil</button></p></div>
      <div><h2>Tek öğrenci ekle</h2><div class="row"><label class="f" style="width:86px">No<input id="oneNo" inputmode="numeric"></label><label class="f grow">Ad soyad<input id="oneName" autocomplete="off"></label></div><button class="go inv gap" data-act="addOne">Ekle ve kartını hazırla</button>
      <h2 class="gap" style="margin-top:28px">Bütün sınıfı ekle</h2><label class="f">Öğrenci listesi<textarea id="bulk" rows="7" placeholder="Her satıra bir öğrenci:&#10;12 Ayşe Yılmaz&#10;27 Mehmet Kaya"></textarea></label>
      <p class="mut" style="margin-top:6px">Okul numarası isteğe bağlı. Excel’den iki sütunu kopyalayıp yapıştırabilirsiniz.</p><button data-act="addS">Listeye ekle</button>
      <div class="note gap"><h2>Bütün sınıfın kartlarını yazdır</h2><label class="f">Kart boyutu<select id="per"><option value="2">Orta: sayfada 2 kart (çoğu sınıf için)</option><option value="1">Büyük: sayfada 1 kart (uzun, kalabalık sınıf)</option><option value="4">Küçük: sayfada 4 kart (küçük grup)</option></select></label>
      <div class="row gap"><button class="go inv" data-act="pdf"${c.students.length ? '' : ' disabled'}>PDF hazırla</button><span id="pdfmsg" role="status"></span></div>
      <p class="mut gap">Kart numarası öğrenciye aittir ve başka sınıfta da tekrar etmez. Mat kâğıda basın; parlak kaplama ışıkta yansır.</p></div></div></div>` : '<p>Henüz sınıf yok. “Yeni sınıf” ile başlayın.</p>'}
    <div class="note gap"><h2>Kayıtlar ve yedek</h2><p>${db ? 'Sınıflar, kartlar, sorular ve her öğrencinin cevapları siz silene kadar bu sayfanın kalıcı deposunda durur. Aynı Claude hesabıyla girdiğiniz bütün cihazlarda görünür.' : 'Kayıtlar şu an yalnız bu tarayıcıda duruyor. Yedek almanız önerilir.'}</p><div class="row"><button data-act="backup">Yedek indir</button><label class="f grow">Yedekten geri yükle<input type="file" id="restore" accept=".json,application/json" data-ch="restore"></label></div><p id="bmsg" role="status"></p></div></div></div>`;
  },
  sorular() {
    const sl = setList(); if (!data.sets[cur.set]) cur.set = sl[0]?.[0] || null; const s = data.sets[cur.set];
    return `<div class="band"><div class="in"><h1>Sorular</h1>${tabs(sl, cur.set, 'selS', '<button data-act="newSet">+ Yeni soru seti</button>')}
    ${s ? `<div class="two"><div><label class="f">Set adı<input id="setname" data-ch="setname" value="${esc(s.name)}"></label><div class="gap"></div>
      ${s.questions.map((q, i) => `<div class="q"><div class="row"><h3 class="grow" style="margin:0">Soru ${i + 1}</h3><button class="quiet" data-act="qup" data-i="${i}"${i ? '' : ' disabled'}>Yukarı al</button><button class="quiet danger" data-act="qdel" data-i="${i}">Sil</button></div>
        <textarea id="q${i}" aria-label="Soru metni" data-ch="qtext" data-i="${i}" placeholder="Soru metni">${esc(q.text)}</textarea>
        ${q.opts.map((o, j) => `<div class="op ${L4[j]}"><span class="let">${L4[j]}</span><input id="q${i}o${j}" aria-label="${L4[j]} şıkkı" data-ch="qopt" data-i="${i}" data-j="${j}" value="${esc(o)}"><label><input type="radio" id="q${i}r${j}" name="r${i}" data-ch="qcor" data-i="${i}" data-j="${j}"${q.correct === j ? ' checked' : ''}>Doğru</label></div>`).join('')}</div>`).join('')}
      <div class="row"><button data-act="addQ" data-n="4">+ Çoktan seçmeli</button><button data-act="addQ" data-n="2">+ Doğru / yanlış</button></div>
      <p class="gap"><button class="quiet danger" data-act="delSet">Bu seti sil</button></p></div>
      <div><label class="f">Toplu yapıştır<textarea id="qbulk" rows="11" placeholder="Türkiye’nin başkenti neresidir?&#10;A) İstanbul&#10;B) Ankara&#10;C) İzmir&#10;D) Bursa&#10;Cevap: B&#10;&#10;Güneş bir yıldızdır.&#10;A) Doğru&#10;B) Yanlış&#10;Cevap: A"></textarea></label>
      <div class="row gap"><button data-act="addQs">Soruları ekle</button><span id="qmsg" role="status"></span></div></div></div>` : '<p>Soru seti hazırlamak zorunlu değil: etkinliği sözlü de yapabilirsiniz. Hazır sorular tahta ekranında görünür ve doğru cevap kendiliğinden puanlanır.</p>'}</div></div>`;
  },
  raporlar() {
    const cl = clsList(); if (!cls() && cl[0]) cur.cls = cl[0][0]; const c = cls();
    const head = `<div class="band"><div class="in"><h1>Raporlar</h1>${tabs(cl, cur.cls, 'selC', '')}`, end = '</div></div>';
    if (!c) return head + '<p>Önce bir sınıf ekleyin.</p>' + end;
    if (!loaded[cur.cls]) { loadSessions(cur.cls).then(draw, () => { $('#rl').textContent = 'Kayıtlara ulaşılamadı. Bağlantıyı kontrol edip sekmeyi yeniden seçin.'; }); return head + '<p id="rl" role="status">Kayıtlar açılıyor…</p>' + end; }
    const ss = sessionsOf(cur.cls).filter(s => s.questions.length);
    if (cur.ses && data.sessions[cur.ses]) return head + sesHtml(cur.ses) + end;
    if (cur.stu) { const st = c.students.find(s => s.id === cur.stu); if (st) return head + stuHtml(st, ss) + end; }
    if (!ss.length) return head + '<p>Bu sınıfla henüz etkinlik yapılmadı. İlk etkinlikten sonra her öğrencinin katılımı ve doğruları burada birikir.</p>' + end;
    const rows = roster(c).map(s => ({ s, ...stats(s.id, ss) })), T = rows.reduce((a, r) => ({ x: a.x + r.ans, y: a.y + r.asked, z: a.z + r.ok, w: a.w + r.graded }), { x: 0, y: 0, z: 0, w: 0 });
    return head + `<div class="big3"><div><b>${ss.length}</b><span>etkinlik</span></div><div><b>%${pct(T.x, T.y)}</b><span>katılım</span></div><div><b>${T.w ? '%' + pct(T.z, T.w) : '–'}</b><span>doğru cevap</span></div></div>
      <div class="two"><div><h2>Öğrenciler</h2><table><thead><tr><th>Öğrenci</th><th>Katılım</th><th>Doğru</th></tr></thead><tbody>${rows.map(r => `<tr><td><button class="quiet" style="text-align:left" data-act="stu" data-id="${r.s.id}">${esc(r.s.name)}</button></td><td>${r.ans}/${r.asked}</td><td>${r.graded ? `${r.ok}/${r.graded}<span class="bar"><i style="width:${pct(r.ok, r.graded)}%"></i></span>` : '–'}</td></tr>`).join('')}</tbody></table>
      <p class="mut gap">Yok işaretlenen etkinlikler sayılmaz. Yanıtsız sorular doğru sayılmaz.</p></div>
      <div><h2>Etkinlikler</h2><table><tbody>${ss.map(s => `<tr><td><button class="quiet" style="text-align:left" data-act="ses" data-id="${s.id}">${date(s.start)}</button></td><td>${esc(s.setName || 'Sözlü')}</td><td>${s.questions.length} soru</td></tr>`).join('')}</tbody></table>
      <div class="note gap"><h3>Excel için indir</h3><div class="row"><button data-act="csv" data-k="ozet">Öğrenci özeti</button><button data-act="csv" data-k="ayrinti">Bütün cevaplar</button></div><p id="csvmsg" role="status"></p></div></div></div>` + end;
  },
  tahta() { return boardHtml(); }
};
function stats(id, ss) {
  let ans = 0, asked = 0, ok = 0, graded = 0;
  for (const s of ss) {
    if (s.absent?.includes(id) || !s.roster.some(r => r.id === id)) continue;
    for (const q of s.questions) { asked++; const a = q.answers[id]; if (a != null) ans++; if (q.correct != null) { graded++; if (a === q.correct) ok++; } }
  }
  return { ans, asked, ok, graded };
}
const qName = (q, i) => esc(q.text || `Sözlü soru ${i + 1}`);
const optT = (q, i) => i == null ? 'Yanıt yok' : `${L4[i]}${q.opts[i] ? ' ' + esc(q.opts[i]) : ''}`;
function stuHtml(st, ss) {
  const t = stats(st.id, ss), mine = ss.filter(s => s.roster.some(r => r.id === st.id));
  return `<p><button class="quiet" data-act="back">← Sınıfa dön</button></p><h2>${esc(st.name)}</h2><div class="big3"><div><b>${t.ans}/${t.asked}</b><span>yanıtladığı soru</span></div><div><b>${t.ok}/${t.graded}</b><span>doğru</span></div><div><b>${t.graded ? '%' + pct(t.ok, t.graded) : '–'}</b><span>başarı</span></div></div>
    ${mine.map(s => `<h3 class="gap">${date(s.start)}, ${esc(s.setName || 'sözlü')}</h3>${s.absent?.includes(st.id) ? '<p>Bu etkinlikte yoktu.</p>' : `<table><tbody>${s.questions.map((q, i) => { const a = q.answers[st.id]; return `<tr><td>${qName(q, i)}</td><td>${optT(q, a)}</td><td>${q.correct == null ? '' : a === q.correct ? '<b>Doğru</b>' : `Doğrusu ${L4[q.correct]}`}</td></tr>`; }).join('')}</tbody></table>`}`).join('')}`;
}
function dist(q) { const n = q.opts.map(() => 0); for (const a of Object.values(q.answers)) if (n[a] != null) n[a]++; return n; }
function answerRows(q, i, act) {
  const n = dist(q), t = n.reduce((a, b) => a + b, 0);
  return `<div class="ans">${q.opts.map((o, j) => `<button class="${L4[j]}${q.correct === j ? ' ok' : ''}" data-act="${act}" data-i="${i}" data-j="${j}" aria-pressed="${q.correct === j}"><span class="fill" style="width:${pct(n[j], t)}%"></span><span class="let">${L4[j]}</span><span>${esc(o)}${q.correct === j ? (o ? ' · ' : '') + 'Doğru cevap' : ''}</span><span>${n[j]} kişi</span></button>`).join('')}</div>`;
}
function sesHtml(id) {
  const s = data.sessions[id];
  return `<p><button class="quiet" data-act="back">← Sınıfa dön</button></p><h2>${date(s.start)}, ${esc(s.setName || 'sözlü etkinlik')}</h2><p>Doğru cevabı değiştirmek veya sonradan işaretlemek için şıkka dokunun; puanlar yeniden hesaplanır.</p>
  <div class="two">${s.questions.map((q, i) => `<div><h3>${i + 1}. ${qName(q, i)}</h3>${answerRows(q, i, 'fixCor')}<p class="mut gap">Yanıtlamayan: ${s.roster.filter(r => q.answers[r.id] == null && !s.absent?.includes(r.id)).map(r => esc(r.name)).join(', ') || 'yok'}</p></div>`).join('')}</div><p class="gap"><button class="quiet danger" data-act="delSes" data-id="${esc(id)}">Bu etkinliği sil</button></p>`;
}

/* ---------- Tahta ekranı ---------- */
let board = null, boardOff = null;
function boardHtml() {
  const b = board, fs = '<button data-act="fs">Tam ekran</button>';
  if (!b || b.phase === 'idle') return `<div class="board"><h1>Etkinlik başlayınca soru burada görünecek</h1><p>Telefonda “Etkinliği başlat” deyin. Bu ekran kendiliğinden değişir.</p><div class="ft"><a href="#etkinlik" style="color:inherit">Etkinliğe dön</a>${fs}</div></div>`;
  if (b.phase === 'end') return `<div class="board"><h1>Etkinlik bitti</h1><div>${podium(b.top)}</div><div class="ft"><span>${b.n} soru, ${esc(b.cls)}</span>${fs}</div></div>`;
  const shown = b.phase === 'shown', t = (b.dist || []).reduce((x, y) => x + y, 0);
  return `<div class="board"><h1>${esc(b.text || 'Cevabınızı kartla gösterin')}</h1><div class="g">${b.opts.map((o, i) => `<div class="o ${L4[i]}${shown && b.correct != null && b.correct !== i ? ' dim' : ''}"><b>${L4[i]}</b><span>${esc(o)}</span>${shown ? `<em>%${pct(b.dist[i], t)}</em>` : ''}</div>`).join('')}</div><div class="ft"><span>Soru ${b.n}<br>${esc(b.cls)}</span><span><b>${b.got}/${b.total}</b> kart okundu</span>${fs}</div></div>`;
}
const podium = top => top?.length ? `<div class="pod">${[1, 0, 2].filter(i => top[i]).map(i => `<div style="padding-bottom:${[90, 55, 25][i]}px"><b>${i + 1}</b>${esc(top[i].name)}<br>${top[i].ok} doğru</div>`).join('')}</div>` : '<p>Doğru cevap işaretlenen soru olmadığı için sıralama yok.</p>';
function watchBoard() {
  if (boardOff) return;
  if (db) boardOff = db.doc('live/current').onSnapshot(s => { board = s.exists ? s.data() : null; if (view === 'tahta') draw(); }, () => { boardOff = null; });
  else { const f = () => { board = local.all('live').current || null; if (view === 'tahta') draw(); }; f(); addEventListener('storage', f); boardOff = f; }
}
let castT = 0, castLast = '';
function cast(now) {
  clearTimeout(castT);
  castT = setTimeout(() => {
    if (!L) return; const q = Q(), P = present();
    const b = { phase: L.phase, n: L.ses.questions.length, text: q.text, opts: q.opts, got: P.filter(s => q.answers[s.id] != null).length, total: P.length, cls: L.ses.className };
    if (L.phase === 'shown') { b.dist = dist(q); b.correct = q.correct; }
    const j = JSON.stringify(b); if (j !== castLast) { castLast = j; put('live', 'current', b); }
  }, now ? 0 : 600);
}

/* ---------- Canlı etkinlik ---------- */
const Q = () => L.ses.questions.at(-1), present = () => L.ses.roster.filter(s => !L.ses.absent.includes(s.id));
function open(id, ses) {
  L = { id, ses, phase: 'open', byCard: new Map(ses.roster.map(s => [s.card, s])), track: new Map(), held: new Map(), t0: performance.now(), auto: !!pref('auto'), sound: pref('sound') !== false, timer: 0 };
  pref('live', id); view = 'etkinlik'; location.hash = 'etkinlik'; if (!ses.questions.length) nextQ(); else if (Q().closed) L.phase = 'shown'; draw(); cast(1);
}
let saveT = 0;
const saveSes = now => { clearTimeout(saveT); const f = () => L && put('sessions', L.id, L.ses); now ? f() : saveT = setTimeout(f, 1500); };
const leftQs = () => (data.sets[L.ses.setId]?.questions.length || 0) - (L.ses.pos || 0);
function nextQ(oral) {
  const pos = L.ses.pos || 0, src = oral ? null : data.sets[L.ses.setId]?.questions[pos];
  if (src) L.ses.pos = pos + 1;
  L.ses.questions.push({ text: src?.text || '', opts: src ? [...src.opts] : Array(L.ses.nop || 4).fill(''), oral: !src, correct: src?.correct ?? null, at: Date.now(), answers: {} });
  const now = performance.now(); L.held.clear(); // hâlâ havada duran eski kart yeni cevap sayılmasın
  for (const [card, t] of L.track) if (now - t.t < 2500) L.held.set(card, t.side);
  L.phase = 'open'; L.t0 = now; clearTimeout(L.timer); L.timer = 0; saveSes(1);
}
function reveal() { L.phase = 'shown'; Q().closed = true; clearTimeout(L.timer); L.timer = 0; saveSes(1); draw(); cast(1); beep(660, .12); setTimeout(() => beep(880, .2), 120); if (L.auto) L.timer = setTimeout(() => { if (L?.phase === 'shown') { nextQ(); draw(); cast(1); } }, 6000); }
function setAns(id, j) {
  const q = Q(), first = q.answers[id] == null; if (q.answers[id] === j) return;
  q.answers[id] = j; saveSes(); if (first) { const g = present().filter(s => q.answers[s.id] != null).length; beep(380 + 420 * g / present().length, .07); }
  chips(); cast(); checkAll();
}
function checkAll() {
  if (!L.auto || L.phase !== 'open') return;
  const all = present().length && present().every(s => Q().answers[s.id] != null);
  if (all && !L.timer) L.timer = setTimeout(() => L?.phase === 'open' && reveal(), 1800);
  if (!all && L.timer) { clearTimeout(L.timer); L.timer = 0; }
}
function onRead(list, instant) {
  if (!L) return 0; const now = performance.now(), n = Q().opts.length; let hit = 0;
  for (const m of list) {
    const st = L.byCard.get(m.id); if (!st) continue;
    const t = L.track.get(m.id) || { t: -1e9, c: 0 };
    if (now - Math.max(t.t, L.t0) > 650 || instant) L.held.delete(m.id); // kart indirilip yeniden kalktı
    if (t.side !== m.side || now - t.t > 900) { t.c = 0; t.since = now; }
    t.t = now; t.q = m.q; L.track.set(m.id, t);
    if (m.amb) { t.c = 0; continue; }
    t.side = m.side; t.c++;
    if (L.held.has(m.id) && L.held.get(m.id) !== m.side && t.c >= 3) L.held.delete(m.id);
    if (L.phase !== 'open' || L.held.has(m.id) || m.side >= n || L.ses.absent.includes(st.id)) continue;
    const old = Q().answers[st.id];
    // ilk cevap 2 kare; verilmiş cevabı değiştirmek için kart 0,7 sn yeni yönde durmalı
    if (instant || (old == null ? t.c >= 2 : old !== m.side && t.c >= 5 && now - t.since > 700)) { setAns(st.id, m.side); hit++; }
  }
  return hit;
}
function liveHtml() {
  const q = Q(), i = L.ses.questions.length, shown = L.phase === 'shown';
  return `<div class="live"><div class="cam" id="cam"><div class="msg" id="cmsg"></div><div class="meter" id="meter"></div></div>
  <div class="pan"><div><p class="mut" style="margin:0">Soru ${i}, ${esc(L.ses.className)}</p><h2>${esc(q.text || (shown ? 'Doğru cevap hangisiydi? Şıkka dokunun' : 'Soruyu siz sorun, kartlar kalksın'))}</h2></div>
  ${shown ? answerRows(q, i - 1, 'cor') : q.opts.some(Boolean) ? `<div class="ans">${q.opts.map((o, j) => `<div class="o ${L4[j]}"><span class="let">${L4[j]}</span><span>${esc(o)}</span></div>`).join('')}</div>` : ''}
  ${!shown && q.oral ? `<div class="row abc" style="justify-content:flex-start;margin:0" role="group" aria-label="Şık sayısı"><span class="mut">Şıklar</span>${[2, 3, 4].map(n => `<button style="width:auto" data-act="nop" data-n="${n}" aria-pressed="${q.opts.length === n}">A–${L4[n - 1]}</button>`).join('')}</div>` : ''}
  <div class="chips" id="chips"></div>
  <details><summary style="padding:8px 0;cursor:pointer">Ayarlar ve fotoğraftan okuma</summary><div class="row">
    <label class="ck"><input type="checkbox" id="auto" data-ch="auto"${L.auto ? ' checked' : ''}>Herkes okununca kendiliğinden ilerle</label><label class="ck"><input type="checkbox" id="snd" data-ch="snd"${L.sound ? ' checked' : ''}>Ses</label>
    <label class="ck" style="gap:9px"><input type="checkbox" id="hd" data-ch="hd"${pref('hd') ? ' checked' : ''}>Uzak sıra modu (daha yavaş)</label>
    <label class="f grow">Kamera<select id="camsel" data-ch="camsel"><option value="">Arka kamera</option></select></label>
    <label class="f grow">Sınıf fotoğrafından oku<input type="file" id="photo" accept="image/*" data-ch="photo"></label></div><p id="pmsg" role="status"></p></details>
  <div class="foot"><div class="row">${shown ? '<button class="go inv" data-act="next">Sıradaki soru</button>' : '<button class="go inv" data-act="reveal">Cevapları göster</button>'}${shown ? (leftQs() > 0 ? '<button data-act="next" data-oral="1">Araya sorusuz tur</button>' : '') : '<button data-act="redo">Baştan oku</button>'}<button class="danger" data-act="finish">Etkinliği bitir</button></div></div></div></div>`;
}
function chips() {
  const box = $('#chips'); if (!box) return; const q = Q(), shown = L.phase === 'shown';
  const list = roster({ students: L.ses.roster });
  if (box.childElementCount !== list.length) box.innerHTML = list.map(s => `<button data-act="man" data-id="${esc(s.id)}">${esc(s.name)}</button>`).join('');
  list.forEach((s, i) => {
    const a = q.answers[s.id], off = L.ses.absent.includes(s.id), b = box.children[i];
    const c = off ? 'off' : a != null ? (shown ? L4[a] : 'in1') : !shown && L.held.has(s.card) ? 'hold' : '';
    if (b.className !== c) b.className = c;
    b.title = c === 'hold' ? 'Kartını indirip yeniden kaldırmalı' : '';
  });
  const P = present(), g = P.filter(s => q.answers[s.id] != null).length, m = $('#meter'), h = `${g}<small> / ${P.length} okundu</small>`;
  if (m.innerHTML !== h) m.innerHTML = h;
}
function finish() {
  clearTimeout(saveT); clearTimeout(L.timer); clearTimeout(castT);
  const q = Q(); if (!Object.keys(q.answers).length && !q.closed) L.ses.questions.pop();
  L.ses.end = Date.now(); const { id, ses } = L;
  const by = {}; for (const s of ses.roster) { const k = stats(s.id, [ses]).ok; if (k) (by[k] ||= []).push(s.name); } // eşit puanlılar aynı basamakta
  const top = Object.keys(by).map(Number).sort((a, b) => b - a).slice(0, 3).map(ok => ({ ok, name: by[ok].slice(0, 5).join(', ') + (by[ok].length > 5 ? ` ve ${by[ok].length - 5} kişi` : '') }));
  stopCam(); L = null; castLast = ''; pref('live', null);
  if (ses.questions.length) put('sessions', id, ses); else put('sessions', id, null);
  put('live', 'current', { phase: 'end', n: ses.questions.length, cls: ses.className, top });
  const P = ses.roster.length - ses.absent.length, ans = ses.questions.reduce((a, q) => a + Object.keys(q.answers).length, 0);
  cur.cls = ses.classId; cur.ses = null; cur.stu = null;
  main.innerHTML = `<div class="band sun"><div class="in"><h1>Etkinlik bitti</h1><p>${ses.questions.length} soru soruldu, katılım %${pct(ans, P * ses.questions.length)}. Öğrenci kayıtları saklandı.</p>${podium(top)}<div class="row"><button class="go" data-act="toRep" data-id="${esc(id)}">Ayrıntıları gör</button><button data-act="home">Yeni etkinlik</button></div></div></div>`;
}
let AC = null;
function beep(f, d) { if (!L?.sound || !AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); }

/* ---------- Kamera ---------- */
const video = document.createElement('video'), over = document.createElement('canvas'), grab = document.createElement('canvas'), gx = grab.getContext('2d', { willReadFrequently: true });
video.playsInline = video.muted = true; video.setAttribute('aria-label', 'Kamera görüntüsü');
let stream = null, worker = null, waiting = false, camMsg = '', lock = null, photoDone = null, wd = 0;
function getWorker() {
  if (worker) return worker;
  worker = new Worker('detect.js');
  worker.onmessage = ({ data: m }) => { if (m.tag === 'photo') { photoDone?.(m.r); photoDone = null; return; } waiting = false; onRead(m.r); if (L) { paint(m.w, m.h); chips(); } if (stream) requestAnimationFrame(frame); };
  worker.onerror = () => { camMsg = 'Okuyucu başlatılamadı. Sayfayı yenileyin.'; stopCam(); camUi(); };
  return worker;
}
function frame() {
  if (!stream || waiting || !L) return;
  if (video.readyState < 2) { setTimeout(frame, 100); return; }
  const w = video.videoWidth, h = video.videoHeight; if (grab.width !== w || grab.height !== h) { grab.width = w; grab.height = h; }
  gx.drawImage(video, 0, 0); const d = gx.getImageData(0, 0, w, h); waiting = true; worker.postMessage({ buf: d.data.buffer, w, h }, [d.data.buffer]);
}
function paint(w, h) {
  if (over.width !== w || over.height !== h) { over.width = w; over.height = h; }
  const g = over.getContext('2d'), now = performance.now(), f = Math.max(13, w / 75); g.clearRect(0, 0, w, h); g.lineWidth = Math.max(3, w / 400); g.font = `600 ${f}px Lexend,sans-serif`; g.textAlign = 'center';
  for (const [card, t] of L.track) {
    if (now - t.t > 450) continue; const s = L.byCard.get(card), ok = Q().answers[s.id] != null;
    g.strokeStyle = ok ? '#ffd02e' : '#fff'; g.beginPath(); t.q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.stroke();
    const x = (t.q[0][0] + t.q[2][0]) / 2, y = Math.max(...t.q.map(p => p[1])) + f * 1.3, n = s.name.split(' ')[0], tw = g.measureText(n).width + 10;
    g.fillStyle = ok ? '#ffd02e' : '#fff'; g.fillRect(x - tw / 2, y - f, tw, f * 1.35); g.fillStyle = '#16130d'; g.fillText(n, x, y);
  }
}
async function startCam() {
  AC ||= new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
  stopCam(); camMsg = 'Kamera açılıyor…'; camUi();
  const hd = pref('hd'), dev = pref('cam'), size = { width: { ideal: hd ? 3840 : 1920 }, height: { ideal: hd ? 2160 : 1080 } };
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw { name: 'NotAllowedError' };
    let s;
    try { s = await navigator.mediaDevices.getUserMedia({ video: dev ? { deviceId: { exact: dev }, ...size } : { facingMode: { ideal: 'environment' }, ...size } }); }
    catch (e) { if (!dev || e.name === 'NotAllowedError') throw e; pref('cam', null); s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, ...size } }); }
    if (!L) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s; s.getVideoTracks()[0].onended = () => { if (stream === s) { stopCam(); camMsg = 'Kamera bağlantısı kesildi.'; camUi(); } };
    video.srcObject = s; camMsg = ''; camUi(); await video.play().catch(() => {}); // iOS: görüntü önce sayfada olmalı
   
    getWorker().postMessage({ ids: [...L.byCard.keys()] }); waiting = false; frame();
    navigator.wakeLock?.request('screen').then(l => lock = l, () => {});
    camList();
  } catch (e) {
    stopCam();
    camMsg = e?.name === 'NotFoundError' ? 'Bu cihazda kamera bulunamadı. Kameralı bir telefonda açın ya da aşağıdaki ayarlardan sınıf fotoğrafı yükleyin.'
      : e?.name === 'NotReadableError' ? 'Kamera başka bir uygulamada açık. Onu kapatıp yeniden deneyin.'
        : 'Kameraya izin verilmedi. Claude uygulamasının içinde kamera kapalı olabilir: sayfayı Chrome, Edge veya Safari tarayıcısında açıp izin verin. Tarayıcıda da olmazsa cihaz ayarlarından tarayıcının kamera iznini açın. Bu arada ayarlardan sınıf fotoğrafı yükleyebilirsiniz.';
  }
  camUi();
}
function stopCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; lock?.release?.().catch(() => {}); lock = null; }
async function camList() { const s = $('#camsel'); if (!s || !stream) return; const d = (await navigator.mediaDevices.enumerateDevices()).filter(x => x.kind === 'videoinput'), on = stream?.getVideoTracks()[0].getSettings().deviceId; s.innerHTML = d.map((x, i) => `<option value="${esc(x.deviceId)}"${x.deviceId === on ? ' selected' : ''}>${esc(x.label || 'Kamera ' + (i + 1))}</option>`).join(''); }
function camUi() {
  const c = $('#cam'); if (!c) return; const m = $('#cmsg');
  if (stream && !camMsg) { if (video.parentNode !== c) { c.prepend(video, over); video.play().catch(() => {}); } m.hidden = true; m.innerHTML = ''; }
  else { video.remove(); over.remove(); m.hidden = false; m.innerHTML = `<p style="margin-inline:auto">${esc(camMsg || 'Kamerayı sınıfı tamamen görecek şekilde tutun. Görüntü kaydedilmez; yalnız cevaplar saklanır.')}</p><button data-act="cam">Kamerayı aç</button>`; }
}
async function readPhoto(file) {
  const msg = t => { const e = $('#pmsg'); if (e) e.textContent = t; }; msg('Fotoğraf okunuyor…');
  try {
    const im = new Image(); im.src = URL.createObjectURL(file); await im.decode();
    const k = Math.min(1, 3600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.src); const d = g.getImageData(0, 0, c.width, c.height), w = getWorker();
    w.postMessage({ ids: [...L.byCard.keys()] });
    const r = await new Promise(ok => { photoDone = ok; w.postMessage({ buf: d.data.buffer, w: c.width, h: c.height, full: 1, tag: 'photo' }, [d.data.buffer]); });
    if (!L) return; onRead(r, true); chips(); msg(`Fotoğrafta ${r.length} kart bulundu.`);
  } catch { msg('Fotoğraf açılamadı. JPG veya PNG deneyin.'); }
}

/* ---------- Olaylar ---------- */
const upC = f => { const c = clone(cls()); f(c); put('classes', cur.cls, c); }, upS = f => { const s = clone(data.sets[cur.set]); f(s); put('sets', cur.set, s); };
const nextCards = n => { const used = new Set(Object.values(data.classes).flatMap(c => c.students.map(s => s.card))), out = []; for (let i = 0; i < 1000 && out.length < n; i++) if (!used.has(i)) out.push(i); return out; };
function addStudents(c, lines) { const free = nextCards(lines.length); lines.slice(0, free.length).forEach((l, i) => { const m = l.match(/^(\d+)[\s.;,\t-]+(.+)$/); c.students.push({ id: uid() + i, no: m ? m[1] : '', name: (m ? m[2] : l).replace(/\s+/g, ' ').trim(), card: free[i] }); }); return free.length === lines.length; }
function parseQs(t) {
  const out = []; let q = null; const fin = () => { if (q?.text && q.opts.length > 1) { if (q.correct >= q.opts.length) q.correct = null; out.push(q); } q = null; };
  for (const raw of t.split('\n')) {
    const l = raw.trim(); let m; if (!l) continue;
    if ((m = l.match(/^([A-Da-d])\s*[).:-]\s*(.*)$/)) && q) q.opts.push(m[2]);
    else if ((m = l.match(/^(?:doğru\s+)?(?:cevap|yanıt)\s*[:=-]?\s*([A-Da-d])\b/i)) && q) { q.correct = L4.indexOf(m[1].toUpperCase()); fin(); }
    else if (q && !q.opts.length) q.text += ' ' + l; else { fin(); q = { text: l.replace(/^\d+\s*[.)-]\s*/, ''), opts: [], correct: null }; }
  }
  fin(); return out;
}
// İkinci dokunuşla onaylanan silme
const sure = (b, t) => { if (b.dataset.sure) return true; const o = b.textContent; b.dataset.sure = 1; b.textContent = t; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = o; } }, 4000); return false; };
function csv(k) {
  const c = cls(), ss = sessionsOf(cur.cls).filter(s => s.questions.length).reverse(), cell = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  const rows = k === 'ozet' ? [['No', 'Öğrenci', 'Kart', 'Sorulan', 'Yanıtlanan', 'Puanlanan', 'Doğru', 'Başarı %'], ...roster(c).map(s => { const t = stats(s.id, ss); return [s.no, s.name, s.card + 1, t.asked, t.ans, t.graded, t.ok, t.graded ? pct(t.ok, t.graded) : '']; })]
    : [['Tarih', 'Etkinlik', 'Soru no', 'Soru', 'No', 'Öğrenci', 'Cevap', 'Doğru cevap', 'Sonuç'], ...ss.flatMap(s => s.questions.flatMap((q, i) => s.roster.map(r => { const a = q.answers[r.id]; return [date(s.start), s.setName || 'Sözlü', i + 1, q.text, r.no, r.name, a == null ? '' : L4[a], q.correct == null ? '' : L4[q.correct], s.absent?.includes(r.id) ? 'Yok' : a == null ? 'Yanıtsız' : q.correct == null ? '' : a === q.correct ? 'Doğru' : 'Yanlış']; })))];
  return new Blob(['\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv' });
}
const A = {
  turn(b) { turn = +b.dataset.i; $('#demoCard').style.transform = `rotate(${-turn * 90}deg)`; document.querySelectorAll('.abc button').forEach((x, i) => x.setAttribute('aria-pressed', i === turn)); },
  newClass() { const id = uid(); put('classes', id, { name: 'Yeni sınıf', students: [] }); loaded[id] = true; cur.cls = id; go('siniflar'); setTimeout(() => $('#cname')?.select(), 60); },
  demo() {
    const id = uid(), c = { name: 'Örnek sınıf', students: [] }; addStudents(c, ['Ada Örnek', 'Baran Örnek', 'Cemre Örnek', 'Deniz Örnek', 'Elif Örnek', 'Furkan Örnek', 'Gökçe Örnek', 'Hazal Örnek', 'İlker Örnek', 'Jale Örnek', 'Kerem Örnek', 'Lale Örnek'].map((n, i) => i + 1 + ' ' + n));
    const s = uid(); put('sets', s, { name: 'Örnek sorular', questions: [{ text: '7 × 8 kaçtır?', opts: ['54', '56', '63', '48'], correct: 1 }, { text: 'Türkiye’nin başkenti neresidir?', opts: ['İstanbul', 'İzmir', 'Ankara', 'Bursa'], correct: 2 }, { text: 'Güneş bir yıldızdır.', opts: ['Doğru', 'Yanlış'], correct: 0 }] });
    loaded[id] = true; put('classes', id, c); cur.cls = id; cur.set = s; draw();
  },
  selC(b) { cur.cls = b.dataset.id; cur.stu = cur.ses = null; pref('cls', cur.cls); draw(); },
  addS() { const l = $('#bulk').value.split('\n').map(s => s.trim()).filter(Boolean); if (!l.length) return; let ok; upC(c => { ok = addStudents(c, l); }); draw(); if (!ok) $('#pdfmsg').textContent = 'Kart numaraları doldu (en çok 1000 öğrenci).'; },
  delS(b) { if (sure(b, 'Silmek için yeniden dokunun')) { upC(c => { c.students = c.students.filter(s => s.id !== b.dataset.id); }); dlg.close(); draw(); } },
  addOne() {
    const n = $('#oneName').value.trim(), no = $('#oneNo').value.trim(), [card] = nextCards(1); if (!n || card == null) { $('#oneName').focus(); return; }
    const id = uid(); upC(c => { c.students.push({ id, no, name: n, card }); }); $('#oneName').value = $('#oneNo').value = ''; draw(); cardDlg(id);
  },
  card(b) { cardDlg(b.dataset.id); },
  async cardPdf(b) {
    const c = cls(), s = c.students.find(x => x.id === b.dataset.id), per = +$('#oneSize').value, m = $('#cmsg1'); b.disabled = true; m.textContent = 'Hazırlanıyor…';
    try { await saveFile(`kart-${s.card + 1}-${ascii(s.name)}.pdf`, await makePdf(c, per, [s])); m.textContent = 'İndirildi.'; } catch { m.textContent = 'İndirme tamamlanmadı. Yeniden deneyin.'; } b.disabled = false;
  },
  async cardPng(b) {
    const c = cls(), s = c.students.find(x => x.id === b.dataset.id), m = $('#cmsg1');
    try { await document.fonts.load('800 40px Lexend').catch(() => {}); const blob = await new Promise(r => cardCanvas(s, c.name, 90).toBlob(r, 'image/png')); await saveFile(`kart-${s.card + 1}-${ascii(s.name)}.png`, blob); m.textContent = 'İndirildi.'; } catch { m.textContent = 'İndirme tamamlanmadı. Yeniden deneyin.'; }
  },
  newCard(b) { if (!sure(b, 'Eski kart geçersiz olacak. Yeniden dokunun')) return; const top = Math.max(-1, ...Object.values(data.classes).flatMap(c => c.students.map(s => s.card))) + 1, n = top < 1000 ? top : nextCards(1)[0]; if (n == null) return; upC(c => { c.students.find(s => s.id === b.dataset.id).card = n; }); draw(); cardDlg(b.dataset.id); $('#cmsg1').textContent = `Yeni kart numarası ${n + 1}. Bu kartı yeniden basın.`; },
  async backup() {
    const m = $('#bmsg'); m.textContent = 'Yedek hazırlanıyor…';
    try { for (const id of Object.keys(data.classes)) await loadSessions(id); const d = new Date(), z = n => String(n).padStart(2, '0'); await saveFile(`kare-kod-yedek-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.json`, new Blob([JSON.stringify({ app: 'kare-kod', v: 1, ...data })], { type: 'application/json' })); m.textContent = 'Yedek indirildi. Öğrenci adları içerir, güvenli bir yerde saklayın.'; } catch { m.textContent = 'Yedek indirilemedi. Yeniden deneyin.'; }
  },
  async delC(b) { if (!sure(b, 'Geri alınamaz. Silmek için yeniden dokunun')) return; const id = cur.cls; b.disabled = true; try { await loadSessions(id); } catch { b.disabled = false; b.textContent = 'Kayıtlara ulaşılamadı, sonra deneyin'; return; } for (const s of sessionsOf(id)) put('sessions', s.id, null); put('classes', id, null); cur.cls = null; draw(); },
  async pdf(b) {
    const m = $('#pdfmsg'), c = cls(), name = `kartlar-${ascii(c.name)}.pdf`;
    if (!b.dataset.ready) { b.disabled = true; m.textContent = 'Kartlar çiziliyor…'; try { pdfBlob = await makePdf(c, +$('#per').value); b.dataset.ready = 1; b.textContent = 'PDF indir'; m.textContent = `${c.students.length} kart hazır.`; } catch { m.textContent = 'Kartlar hazırlanamadı. Bağlantıyı kontrol edip yeniden deneyin.'; } b.disabled = false; return; }
    try { await saveFile(name, pdfBlob); m.textContent = 'İndirildi.'; } catch { m.textContent = 'İndirme tamamlanmadı.'; }
  },
  selS(b) { cur.set = b.dataset.id; pref('set', cur.set); draw(); },
  newSet() { const id = uid(); put('sets', id, { name: 'Yeni set', questions: [] }); cur.set = id; draw(); $('#setname').select(); },
  addQ(b) { const tf = b.dataset.n === '2'; upS(s => s.questions.push({ text: '', opts: tf ? ['Doğru', 'Yanlış'] : ['', '', '', ''], correct: null })); draw(); $(`#q${data.sets[cur.set].questions.length - 1}`).focus(); },
  qdel(b) { if (sure(b, 'Emin?')) { upS(s => s.questions.splice(+b.dataset.i, 1)); draw(); } },
  qup(b) { upS(s => { const i = +b.dataset.i, [q] = s.questions.splice(i, 1); s.questions.splice(i - 1, 0, q); }); draw(); },
  addQs() { const l = parseQs($('#qbulk').value); if (!l.length) { $('#qmsg').textContent = 'Soru bulunamadı. Şıklar “A) …” diye başlamalı.'; return; } upS(s => s.questions.push(...l)); draw(); $('#qmsg').textContent = `${l.length} soru eklendi.`; },
  delSet(b) { if (sure(b, 'Silmek için yeniden dokunun')) { put('sets', cur.set, null); cur.set = null; draw(); } },
  start(b) { const c = cls(), set = b.dataset.oral ? null : data.sets[cur.set]; open(uid(), { classId: cur.cls, className: c.name, setId: set ? cur.set : null, setName: set?.name || '', start: Date.now(), end: 0, pos: 0, absent: [], questions: [], roster: c.students.map(({ id, no, name, card }) => ({ id, no, name, card })) }); startCam(); },
  resume(b) { open(b.dataset.id, clone(data.sessions[b.dataset.id])); startCam(); },
  closeOld(b) { const s = clone(data.sessions[b.dataset.id]); s.end = Date.now(); put('sessions', b.dataset.id, s); draw(); },
  cam: startCam, reveal,
  next(b) { nextQ(!!b?.dataset.oral); draw(); cast(1); },
  nop(b) { const q = Q(), n = +b.dataset.n; L.ses.nop = n; q.opts = Array(n).fill(''); for (const k in q.answers) if (q.answers[k] >= n) delete q.answers[k]; if (q.correct >= n) q.correct = null; saveSes(1); draw(); cast(1); },
  redo() { Q().answers = {}; L.held.clear(); L.track.clear(); saveSes(); chips(); cast(); },
  finish(b) { if (sure(b, 'Bitirilsin mi?')) finish(); },
  cor(b) { const q = Q(), j = +b.dataset.j; q.correct = q.correct === j ? null : j; saveSes(1); draw(); cast(1); },
  man(b) {
    const s = L.ses.roster.find(x => x.id === b.dataset.id), off = L.ses.absent.includes(s.id);
    dlg.innerHTML = `<h2>${esc(s.name)}</h2><p>Kartı okunmuyorsa cevabını elle girin.</p><div class="row">${Q().opts.map((o, j) => `<button data-act="manset" data-id="${esc(s.id)}" data-j="${j}">${L4[j]}</button>`).join('')}<button data-act="manset" data-id="${esc(s.id)}" data-j="x">Yanıtsız</button></div><div class="row gap"><button data-act="abs" data-id="${esc(s.id)}">${off ? 'Geldi olarak işaretle' : 'Bugün yok'}</button><button class="quiet" data-act="dclose">Kapat</button></div>`; dlg.showModal();
  },
  manset(b) { const id = b.dataset.id, j = b.dataset.j; L.ses.absent = L.ses.absent.filter(x => x !== id); if (j === 'x') { delete Q().answers[id]; saveSes(); cast(); } else setAns(id, +j); dlg.close(); if (L.phase === 'shown') draw(); chips(); },
  abs(b) { const id = b.dataset.id, a = L.ses.absent; L.ses.absent = a.includes(id) ? a.filter(x => x !== id) : [...a, id]; if (L.ses.absent.includes(id)) delete Q().answers[id]; saveSes(); dlg.close(); chips(); cast(); checkAll(); },
  dclose() { dlg.close(); },
  stu(b) { cur.stu = b.dataset.id; draw(); scrollTo(0, 0); }, ses(b) { cur.ses = b.dataset.id; draw(); scrollTo(0, 0); }, back() { cur.stu = cur.ses = null; draw(); },
  fixCor(b) { const s = clone(data.sessions[cur.ses]), q = s.questions[+b.dataset.i], j = +b.dataset.j; q.correct = q.correct === j ? null : j; put('sessions', cur.ses, s); draw(); },
  delSes(b) { if (sure(b, 'Geri alınamaz. Silmek için yeniden dokunun')) { put('sessions', b.dataset.id, null); cur.ses = null; draw(); } },
  async csv(b) { try { await saveFile(`${b.dataset.k}-${ascii(cls().name)}.csv`, csv(b.dataset.k)); } catch { $('#csvmsg').textContent = 'İndirme tamamlanmadı.'; } },
  toRep(b) { cur.ses = b.dataset.id; go('raporlar'); }, home() { draw(); },
  fs() { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); }
};
function cardDlg(id) {
  const c = cls(), s = c.students.find(x => x.id === id);
  dlg.innerHTML = `<h2>${esc(s.name)}</h2><p>${esc(c.name)}${s.no ? ', no ' + esc(s.no) : ''}, kart ${s.card + 1}</p><div style="max-width:250px;margin:0 auto 16px;border:1px solid var(--line);border-radius:8px">${cardSvg(s.card)}</div>
    <label class="f">Baskı boyutu<select id="oneSize"><option value="2">Orta (13 cm)</option><option value="1">Büyük (19 cm)</option><option value="4">Küçük (10 cm)</option></select></label>
    <div class="row gap"><button class="go inv" data-act="cardPdf" data-id="${esc(id)}">PDF indir</button><button data-act="cardPng" data-id="${esc(id)}">Resim indir</button><button class="quiet" data-act="dclose">Kapat</button></div><p id="cmsg1" role="status" style="margin:10px 0"></p>
    <div class="row"><button class="quiet" data-act="newCard" data-id="${esc(id)}">Kart kayboldu: yeni kart ver</button><button class="quiet danger" data-act="delS" data-id="${esc(id)}">Öğrenciyi sil</button></div>`;
  if (!dlg.open) dlg.showModal();
}
async function restore(file) {
  const m = $('#bmsg');
  try {
    const j = JSON.parse(await file.text()); if (j.app !== 'kare-kod') throw 0; let n = 0;
    const ok = { classes: v => Array.isArray(v?.students), sets: v => Array.isArray(v?.questions), sessions: v => Array.isArray(v?.questions) && Array.isArray(v?.roster) };
    for (const c in ok) for (const [id, v] of Object.entries(j[c] || {})) if (/^[\w-]+$/.test(id) && ok[c](v) && !data[c][id]) { put(c, id, v); n++; }
    draw(); $('#bmsg').textContent = n ? `${n} kayıt geri yüklendi.` : 'Yedekteki kayıtların hepsi zaten burada.';
  } catch { m.textContent = 'Bu dosya bir Kare kod yedeği değil.'; }
}
const C = {
  restore(e) { if (e.files[0]) restore(e.files[0]); },
  pickC(e) { cur.cls = e.value; pref('cls', e.value); draw(); }, pickS(e) { cur.set = e.value || null; pref('set', cur.set); },
  cname(e) { upC(c => { c.name = e.value.trim() || 'Adsız sınıf'; }); const t = document.querySelector('.tabs [aria-pressed=true]'); if (t) t.textContent = cls().name; },
  sno(e) { upC(c => { c.students.find(s => s.id === e.dataset.id).no = e.value.trim(); }); }, sname(e) { if (e.value.trim()) upC(c => { c.students.find(s => s.id === e.dataset.id).name = e.value.trim(); }); },
  setname(e) { upS(s => { s.name = e.value.trim() || 'Adsız set'; }); const t = document.querySelector('.tabs [aria-pressed=true]'); if (t) t.textContent = data.sets[cur.set].name; },
  qtext(e) { upS(s => { s.questions[+e.dataset.i].text = e.value.trim(); }); }, qopt(e) { upS(s => { s.questions[+e.dataset.i].opts[+e.dataset.j] = e.value.trim(); }); }, qcor(e) { upS(s => { s.questions[+e.dataset.i].correct = +e.dataset.j; }); },
  auto(e) { L.auto = e.checked; pref('auto', L.auto); clearTimeout(L.timer); L.timer = 0; checkAll(); }, snd(e) { L.sound = e.checked; pref('sound', L.sound); },
  hd(e) { pref('hd', e.checked); if (stream) startCam(); }, camsel(e) { pref('cam', e.value); startCam(); }, photo(e) { if (e.files[0]) readPhoto(e.files[0]); e.value = ''; }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) A[b.dataset.act](b); });
$('#nav').addEventListener('click', e => { if (e.target.hash && e.target.hash === location.hash) draw(); });
document.addEventListener('change', e => {
  if (e.target.id === 'per' || e.target.dataset.ch === 'sname' || e.target.dataset.ch === 'sno' || e.target.dataset.ch === 'cname') { const p = document.querySelector('[data-act=pdf]'); if (p?.dataset.ready) { delete p.dataset.ready; p.textContent = 'PDF hazırla'; $('#pdfmsg').textContent = ''; } }
  C[e.target.dataset.ch]?.(e.target);
});
document.addEventListener('keydown', e => { if (e.code === 'Space' && L && view === 'etkinlik' && !dlg.open && !/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY/.test(e.target.tagName)) { e.preventDefault(); L.phase === 'open' ? reveal() : A.next(); } });

function go(v) { if (location.hash === '#' + v) route(); else location.hash = v; }
function route() { const v = location.hash.slice(1); view = V[v] ? v : 'etkinlik'; if (view === 'tahta') watchBoard(); draw(); }
function draw() {
  if (!ready) return;
  document.body.classList.toggle('full', view === 'tahta');
  document.querySelectorAll('#nav a').forEach(a => a.hash === '#' + view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const det = $('details')?.open; main.innerHTML = V[view]();
  if (L && view === 'etkinlik') { if (det) $('details').open = true; camUi(); chips(); camList(); }
}
addEventListener('hashchange', route);
// Başka cihazdaki değişiklik gelince, yazı yazılmıyorsa ekranı yenile
const remote = () => { if (!ready || L || view === 'tahta' || document.querySelector('[data-sure],[data-ready]') || main.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || $('#bulk')?.value || $('#qbulk')?.value) return; draw(); };
const later = setTimeout(() => { const b = $('#boot'); if (b) b.textContent = 'Kayıtlara henüz ulaşılamadı, deneniyor. İnternet bağlantınızı kontrol edin.'; }, 10000);
function boot() {
  if (ready) return; ready = true; clearTimeout(later);
  const h = window.claude?.hot?.data; if (h?.cur) cur = { ...cur, ...h.cur };
  const id = pref('live'), s = id && data.sessions[id]; // izin verilince sayfa yenilenir: etkinliğe kaldığı yerden dön
  if (s && !s.end && Date.now() - (s.questions.at(-1)?.at || s.start) < 36e5 && location.hash !== '#tahta') { open(id, clone(s)); return; }
  route(); if (h?.bulk && $('#bulk')) $('#bulk').value = h.bulk; if (h?.qbulk && $('#qbulk')) $('#qbulk').value = h.qbulk;
}
window.claude?.hot?.snapshot?.(() => ({ cur, bulk: $('#bulk')?.value || '', qbulk: $('#qbulk')?.value || '' }));
(async () => {
  const use = async n => { try { return await window.claude?.use?.(n) ?? null; } catch { return null; } };
  use('downloads').then(d => { dl = d; });
  db = await use('db');
  if (!db) { for (const c of ['classes', 'sets', 'sessions']) data[c] = local.all(c); Object.keys(data.classes).forEach(c => { loaded[c] = true; }); sync('Yalnız bu tarayıcıda'); warn(LOCAL); boot(); return; }
  const got = {}, on = c => snap => {
    for (const d of snap.docChanges()) { if ((c + '/' + d.doc.id) in pend || busy[c + '/' + d.doc.id]) continue; if (d.type === 'removed') delete data[c][d.doc.id]; else if (!(L && c === 'sessions' && d.doc.id === L.id)) data[c][d.doc.id] = clone(d.doc.data()); }
    if (!snap.metadata.fromCache) got[c] = 1; if (got.classes && got.sets && got.sessions) ready ? remote() : first();
  };
  // Depoya ulaşılamadığı bir sırada bu tarayıcıda kalmış kayıtları kalıcı depoya taşı
  const first = () => {
    sync('Kayıtlar açık'); for (const c of ['classes', 'sets', 'sessions']) for (const [id, v] of Object.entries(local.all(c))) if (!data[c][id]) moved.push([c, id, v]);
    boot(); if (!moved.length) return; for (const [c, id, v] of moved) put(c, id, v); draw();
    (async () => { while (Object.keys(pend).length || Object.values(busy).some(Boolean)) await new Promise(r => setTimeout(r, 300)); for (const [c, id] of moved) local.put(c, id, null); })();
  }, moved = [];
  const err = () => { sync('Bağlantı kesildi'); warn('Kayıt deposuyla bağlantı kesildi. Sayfayı yenileyin.'); const b = $('#boot'); if (b) b.textContent = 'Kayıtlara ulaşılamadı. Sayfayı yenileyin.'; };
  db.collection('classes').onSnapshot(on('classes'), err); db.collection('sets').onSnapshot(on('sets'), err);
  try { for (const d of (await db.collection('sessions').where('end', '==', 0).get()).docs) data.sessions[d.id] = clone(d.data()); got.sessions = 1; if (got.classes && got.sets && !ready) first(); } catch { err(); }
})();
}
