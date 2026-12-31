// 19F sürprizi
(() => {
  const dugme = document.getElementById("otobus"), kutu = document.getElementById("hediye");
  const soru = document.getElementById("hediyeSoru"), secim = document.getElementById("hediyeSecim"), cicekler = document.getElementById("hediyeCicek");
  const SORULAR = ["Hediyeni merak ediyor musun?", "Emin misin?"];
  const TUR = ["papatya", "dalya", "hatmi"], TON = ["mor", "menekse", "orkide", "leylak", "lavanta", "mor"];

  // Ortadaki yazıya değmeden kenarlardan içeri çiçek açtırır
  function cicekAc(bol) {
    const W = innerWidth, H = innerHeight, adim = W < 700 ? 54 : 84;
    cicekler.setAttribute("viewBox", `0 0 ${W} ${H}`);
    cicekler.replaceChildren();
    const yer = [];
    for (let y = 0; y <= H + adim; y += adim * 0.86) {
      for (let x = 0; x <= W + adim; x += adim) {
        const px = x + (Math.random() - 0.5) * adim * 0.7, py = y + (Math.random() - 0.5) * adim * 0.7;
        const dx = Math.abs(px / W - 0.5) * 2, dy = Math.abs(py / H - 0.5) * 2;
        if (bol ? dy > 0.5 || dx > 1.02 : dy > 0.86) yer.push([px, py, Math.min(1 - dy, 1)]);
      }
    }
    yer.sort((a, b) => b[2] - a[2]).forEach(([x, y, ic]) => {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "acan");
      g.style.cssText = `transform-origin:${x}px ${y}px;animation-delay:${(bol ? ic * 2600 : 0) + Math.random() * 500}ms`;
      cicekCiz(g, x, y, adim * (0.42 + Math.random() * 0.26), { tur: TUR[Math.floor(Math.random() * 3)], ton: TON[Math.floor(Math.random() * 6)], aci: Math.random() * 90 });
      cicekler.append(g);
    });
  }

  function yaz(metin) {
    soru.textContent = metin;
    soru.classList.remove("gel");
    void soru.offsetWidth;
    soru.classList.add("gel");
  }

  function sor(i) {
    secim.replaceChildren();
    if (i === SORULAR.length) {
      kutu.classList.add("son");
      yaz("Benimle evlenir misin?\n🪻");
      soru.focus();
      cicekAc(true);
      return;
    }
    yaz(SORULAR[i]);
    const evet = document.createElement("button"), hayir = document.createElement("button");
    evet.type = hayir.type = "button";
    evet.textContent = "Evet";
    hayir.textContent = "Hayır";
    hayir.className = "hayir";
    evet.addEventListener("click", () => sor(i + 1));
    hayir.addEventListener("click", () => {
      if (hayir.className) { hayir.className = ""; hayir.textContent = "Evet"; } // Hayır kaybolur, o da Evet olur
      else sor(i + 1);
    });
    secim.append(evet, hayir);
    evet.focus({ preventScroll: true });
  }

  dugme.addEventListener("click", () => {
    kutu.classList.remove("son");
    kutu.showModal();
    document.documentElement.style.overflow = "hidden";
    cicekAc(false);
    sor(0);
  });
  kutu.addEventListener("close", () => { document.documentElement.style.overflow = ""; });
  document.getElementById("hediyeKapat").addEventListener("click", () => kutu.close());
})();
