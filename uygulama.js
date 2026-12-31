const DURAKLAR = {
  ataman: { ad: "Ataman Caddesi", kod: { sehir: ["226762"], mahalle: ["226761"] }, not: "" },
  limon: {
    ad: "Limon Sokak",
    kod: { sehir: ["226771"], mahalle: ["226772"] },
    not: "Limon Sokak'ın İETT durağı yok. Süreler, yürüyerek yaklaşık 3 dakika uzaktaki Fındıklı Mahallesi durağı için.",
  },
  basibuyuk: {
    ad: "Başıbüyük Yolu",
    // 133F bu duraktan geçmez; en yakın 133F durağı Dağ Yolu.
    kod: { sehir: ["211491", "210641"], mahalle: ["211492", "210642"] },
    not: "133F buradan geçmiyor. 133F süreleri yaklaşık 150 metre ilerideki Dağ Yolu durağı için.",
  },
};
const YONLER = {
  sehir: { ad: "Kadıköy, Harem, Ataşehir", ek: "19F, 16F, 133F Acarlar" },
  mahalle: { ad: "Yeditepe Üni., Maltepe", ek: "19F, 16F, 133F Cevizli" },
};
// 16F, 19F, 133F ve F'li türevleri (16FK, 19FB, 19FK ...) ile 16YK
const BIZIM = /^(16F[A-Z]?|16YK|19F[A-Z]?|133F[A-Z]?)$/;
const TARIFE_HATLARI = ["16F", "19F", "133F", "16YK", "16FK", "19FB", "19FK"];

const $ = (id) => document.getElementById(id);
const kopru = (window.KOPRU || "").trim().replace(/\/+$/, "");
const e = (ad, sinif, metin) => {
  const n = document.createElement(ad);
  if (sinif) n.className = sinif;
  if (metin != null) n.textContent = metin;
  return n;
};
const oku = (k, v) => { try { return localStorage.getItem(k) || v; } catch { return v; } };
const yaz = (k, v) => { try { localStorage.setItem(k, v); } catch { /* özel pencere */ } };
const duzgun = (s) => s.toLocaleLowerCase("tr").replace(/(^|[\s\-/(.])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase("tr")).replace(/İett/g, "İETT");

let durak = oku("durak", "ataman"), yon = oku("yon", "sehir");
if (!DURAKLAR[durak]) durak = "ataman";
if (!YONLER[yon]) yon = "sehir";
let secili = null; // sarmaşıkta gösterilen { hat, kod }
let veri = [], istekNo = 0;

async function getir(yol, kod) {
  const r = await fetch(`${kopru}/${yol}?kod=${kod}`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
const bellek = {};
const birKez = (yol, kod) => (bellek[yol + kod] ||= getir(yol, kod).catch((h) => { delete bellek[yol + kod]; throw h; }));

function secenekler(kutu, ad, liste, seciliAnahtar, degisti) {
  for (const [k, v] of Object.entries(liste)) {
    const l = e("label"), i = e("input");
    i.type = "radio"; i.name = ad; i.value = k; i.checked = k === seciliAnahtar;
    i.addEventListener("change", () => degisti(k));
    const s = e("span", "", v.ad);
    if (v.ek) s.append(e("small", "", v.ek));
    l.append(i, s);
    kutu.append(l);
  }
}

function rozet(hat) {
  const r = e("span", "rozet");
  r.dataset.aile = hat.startsWith("133") ? "133" : hat.slice(0, 2);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "-11 -11 22 22");
  svg.setAttribute("aria-hidden", "true");
  cicekCiz(svg, 0, 0, 10, { renk: "currentColor", orta: "currentColor", yaprak: 8 });
  r.append(svg, e("b", "", hat));
  return r;
}

const varisYeri = (g) => duzgun((g.split(/\s+-\s+/).pop() || g).replace(/\s*PERONLAR.*$/, ""));

function listeCiz() {
  const ol = $("liste");
  ol.replaceChildren();
  veri.forEach((v, i) => {
    const li = e("li", i === 0 ? "ilk" : "");
    const b = e("button");
    b.type = "button";
    const su = secili && secili.hat === v.hat && secili.kod === v.kod;
    b.setAttribute("aria-pressed", String(!!su));
    b.setAttribute("aria-label", `${v.hat}, ${varisYeri(v.guzergah)} yönü, ${v.dk} dakika. Hangi durakta olduğunu göster`);
    const orta = e("span", "yer");
    orta.append(e("strong", "", varisYeri(v.guzergah)));
    const alt = [`${saat(v.dk)} civarı`, v.kod.startsWith("2106") && "Dağ Yolu durağı", v.sinyalsiz && "henüz kalkmadı veya sinyal yok"].filter(Boolean);
    orta.append(e("small", "", alt.join(", ")));
    const sure = e("span", "sure");
    if (v.dk < 1) sure.append(e("b", "simdi", "Geliyor"));
    else sure.append(e("b", "", v.dk), " dk");
    b.append(rozet(v.hat), orta, sure);
    b.addEventListener("click", () => {
      secili = { hat: v.hat, kod: v.kod };
      listeCiz();
      sarmasikCiz().then(() => { if (matchMedia("(max-width: 820px)").matches) $("sarmasikBolum").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
    });
    li.append(b);
    ol.append(li);
  });
}

async function sarmasikCiz() {
  const bolum = $("sarmasikBolum");
  if (!secili) { bolum.hidden = true; return; }
  const { hat, kod } = secili;
  try {
    const [yonler, araclar] = await Promise.all([birKez("hat", hat), getir("konum", hat)]);
    if (!secili || secili.hat !== hat || secili.kod !== kod) return;
    const y = Object.keys(yonler).find((k) => yonler[k].some((d) => d.kod === kod));
    if (!y) { bolum.hidden = true; return; }
    const dizi = yonler[y], hedef = dizi.findIndex((d) => d.kod === kod);
    const simdi = Date.now();
    const konumlu = araclar
      .filter((a) => a.yon === y && simdi - Date.parse(a.zaman.replace(" ", "T") + "+03:00") < 10 * 60e3)
      .map((a) => ({ ...a, sira: dizi.findIndex((d) => d.kod === a.durak) }))
      .filter((a) => a.sira >= 0 && a.sira <= hedef)
      .sort((a, b) => b.sira - a.sira);
    const en = konumlu[0];
    // Pencere: en yakın otobüs görünsün, ama liste uzamasın
    const bas = Math.max(0, hedef - Math.min(12, Math.max(5, en ? hedef - en.sira + 1 : 5)));
    $("sarmasikBaslik").textContent = `${hat} şu an nerede?`;
    $("sarmasikOzet").textContent = !en
      ? "Durağına doğru gelen, konumu bilinen otobüs yok."
      : en.sira === hedef ? "En yakın otobüs durağında."
      : `En yakın otobüs ${duzgun(dizi[en.sira].ad)} durağında, ${hedef - en.sira} durak kaldı.`;
    const ol = $("sarmasik");
    ol.replaceChildren();
    dizi.slice(bas, hedef + 1).forEach((d, i) => {
      const sira = bas + i, burada = konumlu.filter((a) => a.sira === sira);
      const li = e("li", sira === hedef ? "hedef" : "");
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "-20 -20 40 40");
      svg.setAttribute("aria-hidden", "true");
      cicekCiz(svg, 0, 0, sira === hedef ? 19 : burada.length ? 14 : 9, {
        renk: sira === hedef ? "#cf3f86" : burada.length ? "#6b2fa0" : "#b995e3", yaprak: sira === hedef ? 9 : 5, aci: sira * 23,
      });
      li.append(svg, e("span", "ad", duzgun(d.ad)));
      if (sira === hedef) li.append(e("span", "sen", "Senin durağın"));
      burada.forEach((a) => li.append(e("span", "oto", `Otobüs ${a.kapi}`)));
      ol.append(li);
    });
    const geride = konumlu.filter((a) => a.sira < bas).length;
    if (geride) $("sarmasikOzet").textContent += ` Daha geride ${geride} otobüs var.`;
    bolum.hidden = false;
  } catch {
    bolum.hidden = false;
    $("sarmasikBaslik").textContent = `${hat} şu an nerede?`;
    $("sarmasikOzet").textContent = "Otobüs konumları alınamadı. Varış süreleri bundan etkilenmez.";
    $("sarmasik").replaceChildren();
  }
}

function yedekGoster() {
  const y = $("yedek"), kodlar = DURAKLAR[durak].kod[yon];
  $("liste").replaceChildren();
  $("sarmasikBolum").hidden = $("duyuruBolum").hidden = true;
  y.hidden = false;
  y.replaceChildren(...kodlar.map((k) => {
    const f = e("iframe");
    f.title = k.startsWith("2106") ? "Dağ Yolu durağı, İETT varış listesi" : "İETT varış listesi";
    f.src = `https://iett.istanbul/tr/RouteStation/GetStationInfo?dcode=${k}&langid=1&t=${Date.now()}`;
    return f;
  }));
}

// İETT'nin parantez içindeki saati bazen kalkış saatidir; varış, kalan dakikadan hesaplanır
const saat = (dk = 0) => new Date(Date.now() + dk * 60e3).toLocaleTimeString("tr", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });

async function yenile() {
  const no = ++istekNo, kodlar = DURAKLAR[durak].kod[yon];
  if (!kopru) {
    yedekGoster();
    $("durum").textContent = `İETT'nin durak listesi, ${saat()} itibarıyla. Duraktan geçen bütün hatlar görünür.`;
    return;
  }
  $("yenile").disabled = true;
  try {
    const sonuc = await Promise.all(kodlar.map((k) => getir("durak", k)));
    if (no !== istekNo) return;
    veri = sonuc.flatMap((s, i) => s.varis.map((v) => ({ ...v, kod: kodlar[i] })))
      .filter((v) => BIZIM.test(v.hat)).sort((a, b) => a.dk - b.dk);
    $("yedek").hidden = true;
    $("yedek").replaceChildren();
    $("durum").textContent = veri.length ? `Son güncelleme ${saat()}. Otobüsün yerini görmek için üstüne dokun.`
      : `${saat()} itibarıyla yaklaşan 16F, 19F veya 133F yok. Aşağıdaki kalkış saatlerine bakabilirsin.`;
    if (!secili || !veri.some((v) => v.hat === secili.hat && v.kod === secili.kod)) secili = veri[0] ? { hat: veri[0].hat, kod: veri[0].kod } : null;
    listeCiz();
    const gorulen = new Set();
    const duyurular = sonuc.flatMap((s) => s.duyuru).filter((d) => BIZIM.test(d.hat) && !gorulen.has(d.hat + d.mesaj) && gorulen.add(d.hat + d.mesaj));
    $("duyurular").replaceChildren(...duyurular.map((d) => { const li = e("li"); li.append(e("b", "", d.hat), " " + d.mesaj); return li; }));
    $("duyuruBolum").hidden = !duyurular.length;
    sarmasikCiz();
  } catch {
    if (no !== istekNo) return;
    yedekGoster();
    $("durum").textContent = "Canlı veriye ulaşılamadı. Aşağıda İETT'nin kendi listesi var; 30 saniye sonra yeniden denenecek.";
  } finally {
    if (no === istekNo) $("yenile").disabled = false;
  }
}

function gunTipi() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", weekday: "short", day: "2-digit", month: "2-digit" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  if (["01-01", "04-23", "05-01", "05-19", "07-15", "08-30", "10-29"].includes(`${p.month}-${p.day}`)) return "P";
  return p.weekday === "Sun" ? "P" : p.weekday === "Sat" ? "C" : "I";
}

async function tarifeCiz() {
  const hat = $("tarifeHat").value, gun = $("tarifeGun").value, kutu = $("tarife");
  kutu.replaceChildren(e("p", "", "Saatler yükleniyor."));
  try {
    const [t, yonler] = await Promise.all([birKez("tarife", hat), birKez("hat", hat)]);
    if ($("tarifeHat").value !== hat || $("tarifeGun").value !== gun) return;
    const simdi = saat(), bugun = gun === gunTipi();
    const parca = ["G", "D"].filter((y) => t[y]?.[gun]?.length).map((y) => {
      const d = e("div"), saatler = [...new Set(t[y][gun])].sort((a, b) => sirala(a) - sirala(b));
      d.append(e("h3", "", `${duzgun(yonler[y]?.[0]?.ad || "İlk durak")} kalkışlı`));
      const ul = e("ul", "saatler");
      const kalan = bugun ? saatler.filter((s) => sirala(s) >= sirala(simdi)) : saatler;
      kalan.forEach((s, i) => ul.append(e("li", bugun && i === 0 ? "siradaki" : "", s)));
      if (!kalan.length) d.append(e("p", "", `Bugünkü son sefer ${saatler.at(-1)} saatinde kalktı.`));
      d.append(ul);
      return d;
    });
    kutu.replaceChildren(...(parca.length ? parca : [e("p", "", `${hat} için bu gün türünde planlı sefer görünmüyor.`)]));
  } catch {
    kutu.replaceChildren(e("p", "", "Kalkış saatleri alınamadı. Sayfayı yenileyip tekrar dene."));
  }
}
// Gece yarısından sonraki seferler önceki günün sonuna aittir
const sirala = (s) => { const [a, b] = s.split(":").map(Number); return (a < 4 ? a + 24 : a) * 60 + b; };

function secimDegisti() {
  yaz("durak", durak); yaz("yon", yon);
  secili = null; veri = [];
  $("durakNotu").textContent = DURAKLAR[durak].not;
  $("liste").replaceChildren();
  $("sarmasikBolum").hidden = $("duyuruBolum").hidden = true;
  $("durum").textContent = "Otobüsler aranıyor.";
  yenile();
}

secenekler($("duraklar"), "durak", DURAKLAR, durak, (k) => { durak = k; secimDegisti(); });
secenekler($("yonler"), "yon", YONLER, yon, (k) => { yon = k; secimDegisti(); });
$("yenile").addEventListener("click", yenile);
if (kopru) {
  $("tarifeBolum").hidden = false;
  $("tarifeHat").append(...TARIFE_HATLARI.map((h) => new Option(h, h)));
  $("tarifeGun").value = gunTipi();
  $("tarifeHat").addEventListener("change", tarifeCiz);
  $("tarifeGun").addEventListener("change", tarifeCiz);
  tarifeCiz();
}
secimDegisti();
setInterval(() => { if (!document.hidden) yenile(); }, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) yenile(); });
