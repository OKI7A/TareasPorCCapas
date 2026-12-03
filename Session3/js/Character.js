export class Character {
  constructor({ name, maxHp, baseX, baseY, width, height, spriteSrc, isPlayer, spriteBounds = null }) {
    this.name = name;
    this.maxHp = maxHp;
    this.currentHp = maxHp;
    this.displayedHp = maxHp;

    this.baseX = baseX;
    this.baseY = baseY;
    this.x = baseX;
    this.y = baseY;
    this.width = width;
    this.height = height;
    this.isPlayer = isPlayer;

    this.spriteBounds = spriteBounds;

    this.drawWidth = width;
    this.drawHeight = height;

    this.image = new Image();
    this.isLoaded = false;
    this.image.onload = () => {
      this.isLoaded = true;
      this.computeDrawSize();
    };
    this.image.src = spriteSrc;

    this.scaleX = 1.0;
    this.scaleY = 1.0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.shakeTimer = 0;
    this.shakeDuration = 0;
    this.shakeMagnitude = 0;
    this.tintTimer = 0;
    this.attackProgress = -1;
    this.idleTimer = Math.random() * Math.PI * 2;

    this.hitstopTimer = 0;
  }

  computeDrawSize() {
    if (!this.image.naturalWidth || !this.image.naturalHeight) return;
    const bounds = this.spriteBounds;
    const srcW = bounds ? bounds.w : this.image.naturalWidth;
    const srcH = bounds ? bounds.h : this.image.naturalHeight;
    const aspect = srcW / srcH;

    this.drawHeight = this.height;
    this.drawWidth = this.height * aspect;
  }

  takeDamage(amount, flags = { squashShake: true, tint: true, hitstop: true }) {
    this.currentHp = Math.max(0, this.currentHp - amount);

    if (flags.hitstop) {
      this.hitstopTimer = 0.065;
    }

    if (flags.squashShake) {
      this.scaleX = 1.35;
      this.scaleY = 0.75;
      this.shakeTimer = 0.35;
      this.shakeDuration = 0.35;
      this.shakeMagnitude = 14;
    }

    if (flags.tint) {
      this.tintTimer = 0.25;
    }
  }

  startAttackAnimation() {
    this.attackProgress = 0;
  }

  update(dt, flags = { squashShake: true, tint: true }) {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.idleTimer += dt * 3.5;

    if (this.attackProgress === -1 && this.shakeTimer <= 0) {
      const breathe = Math.sin(this.idleTimer) * 0.035;
      this.scaleY = 1.0 + breathe;
      this.scaleX = 1.0 - breathe * 0.5;
    }

    if (this.attackProgress >= 0) {
      this.attackProgress += dt * 2.8;
      const p = this.attackProgress;
      const dir = this.isPlayer ? 1 : -1;

      if (p < 0.25) {
        const subP = p / 0.25;
        this.offsetX = -dir * 18 * subP;
        if (flags.squashShake) {
          this.scaleX = 0.9;
          this.scaleY = 1.15;
        }
      } else if (p < 0.65) {
        const subP = (p - 0.25) / 0.4;
        this.offsetX = (-dir * 18) + (dir * 70 * subP);
        if (flags.squashShake) {
          this.scaleX = 1.25;
          this.scaleY = 0.85;
        }
      } else if (p < 1.0) {
        const subP = (p - 0.65) / 0.35;
        this.offsetX = (dir * 52) * (1 - subP);
        if (flags.squashShake) {
          this.scaleX = 1.0 + (1 - subP) * 0.1;
          this.scaleY = 1.0;
        }
      } else {
        this.attackProgress = -1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.scaleX = 1.0;
        this.scaleY = 1.0;
      }
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      if (flags.squashShake) {
        const factor = this.shakeTimer / this.shakeDuration;
        this.offsetX = (Math.random() * 2 - 1) * (this.shakeMagnitude * factor);
        this.offsetY = (Math.random() * 2 - 1) * (this.shakeMagnitude * factor * 0.5);

        this.scaleX += (1.0 - this.scaleX) * (dt * 12);
        this.scaleY += (1.0 - this.scaleY) * (dt * 12);
      }
    } else if (this.attackProgress === -1) {
      this.offsetX = 0;
      this.offsetY = 0;
    }

    if (this.tintTimer > 0) this.tintTimer -= dt;

    this.x = this.baseX + this.offsetX;
    this.y = this.baseY + this.offsetY;
  }

  draw(ctx, flags = { squashShake: true, tint: true }) {
    if (!this.isLoaded) return;
    ctx.save();

    ctx.translate(this.x, this.y);

    if (flags.squashShake) {
      ctx.scale(this.scaleX, this.scaleY);
    }

    ctx.beginPath();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.ellipse(0, 0, Math.max(10, this.drawWidth * 0.45), 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (flags.tint && this.tintTimer > 0) {
      ctx.filter = 'brightness(1.8) sepia(1) saturate(6) hue-rotate(-50deg)';
    }

    const bounds = this.spriteBounds;
    const sx = bounds ? bounds.x : 0;
    const sy = bounds ? bounds.y : 0;
    const sw = bounds ? bounds.w : this.image.naturalWidth;
    const sh = bounds ? bounds.h : this.image.naturalHeight;

    ctx.drawImage(
      this.image,
      sx, sy, sw, sh,
      -this.drawWidth / 2, -this.drawHeight, this.drawWidth, this.drawHeight
    );
    ctx.restore();
  }
}
