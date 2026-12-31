// Cloudflare Worker: İETT verisini siteye taşıyan köprü.
// Tarayıcılar İETT'yi başka bir siteden doğrudan okuyamadığı için gerekli.
// Yalnızca bu sitenin durakları ve hatları için çalışır.

const DURAKLAR = new Set(["226761", "226762", "226771", "226772", "211491", "211492", "210641", "210642"]);
const IETT = "https://iett.istanbul/tr/RouteStation/";
const UCLAR = {
  "16F": ["YEDİTEPE ÜNİVERSİTESİ ALT KAPI", "HAREM PERONLAR"],
  "16FK": ["YEDİTEPE ÜNİVERSİTESİ ALT KAPI", "KOZYATAĞI METRO"],
  "16YK": ["YEDİTEPE ÜNİVERSİTESİ ALT KAPI", "YÜZBEŞEVLER"],
  "19F": ["YEDİTEPE ÜNİVERSİTESİ ALT KAPI", "KADIKÖY"],
  "19FB": ["ÜSKÜDAR CADDESİ", "BOSTANCI PERONLAR"],
  "19FK": ["YEDİTEPE ÜNİVERSİTESİ ALT KAPI", "AYRILIK ÇEŞMESİ MARMARAY"],
  "133F": ["ACARLAR SİTESİ", "CEVİZLİ PERONLAR"],
};
const AD = {
  205431: "Spor Tesisi", 205442: "Başıbüyük Mahallesi", 207171: "Başıbüyük Caddesi", 208032: "Darülaceze Müdürlüğü",
  208042: "Celal Yardımcı İlkokulu", 209902: "Yılmaz Mızrak Ortaokulu", 210212: "Kavaklar Sokak", 210482: "Başhekimlik",
  210491: "Sude Yaren Uzunçavdar", 210492: "Sude Yaren Uzunçavdar", 210641: "Dağ Yolu", 210642: "Dağ Yolu",
  211491: "Başıbüyük Yolu", 211492: "Başıbüyük Yolu", 213801: "Uhud Camii", 224312: "Menekşeci Sokak", 224322: "İETT Blokları",
  226721: "Paşabahçe Blokları", 226731: "Fındıklı Mahallesi Muhtarlığı", 226741: "Yalın Sokak", 226751: "Gazi Mustafa Kemal Caddesi",
  226761: "Ataman Caddesi", 226762: "Ataman Caddesi", 226771: "Fındıklı Mahallesi", 226772: "Fındıklı Mahallesi",
  228192: "Vicdan", 228202: "Vatan Sokak", 228241: "Fırat Sokak", 228251: "Yasemin Sokak", 228731: "Süreyyapaşa Hastanesi",
  228871: "Evren Caddesi", 260662: "Meslek Hastalıkları Hastanesi", 291761: "Nar Çiçeği Sokak", 402051: "Yeditepe Üniversitesi Alt Kapı",
};
// Bizim duraklardan hemen önceki duraklar, geliş sırasıyla
const YEDITEPE = "402051 228871 228241 228251 211491 226771 210491 226762";
const KAVAKLAR = "210212 226721 226731 224312 226741 224322 226751 226761 210492 226772 211492";
const VATAN = "228202 228192 226731 224312 226741 224322 226751 226761 210492 226772 211492";
const SIRA = {
  "16F": [YEDITEPE, VATAN], "16FK": [YEDITEPE, VATAN], "16YK": [YEDITEPE, VATAN], "19FK": [YEDITEPE, VATAN],
  "19F": [YEDITEPE, KAVAKLAR],
  "19FB": ["208042 208032 291761 213801 228871 228241 228251 211491 226771 210491 226762", KAVAKLAR],
  "133F": ["210482 260662 228731 205431 207171 205442 209902 210641 226771 210491 226762",
    "210212 226721 226731 224312 226741 224322 226751 226761 210492 226772 210642"],
};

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

export function tarifeCoz(html) {
  return [...html.matchAll(/<table class="line-table">([\s\S]*?)<\/table>/g)].map(([, tablo]) => {
    const yon = { baslik: coz((tablo.match(/routedetailstartend[^>]*>([\s\S]*?)<\/th>/) || ["", ""])[1]), I: [], C: [], P: [] };
    for (const [, satir] of tablo.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
      [...satir.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].slice(0, 3).forEach(([, h], i) => {
        const saat = coz(h);
        if (/^\d{1,2}:\d{2}/.test(saat)) yon["ICP"[i]].push(saat);
      });
    }
    return yon;
  });
}

// İETT otobüs konumunu dışarı vermediği için yer, önceki durakların varış listelerinden çıkarılır:
// otobüs bir durağı geçtiyse o durağın listesinde artık yoktur ve sıradaki otobüs çok daha geç görünür.
// dk: geliş sırasıyla her durakta bu hattın en yakın otobüsünün dakikası (yoksa null)
export function yerBul(dk) {
  const hedef = dk.length - 1;
  if (dk[hedef] == null) return null;
  let sure = dk[hedef];
  for (let i = hedef - 1; i >= 0; i--) {
    if (dk[i] == null || dk[i] > sure + 1) return { sira: i + 1, kalan: hedef - i };
    sure = Math.min(sure, dk[i]);
  }
  return { sira: 0, kalan: null };
}

const bekleyen = new Map();
async function durakGetir(kod) {
  const k = bekleyen.get(kod);
  if (k && Date.now() - k.an < 20000) return k.is;
  const is = (async () => {
    const r = await fetch(`${IETT}GetStationInfo?dcode=${kod}&langid=1`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`durak: ${r.status}`);
    const html = await r.text();
    // Arıza varken boş liste değil hata dönsün: "otobüs yok" sanılmasın
    if (!html.includes("line-list")) throw new Error("durak: beklenmeyen yanıt");
    if (/live-data-unavailable|şu anda alınamıyor/.test(html)) throw new Error("durak: İETT canlı bilgisi kapalı");
    return durakCoz(html);
  })();
  bekleyen.set(kod, { is, an: Date.now() });
  is.catch(() => bekleyen.delete(kod));
  return is;
}

const YOLLAR = {
  "/durak": [20, durakGetir],
  "/konum": [20, async (hat, durak) => {
    const dizi = SIRA[hat].map((d) => d.split(" ")).find((d) => d.includes(durak));
    if (!dizi) throw new Error("Bu hat bu duraktan geçmiyor");
    const son = dizi.indexOf(durak), pencere = dizi.slice(Math.max(0, son - 7), son + 1);
    const listeler = await Promise.all(pencere.map(durakGetir));
    const dk = listeler.map((l) => {
      const v = l.varis.filter((x) => x.hat === hat).map((x) => x.dk);
      return v.length ? Math.min(...v) : null;
    });
    return { duraklar: pencere.map((k) => ({ kod: k, ad: AD[k] })), ilkDurak: pencere[0] === "402051", yer: yerBul(dk) };
  }],
  "/tarife": [21600, async (hat) => {
    const [bas, son] = UCLAR[hat];
    const r = await fetch(`${IETT}GetScheduledDepartureTimes`, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      body: new URLSearchParams({ rstart: bas, rend: son, timeschule: "", freq: "", lngid: "1", hCode: hat }),
    });
    if (!r.ok) throw new Error(`tarife: ${r.status}`);
    return tarifeCoz(await r.text());
  }],
};

// Cloudflare önbelleği çalışmazsa diye bellekte de tutulur
const bellek = new Map();

export default {
  async fetch(istek, _env, ctx) {
    const cors = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json; charset=utf-8" };
    const url = new URL(istek.url);
    const yol = YOLLAR[url.pathname];
    const kod = url.searchParams.get("kod") || "", durak = url.searchParams.get("durak") || "";
    const gecerli = url.pathname === "/durak" ? DURAKLAR.has(kod) : Object.hasOwn(UCLAR, kod) && (url.pathname !== "/konum" || DURAKLAR.has(durak));
    if (istek.method !== "GET" || !yol || !gecerli) {
      return new Response(JSON.stringify({ hata: "Geçersiz istek" }), { status: 400, headers: cors });
    }
    const [sure, getir] = yol;
    const anahtar = new Request(`${url.origin}${url.pathname}?kod=${kod}&durak=${durak}`);
    const kayitli = await caches.default.match(anahtar);
    if (kayitli) return kayitli;
    const anahtarMetni = url.pathname + kod + durak;
    const eski = bellek.get(anahtarMetni);
    try {
      const govde = eski && Date.now() - eski.an < sure * 1000 ? eski.govde : JSON.stringify(await getir(kod, durak));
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
