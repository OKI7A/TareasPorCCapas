import { Character } from './Character.js';
import { SoundFX } from './SoundFX.js';
import { FeedbackManager } from './FeedbackManager.js';
import { BattleEngine, BATTLE_STATES } from './BattleEngine.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const PRESENTADOR_BOUNDS = { x: 235, y: 71, w: 409, h: 1114 };
const IAN_BOUNDS = { x: 236, y: 95, w: 408, h: 1089 };

const enemySprite = 'sprites/IanPresentador80s.png';

const player = new Character({
  name: 'Presentador',
  maxHp: 100,
  baseX: 165,
  baseY: 310,
  width: 72,
  height: 195,
  spriteSrc: 'sprites/Presentador.png',
  spriteBounds: PRESENTADOR_BOUNDS,
  isPlayer: true
});
player.element = 'electrico';

const enemy = new Character({
  name: 'Presentador 86',
  maxHp: 120,
  baseX: 440,
  baseY: 310,
  width: 68,
  height: 180,
  spriteSrc: enemySprite,
  spriteBounds: IAN_BOUNDS,
  isPlayer: false
});
enemy.element = 'agua';

const sound = new SoundFX();
const feedback = new FeedbackManager(canvas, ctx);

const stateBadge = document.getElementById('fsmState');
const battleLog = document.getElementById('battleLog');
const moveButtons = document.querySelectorAll('.move-btn');
const resetBtn = document.getElementById('resetBtn');

const battle = new BattleEngine({
  player,
  enemy,
  feedback,
  sound,
  onStateChange: (newState) => {
    stateBadge.textContent = `Estado FSM: ${newState}`;
    const isPlayerTurn = newState === BATTLE_STATES.PLAYER_SELECT;
    moveButtons.forEach((btn) => {
      btn.disabled = !isPlayerTurn;
    });
    resetBtn.style.display = newState === BATTLE_STATES.GAME_OVER ? 'inline-block' : 'none';
  },
  onLog: (msg) => {
    battleLog.textContent = msg;
  }
});

function drawHealthBar(char, x, y, width, elementLabel) {
  char.displayedHp += (char.currentHp - char.displayedHp) * 0.15;
  const ratio = Math.max(0, char.displayedHp / char.maxHp);

  ctx.save();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px Segoe UI, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${char.name} [${elementLabel}]`, x, y - 8);

  ctx.fillStyle = '#64748b';
  ctx.font = '11px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(char.currentHp)} / ${char.maxHp}`, x + width, y - 8);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(x, y, width, 10);

  ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#f59e0b' : '#ef4444';
  ctx.fillRect(x, y, width * ratio, 10);

  ctx.restore();
}

let lastTime = performance.now();

function gameLoop(currentTime) {
  const dt = Math.min((currentTime - lastTime) / 1000, 0.1);
  lastTime = currentTime;

  battle.update(dt);
  feedback.update(dt);
  player.update(dt, {
    squashShake: feedback.layers.layer1_squashTint,
    tint: feedback.layers.layer1_squashTint
  });
  enemy.update(dt, {
    squashShake: feedback.layers.layer1_squashTint,
    tint: feedback.layers.layer1_squashTint
  });

  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  feedback.applyCameraShake();

  ctx.strokeStyle = '#eef2f7';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-30, 305);
  ctx.lineTo(canvas.width + 30, 305);
  ctx.stroke();

  player.draw(ctx, {
    squashShake: feedback.layers.layer1_squashTint,
    tint: feedback.layers.layer1_squashTint
  });
  enemy.draw(ctx, {
    squashShake: feedback.layers.layer1_squashTint,
    tint: feedback.layers.layer1_squashTint
  });

  drawHealthBar(player, 30, 45, 200, 'ELÉCTRICO');
  drawHealthBar(enemy, 360, 45, 200, 'AGUA');

  ctx.restore();

  feedback.drawScreenFlash();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);

document.getElementById('electricBtn').addEventListener('click', () => {
  battle.executePlayerMove({
    name: 'Chispa Eléctrica',
    element: 'electrico',
    power: 20
  });
});

document.getElementById('fireBtn').addEventListener('click', () => {
  battle.executePlayerMove({
    name: 'Lanzallamas',
    element: 'fuego',
    power: 20
  });
});

document.getElementById('normalBtn').addEventListener('click', () => {
  battle.executePlayerMove({
    name: 'Placaje',
    element: 'normal',
    power: 18
  });
});

const muteBtn = document.getElementById('muteBtn');
muteBtn.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  muteBtn.textContent = sound.enabled ? 'Audio: ON' : 'Audio: OFF';
});

document.getElementById('toggleLayer3').addEventListener('change', (e) => {
  feedback.layers.layer3_screenEffects = e.target.checked;
});

resetBtn.addEventListener('click', () => {
  battle.reset();
});
