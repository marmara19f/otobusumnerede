# Otobüsüm nerede?

Maltepe Fındıklı'da Ataman Caddesi, Limon Sokak ve Başıbüyük Yolu için 16F, 19F, 133F ve türevlerinin (16FK, 16YK, 19FB, 19FK) canlı varış süreleri.

## 1. Siteyi yayınla (GitHub Pages)

1. GitHub'da yeni, **Public** bir depo aç.
2. **Add file > Upload files** ile bu klasörün içindeki her şeyi yükle (`fonts` ve `kopru` klasörleri dahil), **Commit changes** de.
3. **Settings > Pages** bölümünde Branch olarak `main` ve `/ (root)` seç, **Save** de.
4. Birkaç dakika sonra site `https://KULLANICIADIN.github.io/DEPOADI/` adresinde açılır.

Bu haliyle site, varış sürelerini İETT'nin kendi listesiyle gösterir.

## 2. Köprüyü kur (Cloudflare Worker, ücretsiz)

Çiçekli liste, otobüsün hangi durakta olduğu ve duyurular için gerekir. İETT başka sitelerin tarayıcıdan veri okumasına izin vermediğinden veriyi bu küçük köprü taşır.

1. https://dash.cloudflare.com adresinde hesap aç, **Workers** bölümünde yeni bir Worker oluştur.
2. Kod düzenleyicideki her şeyi sil, `kopru/worker.js` dosyasının içeriğini yapıştır ve **Deploy** de.
3. Tarayıcıda `https://WORKER-ADRESIN/durak?kod=226762` adresini aç. `varis` ile başlayan bir liste görmelisin.
4. Depodaki `ayar.js` dosyasında tırnakların arasına Worker adresini yaz:
   `window.KOPRU = "https://otobusum.kullaniciadi.workers.dev";`

## Duraklar

| Sitedeki ad | Kadıköy, Harem, Acarlar yönü | Yeditepe Üni., Cevizli yönü |
|---|---|---|
| Ataman Caddesi | 226762 | 226761 |
| Limon Sokak (Fındıklı Mahallesi durağı) | 226771 | 226772 |
| Başıbüyük Yolu | 211491 | 211492 |
| Dağ Yolu (yalnızca 133F) | 210641 | 210642 |

Kaynak: İETT. Süreler tahminidir. Otobüsün yeri, önceki durakların varış sürelerinden hesaplanır. Site İETT'ye ait değildir.
Fontlar: Yeseva One ve Albert Sans (SIL Open Font License).
