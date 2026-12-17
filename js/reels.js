/*
 * A single slot-machine reel drawn as a 3D drum (cylinder).
 * Only 7 faces are rendered; as the drum turns their labels are recycled, so any list length works.
 * `pos` is the (fractional) item index currently on the centre payline. Increasing `pos` turns the
 * drum so symbols travel downwards, like a real reel.
 */
window.ABC = window.ABC || {};

(function () {
  const FACE_ANGLE = 36;                 // degrees between neighbouring faces (10 faces around)
  const HALF_RAD = (FACE_ANGLE / 2) * Math.PI / 180;
  const FACE_OFFSETS = [-3, -2, -1, 0, 1, 2, 3];

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  ABC.Reel = class Reel {
    constructor(windowEl) {
      this.el = windowEl;
      this.drum = windowEl.querySelector('.reel-drum');
      this.items = [];
      this.index = 0;
      this.pos = 0;
      this.base = null;
      this.faces = FACE_OFFSETS.map(function (k) {
        const face = document.createElement('div');
        face.className = 'reel-item';
        const text = document.createElement('span');
        face.appendChild(text);
        this.drum.appendChild(face);
        return { k: k, el: face, text: text };
      }, this);
    }

    setItems(items) {
      this.items = items;
      if (this.index >= items.length) this.index = 0;
      this.settle();
    }

    rowHeight() {
      return this.el.clientHeight / 3;
    }

    apply() {
      const L = this.items.length;
      const radius = this.rowHeight() / (2 * Math.sin(HALF_RAD));
      const base = Math.floor(this.pos);
      const frac = this.pos - base;
      const relabel = base !== this.base;

      this.drum.style.transform = 'translateZ(' + (-radius) + 'px)';
      this.faces.forEach(function (f) {
        const deg = (f.k - frac) * FACE_ANGLE;
        f.el.style.transform = 'rotateX(' + deg + 'deg) translateZ(' + radius + 'px)';
        f.el.style.visibility = Math.abs(deg) > 95 ? 'hidden' : 'visible';
        f.el.style.setProperty('--shade', (1 - Math.cos(deg * Math.PI / 180)).toFixed(3));
        if (relabel) f.text.textContent = this.items[mod(base + f.k, L)].label;
      }, this);
      this.base = base;
    }

    markCenter() {
      const centered = Math.abs(this.pos - Math.round(this.pos)) < 0.001;
      this.faces.forEach(function (f) { f.el.classList.toggle('is-center', centered && f.k === 0); });
    }

    settle() {
      this.pos = this.index;
      this.base = null;
      this.apply();
      this.markCenter();
    }

    spin(target, opts) {
      const self = this;
      const L = this.items.length;
      const start = this.index;
      let distance = mod(target - this.index, L);
      while (distance < opts.minItems) distance += L;
      const end = start + distance;

      this.faces.forEach(function (f) { f.el.classList.remove('is-center'); });

      const windup = 140;
      const settleTime = 280;
      const overshoot = 0.28;
      const main = Math.max(400, opts.duration - windup - settleTime);
      const t0 = performance.now();
      let lastRow = Math.round(start);
      let lastPos = start;
      let lastTime = t0;

      return new Promise(function (resolve) {
        function frame(now) {
          const t = now - t0;
          let pos;
          if (t < windup) {
            pos = start - 0.2 * Math.sin((t / windup) * Math.PI / 2);
          } else if (t < windup + main) {
            const p = (t - windup) / main;
            pos = (start - 0.2) + (end + overshoot - (start - 0.2)) * (1 - Math.pow(1 - p, 3.2));
          } else if (t < windup + main + settleTime) {
            const p = (t - windup - main) / settleTime;
            pos = end + overshoot * (1 - p * p * (3 - 2 * p));
          } else {
            pos = end;
          }

          self.pos = pos;
          self.apply();

          const speed = Math.abs(pos - lastPos) / Math.max(1, now - lastTime);
          self.el.classList.toggle('is-blurred', speed > 0.012);
          lastPos = pos;
          lastTime = now;

          const row = Math.round(pos);
          if (row !== lastRow) {
            lastRow = row;
            if (opts.onTick) opts.onTick();
          }

          if (t < windup + main + settleTime) {
            requestAnimationFrame(frame);
          } else {
            self.el.classList.remove('is-blurred');
            self.index = target;
            self.settle();
            resolve(target);
          }
        }
        requestAnimationFrame(frame);
      });
    }
  };
})();
