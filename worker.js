// Cloudflare Worker: İETT verisini siteye taşıyan köprü.
// Tarayıcılar İETT'yi başka bir siteden doğrudan okuyamadığı için gerekli.
// Yalnızca bu sitenin durakları ve hatları için çalışır.

const DURAKLAR = new Set(["226761", "226762", "226771", "226772", "211491", "211492", "210641", "210642"]);
const HAT = /^(16F[A-Z]?|16YK|19F[A-Z]?|133F[A-Z]?)$/;
const API = "https://api.ibb.gov.tr/iett/";

const coz = (s) =>
  s.replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").trim();

export function durakCoz(html) {
  const varis = [];
  const satir = /<span>([^<]+)<\/span>\s*<p>([\s\S]*?)<b>([\s\S]*?)<\/b>/g;
  for (const m of html.matchAll(satir)) {
    const sure = coz(m[3]);
    const dk = sure.match(/(\d+)\s*dk/i);
    if (!dk) continue;
    varis.push({
      hat: coz(m[1]),
      guzergah: coz(m[2]),
      saat: (sure.match(/\d{1,2}:\d{2}/) || [""])[0],
      dk: +dk[1],
      // İETT'nin "B" işareti: henüz sefere başlamamış ya da sinyali olmayan araç
      sinyalsiz: /B/.test(sure),
    });
  }
  const duyuru = [];
  const kutu = html.match(/duyuru-scroll'?"?>([\s\S]*?)<\/div>/);
  if (kutu) {
    for (const m of kutu[1].matchAll(/<p>\s*<b>([^<]+)<\/b>\s*:?([\s\S]*?)<\/p>/g)) {
      duyuru.push({ hat: coz(m[1]), mesaj: coz(m[2]) });
    }
  }
  return { varis, duyuru };
}

export function hatCoz(xml) {
  const yonler = {};
  const al = (t, k) => coz((t.match(new RegExp(`<${k}>([\\s\\S]*?)</${k}>`)) || ["", ""])[1]);
  for (const m of xml.matchAll(/<Table[^>]*>([\s\S]*?)<\/Table>/g)) {
    (yonler[al(m[1], "YON")] ||= []).push({ sira: +al(m[1], "SIRANO"), kod: al(m[1], "DURAKKODU"), ad: al(m[1], "DURAKADI") });
  }
  for (const y in yonler) yonler[y].sort((a, b) => a.sira - b.sira);
  return yonler;
}

const jsonSonuc = (xml) => {
  const m = xml.match(/Result>(\[[\s\S]*\])<\//);
  return m ? JSON.parse(m[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")) : [];
};

async function soap(yol, metot, govde) {
  const r = await fetch(API + yol, {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "text/xml; charset=utf-8", SOAPAction: `"http://tempuri.org/${metot}"` },
    body: `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><${metot} xmlns="http://tempuri.org/">${govde}</${metot}></soap:Body></soap:Envelope>`,
  });
  if (!r.ok) throw new Error(`${metot}: ${r.status}`);
  return r.text();
}

// Konum servisi saatte 100 istekle sınırlı. 3 ana hat x 120 sn = saatte en çok 90 istek.
const YOLLAR = {
  "/durak": [20, async (kod) => {
    const r = await fetch(`https://iett.istanbul/tr/RouteStation/GetStationInfo?dcode=${kod}&langid=1`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`durak: ${r.status}`);
    const html = await r.text();
    // Arıza varken boş liste değil hata dönsün: "otobüs yok" sanılmasın
    if (!html.includes("line-list")) throw new Error("durak: beklenmeyen yanıt");
    if (/live-data-unavailable|şu anda alınamıyor/.test(html)) throw new Error("durak: İETT canlı bilgisi kapalı");
    return durakCoz(html);
  }],
  "/konum": [120, async (hat) =>
    jsonSonuc(await soap("FiloDurum/SeferGerceklesme.asmx", "GetHatOtoKonum_json", `<HatKodu>${hat}</HatKodu>`))
      .map((o) => ({ kapi: o.kapino, yon: (o.guzergahkodu || "").split("_")[1], durak: o.yakinDurakKodu, zaman: o.son_konum_zamani }))],
  "/hat": [86400, async (hat) => hatCoz(await soap("ibb/ibb.asmx", "DurakDetay_GYY_wYonAdi", `<hat_kodu>${hat}</hat_kodu>`))],
  "/tarife": [21600, async (hat) => {
    const t = {};
    for (const s of jsonSonuc(await soap("UlasimAnaVeri/PlanlananSeferSaati.asmx", "GetPlanlananSeferSaati_json", `<HatKodu>${hat}</HatKodu>`))) {
      ((t[s.SYON] ||= {})[s.SGUNTIPI] ||= []).push(s.DT);
    }
    return t;
  }],
};

// Cloudflare önbelleği çalışmazsa diye bellekte de tutulur
const bellek = new Map();

export default {
  async fetch(istek, _env, ctx) {
    const cors = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json; charset=utf-8" };
    const url = new URL(istek.url);
    const yol = YOLLAR[url.pathname];
    const kod = url.searchParams.get("kod") || "";
    const gecerli = url.pathname === "/durak" ? DURAKLAR.has(kod) : HAT.test(kod);
    if (istek.method !== "GET" || !yol || !gecerli) {
      return new Response(JSON.stringify({ hata: "Geçersiz istek" }), { status: 400, headers: cors });
    }
    const [sure, getir] = yol;
    const anahtar = new Request(`${url.origin}${url.pathname}?kod=${kod}`);
    const kayitli = await caches.default.match(anahtar);
    if (kayitli) return kayitli;
    const anahtarMetni = url.pathname + kod;
    const eski = bellek.get(anahtarMetni);
    try {
      const govde = eski && Date.now() - eski.an < sure * 1000 ? eski.govde : JSON.stringify(await getir(kod));
      if (govde !== eski?.govde) bellek.set(anahtarMetni, { govde, an: Date.now() });
      const yanit = new Response(govde, {
        headers: { ...cors, "Cache-Control": `public, max-age=${sure}` },
      });
      ctx.waitUntil(caches.default.put(anahtar, yanit.clone()));
      return yanit;
    } catch (e) {
      return new Response(JSON.stringify({ hata: "İETT yanıt vermedi", ayrinti: String(e.message) }), { status: 502, headers: cors });
    }
  },
};
