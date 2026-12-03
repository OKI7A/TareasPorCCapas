export const BATTLE_STATES = {
  PLAYER_SELECT: 'PLAYER_SELECT',
  PLAYER_ATTACK: 'PLAYER_ATTACK',
  IMPACT_PAUSE: 'IMPACT_PAUSE',
  ENEMY_ATTACK: 'ENEMY_ATTACK',
  CHECK: 'CHECK',
  GAME_OVER: 'GAME_OVER'
};

export class BattleEngine {
  constructor({ player, enemy, feedback, sound, onStateChange, onLog, onCycleTime }) {
    this.player = player;
    this.enemy = enemy;
    this.feedback = feedback;
    this.sound = sound;
    this.onStateChange = onStateChange || (() => {});
    this.onLog = onLog || (() => {});
    this.onCycleTime = onCycleTime || (() => {});

    this.state = BATTLE_STATES.PLAYER_SELECT;
    this.stateTimer = 0;
    this.pendingMove = null;
    this.hitApplied = false;
    this.turnStartTime = 0;

    this.typeChart = {
      electrico: { agua: 2.0, fuego: 1.0, electrico: 0.5 },
      fuego: { agua: 0.5, fuego: 0.5, electrico: 1.0 },
      agua: { fuego: 2.0, agua: 0.5, electrico: 1.0 },
      normal: { agua: 1.0, fuego: 1.0, electrico: 1.0 }
    };

    this.elementColors = {
      electrico: '#eab308',
      fuego: '#ff5e3a',
      agua: '#0ea5e9',
      normal: '#64748b'
    };
  }

  setState(newState, duration = 0) {
    this.state = newState;
    this.stateTimer = duration;
    this.hitApplied = false;
    this.onStateChange(this.state);
  }

  getEffectiveness(moveElement, defenderElement) {
    const row = this.typeChart[moveElement] || this.typeChart.normal;
    return row[defenderElement] ?? 1.0;
  }

  executePlayerMove(move) {
    if (this.state !== BATTLE_STATES.PLAYER_SELECT) return;
    this.turnStartTime = performance.now();
    this.pendingMove = move;
    this.player.startAttackAnimation();
    if (this.feedback.layers.layer4_audio) this.sound.playAttack();
    this.onLog(`${this.player.name} usa ${move.name}!`);
    this.setState(BATTLE_STATES.PLAYER_ATTACK, 0.32);
  }

  resolveImpact(attacker, defender, move) {
    const effectiveness = this.getEffectiveness(move.element, defender.element || 'agua');
    const isCrit = Math.random() < 0.15;
    const critMult = isCrit ? 1.5 : 1.0;
    const damage = Math.max(1, Math.round(move.power * effectiveness * critMult));

    defender.takeDamage(damage, {
      squashShake: this.feedback.layers.layer1_squashTint,
      tint: this.feedback.layers.layer1_squashTint,
      hitstop: this.feedback.layers.layer2_hitstop
    });

    const hitX = defender.baseX;
    const hitY = defender.baseY - defender.height * 0.52;
    const textY = defender.baseY - defender.height - 10;
    const sparkColor = this.elementColors[move.element] || '#ffffff';

    if (effectiveness > 1.0) {
      this.feedback.triggerScreenShake(18, 0.35);
      this.feedback.triggerScreenFlash('255, 220, 50', 0.12, 0.7);
      this.feedback.spawnImpactSparks(hitX, hitY, '#eab308', true);
      this.feedback.spawnFloatingText(hitX, textY, `-${damage} ¡SÚPER!`, '#b45309', 30);
      if (this.feedback.layers.layer4_audio) this.sound.playSuperEffective();
      this.onLog(`¡Es súper eficaz! (-${damage} HP)${isCrit ? ' ¡CRÍTICO!' : ''}`);
    } else if (effectiveness < 1.0) {
      this.feedback.triggerScreenShake(4, 0.18);
      this.feedback.triggerScreenFlash('100, 116, 139', 0.08, 0.22);
      this.feedback.spawnImpactSparks(hitX, hitY, '#94a3b8', false);
      this.feedback.spawnFloatingText(hitX, textY, `-${damage}`, '#64748b', 21);
      if (this.feedback.layers.layer4_audio) this.sound.playNotVeryEffective();
      this.onLog(`No es muy eficaz... (-${damage} HP)`);
    } else if (isCrit) {
      this.feedback.triggerScreenShake(14, 0.3);
      this.feedback.triggerScreenFlash('15, 23, 42', 0.09, 0.28);
      this.feedback.spawnImpactSparks(hitX, hitY, sparkColor, true);
      this.feedback.spawnFloatingText(hitX, textY, `-${damage} ¡CRÍTICO!`, '#dc2626', 29);
      if (this.feedback.layers.layer4_audio) this.sound.playCritical();
      this.onLog(`¡Golpe crítico! (-${damage} HP)`);
    } else {
      this.feedback.triggerScreenShake(9, 0.24);
      this.feedback.triggerScreenFlash('15, 23, 42', 0.08, 0.20);
      this.feedback.spawnImpactSparks(hitX, hitY, sparkColor, false);
      this.feedback.spawnFloatingText(hitX, textY, `-${damage}`, '#0f172a', 25);
      if (this.feedback.layers.layer4_audio) this.sound.playHit();
      this.onLog(`Impacto directo (-${damage} HP)`);
    }
  }

  update(dt) {
    if (this.stateTimer > 0) {
      this.stateTimer -= dt;
    }

    switch (this.state) {
      case BATTLE_STATES.PLAYER_SELECT:
        break;

      case BATTLE_STATES.PLAYER_ATTACK:
        if (!this.hitApplied && this.stateTimer <= 0.17) {
          this.hitApplied = true;
          this.resolveImpact(this.player, this.enemy, this.pendingMove);
        }
        if (this.stateTimer <= 0) {
          this.setState(BATTLE_STATES.IMPACT_PAUSE, 0.50);
        }
        break;

      case BATTLE_STATES.IMPACT_PAUSE:
        if (this.stateTimer <= 0) {
          if (this.enemy.currentHp <= 0) {
            this.setState(BATTLE_STATES.CHECK, 0.25);
          } else {
            this.enemy.startAttackAnimation();
            if (this.feedback.layers.layer4_audio) this.sound.playAttack();
            this.onLog(`${this.enemy.name} contraataca con Hidropulso!`);
            this.setState(BATTLE_STATES.ENEMY_ATTACK, 0.34);
          }
        }
        break;

      case BATTLE_STATES.ENEMY_ATTACK:
        if (!this.hitApplied && this.stateTimer <= 0.18) {
          this.hitApplied = true;
          this.resolveImpact(this.enemy, this.player, {
            name: 'Hidropulso',
            element: 'agua',
            power: 14
          });
        }
        if (this.stateTimer <= 0) {
          this.setState(BATTLE_STATES.CHECK, 0.22);
        }
        break;

      case BATTLE_STATES.CHECK:
        if (this.stateTimer <= 0) {
          if (this.turnStartTime > 0) {
            const elapsed = ((performance.now() - this.turnStartTime) / 1000).toFixed(2);
            this.onCycleTime(`${elapsed}s`);
            this.turnStartTime = 0;
          }

          if (this.enemy.currentHp <= 0) {
            this.onLog(`¡${this.enemy.name} ha sido derrotado! Victoria.`);
            this.setState(BATTLE_STATES.GAME_OVER);
          } else if (this.player.currentHp <= 0) {
            this.onLog(`${this.player.name} se ha debilitado. Derrota.`);
            this.setState(BATTLE_STATES.GAME_OVER);
          } else {
            this.onLog('Tu turno: selecciona un ataque.');
            this.setState(BATTLE_STATES.PLAYER_SELECT);
          }
        }
        break;

      case BATTLE_STATES.GAME_OVER:
        break;
    }
  }

  reset() {
    this.player.currentHp = this.player.maxHp;
    this.player.displayedHp = this.player.maxHp;
    this.enemy.currentHp = this.enemy.maxHp;
    this.enemy.displayedHp = this.enemy.maxHp;
    this.feedback.shockwaves = [];
    this.feedback.hitStars = [];
    this.feedback.particles = [];
    this.feedback.floatingTexts = [];
    this.onCycleTime('—');
    this.onLog('¡Combate reiniciado! Tu turno.');
    this.setState(BATTLE_STATES.PLAYER_SELECT);
  }
}
