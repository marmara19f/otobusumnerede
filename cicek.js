// Bütün çiçekler, düşen yapraklar burada çizilir.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const rasgele = (t) => () => ((t = (t * 16807) % 2147483647) - 1) / 2147483646;
  const el = (ad, oz = {}, ust) => {
    const n = document.createElementNS(NS, ad);
    for (const k in oz) n.setAttribute(k, oz[k]);
    if (ust) ust.append(n);
    return n;
  };
  // dıştan içe üç taç tonu ve göbek
  const TON = {
    mor: ["#5b1fa8", "#7a35cc", "#9d5fe6", "#f0dcff"],
    menekse: ["#43148a", "#5f22b3", "#8344d6", "#e2c4ff"],
    orkide: ["#a03cc4", "#c062dd", "#dc94ef", "#fff0ff"],
    lavanta: ["#8a74e0", "#a992f0", "#cdbdfb", "#5b1fa8"],
    leylak: ["#b38aec", "#cdadf7", "#e5d2ff", "#6b2ab8"],
    kar: ["#d9c4f7", "#f4ebff", "#ffffff", "#9d5fe6"],
  };
  const tac = (g, n, boy, en, renk, kay = 0) => {
    for (let i = 0; i < n; i++) {
      el("path", { d: `M0 0C${-en} ${-boy * 0.3} ${-en} ${-boy} 0 ${-boy}C${en} ${-boy} ${en} ${-boy * 0.3} 0 0Z`, fill: renk, transform: `rotate(${(360 / n) * i + kay})` }, g);
    }
  };
  // tur: papatya, dalya, hatmi. gobek: ortadaki dairenin yarıçapı
  window.cicekCiz = (ust, x, y, r, { tur = "papatya", ton = "mor", aci = 0, gobek = 2.6, gobekRengi } = {}) => {
    const [a, b, c, o] = TON[ton];
    const g = el("g", { transform: `translate(${x} ${y}) rotate(${aci}) scale(${r / 10})` }, ust);
    const p = el("g", { class: "tac" }, g);
    if (tur === "papatya") { tac(p, 12, 10, 2.5, a, 15); tac(p, 12, 9.4, 2.2, b); }
    else if (tur === "dalya") { tac(p, 12, 10, 3, a); tac(p, 12, 8.4, 2.6, b, 15); tac(p, 10, 6.6, 2.4, c); }
    else {
      tac(p, 5, 10, 7.4, a); tac(p, 5, 8.6, 5.6, b);
      for (let i = 0; i < 5; i++) el("path", { d: "M0-2L-1-6.4M0-2V-7.2M0-2L1-6.4", stroke: a, "stroke-width": 0.45, "stroke-linecap": "round", transform: `rotate(${72 * i})` }, p);
    }
    el("circle", { r: gobek, fill: gobekRengi || o }, g);
    if (gobek < 3) for (let i = 0; i < 7; i++) el("circle", { r: 0.32, cx: 1.6 * Math.cos(i * 0.9), cy: 1.6 * Math.sin(i * 0.9), fill: "#fff", opacity: 0.7 }, g);
    return g;
  };

  const TURLER = ["papatya", "dalya", "hatmi"], TONLAR = ["mor", "menekse", "orkide", "lavanta", "leylak", "leylak", "kar"];
  const sec = (r, d) => d[Math.floor(r() * d.length)];

  function tepe() {
    const svg = document.getElementById("tepe"), W = Math.max(innerWidth, 320) * (innerWidth <= 700 ? 1.6 : 1), r = rasgele(31);
    svg.setAttribute("viewBox", `0 0 ${W} 170`); // telefonda çiçekler küçülür, başlığa taşmaz
    svg.replaceChildren();
    // yapraklar, sonra köşelerde büyüyen çiçek çelengi
    const nokta = [];
    for (let x = -10; x < W + 20; x += 34) {
      const kenar = Math.pow(Math.abs(x / W - 0.5) * 2, 2.2);
      for (let k = 0; k <= Math.round(kenar * 2.6); k++) nokta.push([x + (r() - 0.5) * 24, 6 + k * 38 + r() * 16, 17 + r() * 13 + kenar * 6]);
    }
    nokta.forEach(([x, y, b]) => { for (let i = 0; i < 3; i++) el("path", { d: `M0 0C-9 ${b * 0.5} -7 ${b * 1.3} 0 ${b * 1.75}C7 ${b * 1.3} 9 ${b * 0.5} 0 0Z`, fill: i % 2 ? "#7fae90" : "#5f9276", transform: `translate(${x} ${y}) rotate(${(r() - 0.5) * 150})` }, svg); });
    nokta.sort((a, b) => a[2] - b[2]).forEach(([x, y, b]) => {
      const g = el("g", { class: "salla", style: `transform-origin:${x}px ${y - 20}px;animation-delay:${-r() * 5}s` }, svg);
      cicekCiz(g, x, y, b, { tur: sec(r, TURLER), ton: sec(r, TONLAR), aci: r() * 90 });
    });
  }

  function bahce() {
    const svg = document.getElementById("bahce"), W = Math.max(innerWidth, 320) * (innerWidth <= 700 ? 1.25 : 1), H = 300, r = rasgele(909);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.replaceChildren();
    const sira = [];
    for (const [adim, alt, ust, b1, b2] of [[40, 170, 270, 20, 32], [46, 90, 170, 26, 40], [54, 25, 85, 30, 46]]) {
      for (let x = -10; x < W + 30; x += adim) sira.push([x + (r() - 0.5) * 26, H - alt - r() * (ust - alt), b1 + r() * (b2 - b1)]);
    }
    for (const [x, y, b] of sira) {
      const g = el("g", { class: "salla", style: `transform-origin:${x}px ${H}px;animation-delay:${-r() * 5}s` }, svg);
      el("path", { d: `M${x + (r() - 0.5) * 24} ${H + 8}Q${x + (r() - 0.5) * 40} ${(H + y) / 2} ${x} ${y}`, stroke: "#5f9276", "stroke-width": 5, fill: "none" }, g);
      for (const s of [-1, 1]) el("path", { d: "M0 0C-9 -12 -8 -32 0 -42C8 -32 9 -12 0 0Z", fill: s > 0 ? "#7fae90" : "#9cc4a8", transform: `translate(${x} ${Math.min(H, y + b + 34)}) rotate(${s * (38 + r() * 24)})` }, g);
      if (r() < 0.17) { // lale
        const t = TON[sec(r, ["mor", "orkide", "lavanta", "leylak"])], k = b / 24;
        el("path", { d: "M-17-16C-21 8-12 20 0 20S21 8 17-16L8-4L0-20L-8-4Z", fill: t[0], transform: `translate(${x} ${y}) scale(${k})` }, g);
        el("path", { d: "M0-20C-11-4-9 20 0 20S11-4 0-20Z", fill: t[1], transform: `translate(${x} ${y}) scale(${k})` }, g);
      } else cicekCiz(g, x, y, b, { tur: sec(r, TURLER), ton: sec(r, TONLAR), aci: r() * 90 });
    }
  }

  function havada() {
    const kutu = document.getElementById("havada"), r = rasgele(5);
    const renk = ["#b38aec", "#dc94ef", "#aba4f5"];
    for (let i = 0; i < 7; i++) {
      const y = document.createElement("i");
      y.className = "yaprak";
      y.style.cssText = `left:${6 + r() * 88}%;background:${renk[i % 3]};--b:${8 + r() * 6}px;animation-duration:${17 + r() * 12}s;animation-delay:${-r() * 28}s`;
      kutu.append(y);
    }
  }

  let w = 0, z;
  const ciz = () => { if (innerWidth !== w) { w = innerWidth; tepe(); bahce(); } };
  addEventListener("resize", () => { clearTimeout(z); z = setTimeout(ciz, 200); });
  ciz();
  havada();
})();
