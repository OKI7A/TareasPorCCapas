import { Character } from './Character.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const groundY = 325;

const PRESENTADOR_BOUNDS = { x: 235, y: 71, w: 409, h: 1114 };

const player = new Character({
    name: 'Presentador',
    maxHp: 100,
    baseX: canvas.width / 2,
    baseY: groundY,
    width: 86,
    height: 235,
    spriteSrc: 'sprites/Presentador.png',
    spriteBounds: PRESENTADOR_BOUNDS,
    isPlayer: true
});

const stateBadge = document.getElementById('stateBadge');
const hpLabel = document.getElementById('hpLabel');
const battleLog = document.getElementById('battleLog');
const attackBtn = document.getElementById('attackBtn');
const damageBtn = document.getElementById('damageBtn');
const resetBtn = document.getElementById('resetBtn');

function setState(text) {
    stateBadge.textContent = text;
}

function log(text) {
    battleLog.innerHTML = text;
}

function updateHpLabel() {
    hpLabel.textContent = `HP ${Math.ceil(player.currentHp)} / ${player.maxHp}`;
}

function drawHealthBar() {
    player.displayedHp += (player.currentHp - player.displayedHp) * 0.15;
    const ratio = Math.max(0, player.displayedHp / player.maxHp);

    const x = 30;
    const y = 45;
    const width = 220;

    ctx.save();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(player.name, x, y - 8);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.ceil(player.currentHp)} / ${player.maxHp}`, x + width, y - 8);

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

    player.update(dt);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#eef2f7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(canvas.width, groundY);
    ctx.stroke();

    player.draw(ctx);
    drawHealthBar();

    requestAnimationFrame(gameLoop);
}

updateHpLabel();
requestAnimationFrame(gameLoop);

attackBtn.addEventListener('click', () => {
    player.startAttackAnimation();
    setState('Embestida');
    log('Embestida: anticipación → golpe → retorno. Animación procedural sin sprites extra.');
});

damageBtn.addEventListener('click', () => {
    if (player.currentHp <= 0) return;

    player.takeDamage(10);
    updateHpLabel();

    if (player.currentHp <= 0) {
        setState('Debilitado');
        log('¡Presentador debilitado! Reinicia la demo para volver a probar el impacto.');
        damageBtn.disabled = true;
        resetBtn.style.display = 'inline-block';
    } else {
        setState('Hitstop activo');
        log('Impacto: squash, tinte y congelación de la animación durante 65 ms (Hitstop).');
    }
});

resetBtn.addEventListener('click', () => {
    player.currentHp = player.maxHp;
    player.displayedHp = player.maxHp;
    player.scaleX = 1;
    player.scaleY = 1;
    player.offsetX = 0;
    player.offsetY = 0;
    player.shakeTimer = 0;
    player.tintTimer = 0;
    player.hitstopTimer = 0;
    player.attackProgress = -1;

    updateHpLabel();
    damageBtn.disabled = false;
    resetBtn.style.display = 'none';
    setState('Listo');
    log('Demo reiniciada. HP al máximo.');
});
