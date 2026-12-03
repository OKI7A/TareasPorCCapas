export class FeedbackManager {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;

    this.layers = {
      layer1_squashTint: true,
      layer2_hitstop: true,
      layer3_screenEffects: true,
      layer4_audio: true
    };

    this.screenShakeTimer = 0;
    this.screenShakeDuration = 0;
    this.screenShakeMagnitude = 0;

    this.screenFlashTimer = 0;
    this.screenFlashDuration = 0.08;
    this.screenFlashColor = '255, 255, 255';
    this.screenFlashMaxAlpha = 0.65;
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

  update(dt) {
    if (this.screenShakeTimer > 0) {
      this.screenShakeTimer = Math.max(0, this.screenShakeTimer - dt);
    }
    if (this.screenFlashTimer > 0) {
      this.screenFlashTimer = Math.max(0, this.screenFlashTimer - dt);
    }
  }

  applyCameraShake() {
    if (this.layers.layer3_screenEffects && this.screenShakeTimer > 0) {
      const factor = this.screenShakeTimer / this.screenShakeDuration;
      const mag = this.screenShakeMagnitude * factor;
      this.ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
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
