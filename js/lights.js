/* Places the chasing marquee bulbs along the arched edge of the marquee. */
window.ABC = window.ABC || {};

ABC.lights = (function () {
  const INSET = 14;
  const SPACING = 30;

  function pointsAlongArch(width, height, radius) {
    const r = Math.max(INSET + 1, Math.min(radius, height - INSET, width / 2));
    const arcR = r - INSET;
    const side = height - INSET - r;
    const top = width - 2 * r;
    const arc = Math.PI / 2 * arcR;
    const segments = [side, arc, top, arc, side];
    const total = segments.reduce(function (s, v) { return s + v; }, 0);
    const count = Math.max(8, Math.round(total / SPACING));
    const points = [];

    for (let i = 0; i <= count; i++) {
      let d = (i / count) * total;
      let x;
      let y;
      if (d <= side) {
        x = INSET; y = height - INSET - d;
      } else if ((d -= side) <= arc) {
        const a = Math.PI + (d / arc) * Math.PI / 2;
        x = r + arcR * Math.cos(a); y = r + arcR * Math.sin(a);
      } else if ((d -= arc) <= top) {
        x = r + d; y = INSET;
      } else if ((d -= top) <= arc) {
        const a = 1.5 * Math.PI + (d / arc) * Math.PI / 2;
        x = width - r + arcR * Math.cos(a); y = r + arcR * Math.sin(a);
      } else {
        d -= arc;
        x = width - INSET; y = r + d;
      }
      points.push({ x: x, y: y });
    }
    return points;
  }

  function place(container, radius) {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    const frag = document.createDocumentFragment();
    pointsAlongArch(width, height, radius).forEach(function (p, i) {
      const bulb = document.createElement('span');
      bulb.className = 'bulb';
      bulb.style.left = p.x + 'px';
      bulb.style.top = p.y + 'px';
      bulb.style.setProperty('--i', i % 3);
      frag.appendChild(bulb);
    });
    container.replaceChildren(frag);
  }

  // A vertical strip of bulbs for the cabinet's side light columns.
  function column(container) {
    const height = container.clientHeight;
    if (!height) return;
    const count = Math.max(4, Math.floor(height / 30));
    const step = height / count;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('span');
      bulb.className = 'bulb';
      bulb.style.left = '50%';
      bulb.style.top = (step * (i + 0.5)) + 'px';
      bulb.style.setProperty('--i', i % 3);
      frag.appendChild(bulb);
    }
    container.replaceChildren(frag);
  }

  return { place: place, column: column };
})();
