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
  sehir: { ad: "Kadıköy, Harem, Ataşehir" },
  mahalle: { ad: "Yeditepe Üni., Maltepe" },
};
// 16F, 19F, 133F ve F'li türevleri (16FK, 19FB, 19FK ...) ile 16YK
const BIZIM = /^(16F[A-Z]?|16YK|19F[A-Z]?|133F[A-Z]?)$/;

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

const NS = "http://www.w3.org/2000/svg";
const AILE = { 19: { tur: "dalya", ton: "mor" }, 16: { tur: "papatya", ton: "orkide" }, 133: { tur: "papatya", ton: "lavanta" } };
function resim(secenek) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "-10.5 -10.5 21 21");
  svg.setAttribute("aria-hidden", "true");
  cicekCiz(svg, 0, 0, 10, secenek);
  return svg;
}
// İçinde yalnızca hat numarası yazan çiçek
function hatCicegi(hat) {
  const k = e("span", "cicek");
  k.append(resim({ ...AILE[hat.startsWith("133") ? 133 : hat.slice(0, 2)], gobek: 5, gobekRengi: "#ffffff" }), e("b", hat.length > 3 ? "uzun" : "", hat));
  return k;
}

let yeniSecim = true;
function listeCiz() {
  const ol = $("liste");
  ol.classList.toggle("acil", yeniSecim);
  yeniSecim = false;
  const goster = veri.slice(0, 7);
  ol.replaceChildren(...goster.map((v, i) => {
    const li = e("li", v.sinyalsiz ? "soluk" : ""), b = e("button");
    li.style.setProperty("--i", i);
    b.type = "button";
    b.setAttribute("aria-pressed", String(!!secili && secili.hat === v.hat && secili.kod === v.kod));
    b.setAttribute("aria-label", `${v.hat}, ${v.dk < 1 ? "geliyor" : v.dk + " dakika"}${v.sinyalsiz ? ", henüz kalkmadı ya da sinyali yok" : ""}. Nerede olduğunu göster`);
    b.append(hatCicegi(v.hat), e("span", "dk", v.dk < 1 ? "Geliyor" : `${v.dk} dk`));
    b.addEventListener("click", () => {
      secili = { hat: v.hat, kod: v.kod };
      [...ol.querySelectorAll("button")].forEach((d, j) => d.setAttribute("aria-pressed", String(goster[j].hat === v.hat && goster[j].kod === v.kod)));
      yolCiz().then(() => $("yolBolum").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
    });
    li.append(b);
    return li;
  }));
  $("aciklama").hidden = !goster.some((v) => v.sinyalsiz);
}

async function yolCiz() {
  const bolum = $("yolBolum");
  if (!secili) { bolum.hidden = true; return; }
  const { hat, kod } = secili;
  try {
    const { duraklar, ilkDurak, yer } = await getir("konum", `${hat}&durak=${kod}`);
    if (!secili || secili.hat !== hat || secili.kod !== kod) return;
    const hedef = duraklar.length - 1;
    $("yolBaslik").textContent = !yer ? `${hat} görünmüyor`
      : yer.kalan == null ? (ilkDurak ? `${hat} henüz kalkmadı` : `${hat} biraz uzakta`)
      : yer.sira === hedef ? `${hat} durağına geliyor` : `${hat} için ${yer.kalan} durak kaldı`;
    $("yolOzet").textContent = !yer ? "Şu an durağına doğru gelen otobüs yok."
      : yer.kalan == null ? (ilkDurak ? "En yakın otobüs ilk durakta bekliyor görünüyor." : `En yakın otobüs ${duraklar[0].ad} durağına bile gelmedi.`)
      : yer.sira === hedef ? "Durağa çık, az kaldı." : `En yakın otobüs şimdi ${duraklar[yer.sira].ad} durağına geliyor.`;
    $("yol").replaceChildren(...duraklar.map((d, i) => {
      const burada = yer && yer.sira === i && (yer.kalan != null || ilkDurak);
      const li = e("li", [i === hedef && "hedef", burada && "burada"].filter(Boolean).join(" "));
      const n = e("span", "nokta");
      n.append(burada ? hatCicegi(hat) : resim(i === hedef ? { tur: "hatmi", ton: "menekse" } : { tur: ["papatya", "hatmi", "dalya"][i % 3], ton: "leylak", aci: i * 23 }));
      li.append(n, e("span", "", i === hedef ? `${d.ad} (sen)` : d.ad));
      return li;
    }));
    bolum.hidden = false;
  } catch {
    bolum.hidden = true;
  }
}

function yedekGoster() {
  const y = $("yedek"), kodlar = DURAKLAR[durak].kod[yon];
  $("liste").replaceChildren();
  $("yolBolum").hidden = $("duyuruBolum").hidden = $("aciklama").hidden = true;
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
  try {
    const sonuc = await Promise.all(kodlar.map((k) => getir("durak", k)));
    if (no !== istekNo) return;
    veri = sonuc.flatMap((s, i) => s.varis.map((v) => ({ ...v, kod: kodlar[i] })))
      .filter((v) => BIZIM.test(v.hat)).sort((a, b) => a.dk - b.dk);
    $("yedek").hidden = true;
    $("yedek").replaceChildren();
    $("durum").textContent = veri.length ? `Çiçeğe dokun, nerede olduğunu gör (${saat()})`
      : `${saat()} itibarıyla yaklaşan 16F, 19F veya 133F yok.`;
    if (!secili || !veri.some((v) => v.hat === secili.hat && v.kod === secili.kod)) secili = veri[0] ? { hat: veri[0].hat, kod: veri[0].kod } : null;
    listeCiz();
    const gorulen = new Set();
    const duyurular = sonuc.flatMap((s) => s.duyuru).filter((d) => BIZIM.test(d.hat) && !gorulen.has(d.hat + d.mesaj) && gorulen.add(d.hat + d.mesaj));
    $("duyurular").replaceChildren(...duyurular.map((d) => { const li = e("li"); li.append(e("b", "", d.hat), " " + d.mesaj); return li; }));
    $("duyuruBaslik").textContent = `Duyurular (${duyurular.length})`;
    $("duyuruBolum").hidden = !duyurular.length;
    yolCiz();
  } catch {
    if (no !== istekNo) return;
    yedekGoster();
    $("durum").textContent = "Canlı veriye ulaşılamadı. Aşağıda İETT'nin kendi listesi var; 30 saniye sonra yeniden denenecek.";
  }
}

function secimDegisti() {
  yaz("durak", durak); yaz("yon", yon);
  secili = null; veri = []; yeniSecim = true;
  $("durakNotu").textContent = DURAKLAR[durak].not;
  $("liste").replaceChildren();
  $("yolBolum").hidden = $("duyuruBolum").hidden = true;
  $("durum").textContent = "Otobüsler aranıyor.";
  yenile();
}

secenekler($("duraklar"), "durak", DURAKLAR, durak, (k) => { durak = k; secimDegisti(); });
secenekler($("yonler"), "yon", YONLER, yon, (k) => { yon = k; secimDegisti(); });
secimDegisti();
setInterval(() => { if (!document.hidden) yenile(); }, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) yenile(); });
