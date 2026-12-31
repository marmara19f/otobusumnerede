// Mor salkımlar ve alttaki çiçek bahçesi burada çizilir.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const rasgele = (t) => () => ((t = (t * 16807) % 2147483647) - 1) / 2147483646;
  const el = (ad, oz = {}, ust) => {
    const e = document.createElementNS(NS, ad);
    for (const k in oz) e.setAttribute(k, oz[k]);
    if (ust) ust.append(e);
    return e;
  };

  window.cicekCiz = (ust, x, y, r, { renk = "#8b4fc9", orta = "#ffd45c", yaprak = 5, aci = 0 } = {}) => {
    const g = el("g", { transform: `translate(${x} ${y}) rotate(${aci}) scale(${r / 10})` }, ust);
    for (let i = 0; i < yaprak; i++) {
      el("ellipse", { cy: -5.6, rx: yaprak > 6 ? 2.5 : 3.7, ry: 5, fill: renk, transform: `rotate(${(360 / yaprak) * i})` }, g);
    }
    el("circle", { r: 2.7, fill: orta }, g);
    return g;
  };

  function salkim() {
    const svg = document.getElementById("salkim");
    const W = Math.max(innerWidth, 320), H = 230, r = rasgele(77);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.replaceChildren();
    const tonlar = ["#c9a4f2", "#a873e0", "#8b4fc9", "#e3cdfb", "#d777c4"];
    el("path", { d: `M0 10 Q ${W * 0.25} 30 ${W * 0.5} 10 T ${W} 12`, stroke: "#6b4a3f", "stroke-width": 7, fill: "none" }, svg);
    const adet = Math.round(W / 58);
    for (let i = 0; i <= adet; i++) {
      const x = (i / adet) * W + (r() - 0.5) * 22;
      const kenar = Math.abs(x / W - 0.5) * 2;
      const boy = 48 + kenar * 95 + r() * 40;
      const g = el("g", { class: "sallan", style: `transform-origin:${x}px 8px;animation-delay:${-r() * 7}s` }, svg);
      for (let k = 0; k < 3; k++) {
        el("ellipse", { cx: x + (k - 1) * 15, cy: 14 + r() * 8, rx: 15, ry: 6, fill: k % 2 ? "#5d8a5c" : "#477048", transform: `rotate(${(k - 1) * 32 + r() * 18} ${x} 12)` }, g);
      }
      const ton = Math.floor(r() * 3);
      for (let y = 20; y < boy; y += 6.5) {
        const o = (y - 20) / (boy - 20), en = 17 * Math.sin(Math.PI * (0.28 + o * 0.7)) + 1;
        const n = Math.max(1, Math.round(en / 4.6));
        for (let j = 0; j < n; j++) {
          const px = x + (n === 1 ? 0 : (j / (n - 1) - 0.5) * 2 * en) + (r() - 0.5) * 4;
          el("ellipse", { cx: px, cy: y + r() * 4, rx: 5.6 - o * 2, ry: 4.5 - o * 1.3, fill: tonlar[(ton + Math.floor(r() * 3)) % 5], transform: `rotate(${(r() - 0.5) * 80} ${px} ${y})` }, g);
        }
      }
    }
  }

  function bahce() {
    const svg = document.getElementById("bahce");
    const W = Math.max(innerWidth, 320), H = 190, r = rasgele(4242);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.replaceChildren();
    const cicek = [];
    for (let x = 6; x < W; x += 17) {
      const boy = 45 + r() * 105, tx = x + (r() - 0.5) * 24, ty = H - boy;
      el("path", { d: `M${x} ${H} Q ${x + (r() - 0.5) * 30} ${H - boy / 2} ${tx} ${ty}`, stroke: r() > 0.5 ? "#477048" : "#5d8a5c", "stroke-width": 2.6, fill: "none" }, svg);
      el("ellipse", { cx: x + 7, cy: H - boy * 0.4, rx: 11, ry: 4, fill: "#5d8a5c", transform: `rotate(-38 ${x} ${H - boy * 0.4})` }, svg);
      cicek.push([tx, ty, r()]);
    }
    cicek.forEach(([x, y, t]) => {
      if (t < 0.24) { // lavanta
        for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
          el("ellipse", { cx: x + s * (3.4 - i * 0.22), cy: y + 24 - i * 4.6, rx: 3.5, ry: 2.9, fill: i % 2 ? "#7a45b8" : "#a873e0" }, svg);
        }
      } else if (t < 0.5) cicekCiz(svg, x, y, 11 + t * 14, { renk: "#d9568f", yaprak: 5, aci: t * 300 });
      else if (t < 0.78) cicekCiz(svg, x, y, 13 + t * 9, { renk: "#7a35b5", yaprak: 5, aci: t * 300 });
      else cicekCiz(svg, x, y, 15 + t * 8, { renk: "#fbf6ff", yaprak: 9, aci: t * 300 });
    });
  }

  let w = 0, z;
  const ciz = () => { if (innerWidth !== w) { w = innerWidth; salkim(); bahce(); } };
  addEventListener("resize", () => { clearTimeout(z); z = setTimeout(ciz, 200); });
  ciz();
})();
