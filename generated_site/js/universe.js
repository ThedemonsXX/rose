export class Universe {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.stars = [];
    this.shooting = [];
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    this.time = 0;
    this.resize();
    this.bind();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.7);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = this.w < 700 ? 950 : 1800;
    this.stars = Array.from({ length: count }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        r: .25 + depth * 1.45,
        a: .18 + Math.random() * .72,
        speed: .15 + depth * .65,
        phase: Math.random() * Math.PI * 2,
        hue: 250 + Math.random() * 70
      };
    });
  }

  bind() {
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("pointermove", (event) => {
      this.pointer.tx = (event.clientX / this.w - .5) * 2;
      this.pointer.ty = (event.clientY / this.h - .5) * 2;
    }, { passive: true });
  }

  nebula() {
    const ctx = this.ctx;
    const t = this.time * .00008;
    const clouds = [
      [this.w * (.31 + Math.sin(t) * .018), this.h * (.38 + Math.cos(t * .7) * .025), this.w * .38, "#8f2e78"],
      [this.w * (.72 + Math.cos(t * .8) * .02), this.h * (.58 + Math.sin(t * .6) * .018), this.w * .33, "#553a92"],
      [this.w * (.18 + Math.sin(t * .5) * .025), this.h * (.68 + Math.cos(t * .4) * .02), this.w * .28, "#7a2559"],
      [this.w * (.58 + Math.cos(t * .45) * .018), this.h * (.16 + Math.sin(t * .35) * .015), this.w * .24, "#34255f"]
    ];
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const [x, y, radius, color] of clouds) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, color + "26");
      g.addColorStop(.38, color + "18");
      g.addColorStop(1, color + "00");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.w, this.h);
    }
    ctx.restore();
  }

  shootingStars(dt) {
    if (Math.random() < dt * .000055) {
      this.shooting.push({
        x: Math.random() * this.w,
        y: -20,
        vx: 4 + Math.random() * 5,
        vy: 7 + Math.random() * 7,
        life: 1
      });
    }
    for (const s of this.shooting) {
      s.x -= s.vx;
      s.y += s.vy;
      s.life -= dt * .0008;
    }
    this.shooting = this.shooting.filter(s => s.life > 0 && s.y < this.h * .75);
  }

  render(dt) {
    this.time += dt;
    this.pointer.x += (this.pointer.tx - this.pointer.x) * .025;
    this.pointer.y += (this.pointer.ty - this.pointer.y) * .025;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    const base = ctx.createLinearGradient(0, 0, 0, this.h);
    base.addColorStop(0, "#080513");
    base.addColorStop(.48, "#0b0714");
    base.addColorStop(1, "#150713");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, this.w, this.h);
    this.nebula();

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const star of this.stars) {
      star.phase += dt * .00025 * star.speed;
      const drift = this.time * .000004 * star.speed;
      const x = (star.x + this.pointer.x * star.r * -2 + this.w + drift * this.w) % this.w;
      const y = star.y + this.pointer.y * star.r * -1.3 + Math.sin(star.phase) * .12;
      const alpha = star.a * (.72 + Math.sin(star.phase * 2.1) * .28);
      ctx.beginPath();
      ctx.fillStyle = `hsla(${star.hue}, 70%, 88%, ${alpha})`;
      ctx.arc(x, y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    this.shootingStars(dt);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const s of this.shooting) {
      const g = ctx.createLinearGradient(s.x, s.y, s.x + 120, s.y - 70);
      g.addColorStop(0, `rgba(255,220,240,${s.life})`);
      g.addColorStop(1, "rgba(255,220,240,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + 120, s.y - 70);
      ctx.stroke();
    }
    ctx.restore();
  }
}
