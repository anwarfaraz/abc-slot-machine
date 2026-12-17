/* Celebration confetti (canvas) and the static decorative confetti in the page background. */
window.ABC = window.ABC || {};

ABC.confetti = (function () {
  const COLORS = ['#F58220', '#FFB347', '#FFD166', '#E8A317', '#002B49', '#FFFFFF'];
  let running = false;
  let particles = [];

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function resize(canvas) {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeParticle(x, y, angle, speed) {
    return {
      x: x, y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      w: random(6, 12), h: random(10, 20),
      rot: random(0, Math.PI * 2), vr: random(-0.25, 0.25),
      wobble: random(0, Math.PI * 2), vw: random(0.05, 0.15),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      ribbon: Math.random() < 0.3,
      life: 0
    };
  }

  function burst(canvas) {
    resize(canvas);
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < 90; i++) {
      particles.push(makeParticle(0, h * 0.85, random(-Math.PI * 0.45, -Math.PI * 0.2), random(14, 24)));
      particles.push(makeParticle(w, h * 0.85, random(-Math.PI * 0.8, -Math.PI * 0.55), random(14, 24)));
    }
    for (let i = 0; i < 80; i++) {
      particles.push(makeParticle(random(0, w), random(-200, -10), Math.PI / 2, random(1, 4)));
    }
    if (!running) {
      running = true;
      requestAnimationFrame(function () { loop(canvas); });
    }
  }

  function loop(canvas) {
    const ctx = canvas.getContext('2d');
    const h = window.innerHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(function (p) { return p.y < h + 40 && p.life < 600; });

    particles.forEach(function (p) {
      p.life++;
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.32;
      p.wobble += p.vw;
      p.x += p.vx + Math.sin(p.wobble) * 1.2;
      p.y += p.vy;
      p.rot += p.vr;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.ribbon) {
        ctx.beginPath();
        ctx.moveTo(-p.w, 0);
        ctx.bezierCurveTo(-p.w / 2, -p.h / 2, p.w / 2, p.h / 2, p.w, 0);
        ctx.lineWidth = 3;
        ctx.strokeStyle = p.color;
        ctx.stroke();
      } else {
        ctx.scale(1, Math.cos(p.wobble));
        ctx.fillRect(-p.w / 2, -p.h / 4, p.w, p.h / 2);
      }
      ctx.restore();
    });

    if (particles.length) {
      requestAnimationFrame(function () { loop(canvas); });
    } else {
      running = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  // Scatter static confetti pieces around the edges of the page, like the reference design.
  function decorate(container, count) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      const curl = Math.random() < 0.3;
      piece.className = 'bg-piece' + (curl ? ' bg-piece--curl' : '');
      const edge = Math.random();
      const left = edge < 0.45 ? random(1, 16) : edge < 0.9 ? random(84, 99) : random(20, 80);
      const top = edge >= 0.9 ? random(1, 8) : random(2, 96);
      piece.style.left = left + '%';
      piece.style.top = top + '%';
      piece.style.setProperty('--rot', random(0, 360) + 'deg');
      piece.style.setProperty('--size', random(0.7, 1.4));
      piece.style.setProperty('--delay', random(0, 6) + 's');
      piece.style.color = COLORS[Math.floor(Math.random() * 5)];
      frag.appendChild(piece);
    }
    container.replaceChildren(frag);
  }

  return { burst: burst, decorate: decorate, resize: resize };
})();
