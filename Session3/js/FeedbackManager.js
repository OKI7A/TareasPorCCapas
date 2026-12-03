export class FeedbackManager {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;

    this.layers = {
      layer1_squashTint: true,
      layer2_hitstop: true,
      layer3_screenEffects: true,
      layer4_audio: true,
      layer5_particlesHud: true
    };

    this.screenShakeTimer = 0;
    this.screenShakeDuration = 0;
    this.screenShakeMagnitude = 0;

    this.screenFlashTimer = 0;
    this.screenFlashDuration = 0.08;
    this.screenFlashColor = '255, 255, 255';
    this.screenFlashMaxAlpha = 0.65;

    this.shockwaves = [];
    this.hitStars = [];
    this.particles = [];

    this.floatingTexts = [];
  }

  triggerScreenShake(magnitude = 9, duration = 0.25) {
    if (!this.layers.layer3_screenEffects) return;
    this.screenShakeMagnitude = magnitude;
    this.screenShakeDuration = duration;
    this.screenShakeTimer = duration;
  }

  triggerScreenFlash(color = '255, 255, 255', duration = 0.08, maxAlpha = 0.65) {
    if (!this.layers.layer3_screenEffects) return;
    this.screenFlashColor = color;
    this.screenFlashDuration = duration;
    this.screenFlashTimer = duration;
    this.screenFlashMaxAlpha = maxAlpha;
  }

  spawnImpactSparks(originX, originY, baseColor, isEmpowered = false) {
    if (!this.layers.layer5_particlesHud) return;

    this.shockwaves.push({
      x: originX,
      y: originY,
      radius: 8,
      maxRadius: isEmpowered ? 95 : 65,
      thickness: isEmpowered ? 8 : 5,
      color: baseColor,
      life: 0,
      maxLife: 0.28
    });

    this.hitStars.push({
      x: originX,
      y: originY,
      size: isEmpowered ? 55 : 38,
      rotation: Math.random() * Math.PI,
      rotationSpeed: (Math.random() - 0.5) * 8,
      color: '#ffffff',
      glowColor: baseColor,
      life: 0,
      maxLife: 0.22
    });

    const count = isEmpowered ? 28 : 18;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
      const speed = isEmpowered ? (220 + Math.random() * 260) : (160 + Math.random() * 200);

      this.particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        gravity: 420,
        drag: 0.93,
        thickness: 3 + Math.random() * 3.5,
        color: Math.random() > 0.4 ? baseColor : '#ffffff',
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3
      });
    }
  }

  spawnFloatingText(x, y, text, color = '#ffffff', fontSize = 26) {
    if (!this.layers.layer5_particlesHud) return;
    this.floatingTexts.push({
      x: x + (Math.random() * 16 - 8),
      startY: y,
      text,
      color,
      fontSize,
      life: 0,
      maxLife: 0.85
    });
  }

  update(dt) {
    if (this.screenShakeTimer > 0) {
      this.screenShakeTimer = Math.max(0, this.screenShakeTimer - dt);
    }
    if (this.screenFlashTimer > 0) {
      this.screenFlashTimer = Math.max(0, this.screenFlashTimer - dt);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.hitStars.length - 1; i >= 0; i--) {
      const hs = this.hitStars[i];
      hs.life += dt;
      hs.rotation += hs.rotationSpeed * dt;
      if (hs.life >= hs.maxLife) {
        this.hitStars.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  applyCameraShake() {
    if (this.layers.layer3_screenEffects && this.screenShakeTimer > 0) {
      const factor = this.screenShakeTimer / this.screenShakeDuration;
      const mag = this.screenShakeMagnitude * factor;
      this.ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
    }
  }

  drawShockwaves(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (const sw of this.shockwaves) {
      const progress = sw.life / sw.maxLife;
      const eased = 1 - Math.pow(1 - progress, 3);
      const currentRadius = sw.radius + (sw.maxRadius - sw.radius) * eased;
      const alpha = Math.max(0, 1.0 - progress);

      ctx.beginPath();
      ctx.arc(sw.x, sw.y, currentRadius, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(1, sw.thickness * (1.0 - progress));
      ctx.globalAlpha = alpha;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawHitStars(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (const hs of this.hitStars) {
      const progress = hs.life / hs.maxLife;
      const scale = Math.sin(progress * Math.PI);
      const alpha = Math.max(0, 1.0 - progress);
      const outerR = hs.size * scale;
      const innerR = outerR * 0.24;

      ctx.save();
      ctx.translate(hs.x, hs.y);
      ctx.rotate(hs.rotation);
      ctx.globalAlpha = alpha;

      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = hs.glowColor;
      ctx.fill();

      ctx.scale(0.6, 0.6);
      ctx.fillStyle = hs.color;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawParticles(ctx) {
    if (!this.layers.layer5_particlesHud) return;

    this.drawShockwaves(ctx);
    this.drawHitStars(ctx);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';

    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      const alpha = Math.max(0, 1.0 - progress);
      const tailX = p.x - (p.vx * 0.038);
      const tailY = p.y - (p.vy * 0.038);

      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tailX, tailY);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, p.thickness * (1.0 - progress * 0.6));
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.thickness * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = alpha;
      ctx.fill();
    }
    ctx.restore();
  }

  drawFloatingNumbers(ctx) {
    if (!this.layers.layer5_particlesHud) return;

    for (const ft of this.floatingTexts) {
      const progress = ft.life / ft.maxLife;
      const y = ft.startY - Math.sin(progress * Math.PI * 0.5) * 45;
      const alpha = progress > 0.6 ? 1.0 - (progress - 0.6) / 0.4 : 1.0;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `900 ${ft.fontSize}px 'Segoe UI', Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, y);
      ctx.restore();
    }
  }

  drawScreenFlash() {
    if (this.layers.layer3_screenEffects && this.screenFlashTimer > 0) {
      const alpha = (this.screenFlashTimer / this.screenFlashDuration) * this.screenFlashMaxAlpha;
      this.ctx.save();
      this.ctx.fillStyle = `rgba(${this.screenFlashColor}, ${alpha})`;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.restore();
    }
  }
}
