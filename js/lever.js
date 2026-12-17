/*
 * Animated lever on the side of the cabinet. It can be clicked, pulled (dragged down) or
 * activated with the keyboard. The rod rotates towards the viewer around the pivot, which is
 * drawn as a 2D projection: visible length = cos(angle) * length.
 */
window.ABC = window.ABC || {};

(function () {
ABC.Lever = class Lever {
  constructor(root, onPull) {
    this.root = root;
    this.rod = root.querySelector('.lever-rod');
    this.knob = root.querySelector('.lever-knob');
    this.onPull = onPull;
    this.enabled = true;
    this.angle = 0;
    this.maxAngle = 130;
    this.triggerAngle = 85;
    this.animating = false;
    this.bindEvents();
    this.render();
  }

  length() {
    return parseFloat(getComputedStyle(this.root).getPropertyValue('--lever-length')) || 170;
  }

  render() {
    const rad = this.angle * Math.PI / 180;
    const proj = Math.cos(rad);
    const L = this.length();
    this.rod.style.transform = 'translateX(-50%) scaleY(' + (-proj) + ')';
    this.rod.style.zIndex = this.angle > 90 ? 4 : 1;
    const scale = 1 + 0.35 * Math.sin(rad);
    this.knob.style.transform = 'translate(-50%,-50%) translateY(' + (-proj * L) + 'px) scale(' + scale + ')';
  }

  animateTo(target, duration, easing) {
    const self = this;
    const from = this.angle;
    const t0 = performance.now();
    return new Promise(function (resolve) {
      function frame(now) {
        const p = Math.min(1, (now - t0) / duration);
        self.angle = from + (target - from) * easing(p);
        self.render();
        if (p < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  // Pull fully, fire the callback, then spring back.
  pull() {
    if (!this.enabled || this.animating) return;
    const self = this;
    this.animating = true;
    if (ABC.sound) ABC.sound.lever();
    return this.animateTo(this.maxAngle, 260 * (1 - this.angle / this.maxAngle) + 40, easeInQuad)
      .then(function () {
        if (self.onPull) self.onPull();
        return wait(90);
      })
      .then(function () { return self.release(); });
  }

  release() {
    const self = this;
    return this.animateTo(0, 700, easeOutBack).then(function () { self.animating = false; });
  }

  bindEvents() {
    const self = this;
    let startY = 0;
    let dragging = false;
    let moved = false;

    function down(e) {
      if (!self.enabled || self.animating) return;
      dragging = true;
      moved = false;
      startY = e.clientY;
      self.root.setPointerCapture(e.pointerId);
      self.root.classList.add('is-grabbed');
      if (ABC.sound) ABC.sound.unlock();
    }

    function move(e) {
      if (!dragging) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 6) moved = true;
      self.angle = Math.max(0, Math.min(self.maxAngle, dy / 150 * self.maxAngle));
      self.render();
    }

    function up() {
      if (!dragging) return;
      dragging = false;
      self.root.classList.remove('is-grabbed');
      if (!moved || self.angle >= self.triggerAngle) {
        self.pull();
      } else {
        self.animating = true;
        self.release();
      }
    }

    this.root.addEventListener('pointerdown', down);
    this.root.addEventListener('pointermove', move);
    this.root.addEventListener('pointerup', up);
    this.root.addEventListener('pointercancel', up);
    this.root.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        self.pull();
      }
    });
  }
};

function wait(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function easeInQuad(p) {
  return p * p;
}

function easeOutBack(p) {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
}
})();
