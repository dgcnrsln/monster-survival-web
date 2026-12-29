/* Monster Survival — ana döngü ve oyun durum makinesi */
(function (MS) {
  'use strict';

  const I0 = MS.Input;
  const Game = {
    state: 'menu',
    /* Ses için kullanıcı dokunuşu şart; daha dokunulmadıysa menüden önce iste ki menü sesli açılsın */
    soundGate() {
      const s = MS.settings, box = document.getElementById('loading');
      if (MS.Audio.running || !MS.Audio.ctx || (!s.sfx && !s.music)) return;
      box.classList.add('ready');
      document.getElementById('loadNote').textContent = 'DEVAM ETMEK İÇİN TIKLA VEYA BİR TUŞA BAS';
      return new Promise(res => {
        const go = e => { if (e.key === 'Escape') return; window.removeEventListener('keydown', go); box.removeEventListener('click', go); MS.Audio.init(); res(); };
        window.addEventListener('keydown', go); box.addEventListener('click', go);
      });
    },
    async init() {
      MS.settings = MS.Storage.loadSettings();
      this.canvas = document.getElementById('game');
      this.ctx = this.canvas.getContext('2d');
      MS.Input.init(this.canvas);
      MS.Audio.configure(MS.settings); MS.Audio.init();
      MS.HUD.init();
      MS.UI.init(this);
      if (MS.R3boot) await MS.R3boot; // 3B görüntü hazır olana kadar yükleme ekranı; açılamazsa 2B çizim
      document.body.classList.toggle('r3', !!MS.R3);
      this.resize();
      window.addEventListener('resize', () => this.resize());
      document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'playing') this.pause(); });
      window.addEventListener('blur', () => { if (this.state === 'playing') this.pause(); });
      this.world = new MS.World({ demo: true });
      if (MS.R3) { MS.R3.quality(MS.settings.gfx); await MS.R3.warm(this.world); }
      await this.soundGate();
      document.getElementById('loading').remove();
      I0.endFrame();
      MS.UI.open('main');
      this.fps = 60; this.fpsAcc = 0; this.fpsN = 0;
      this.last = performance.now();
      requestAnimationFrame(t => this.loop(t));
    },
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      this.dpr = dpr; this.vw = window.innerWidth; this.vh = window.innerHeight;
      this.canvas.width = Math.round(this.vw * dpr); this.canvas.height = Math.round(this.vh * dpr);
      if (MS.R3) MS.R3.resize(this.vw, this.vh);
      this.redraw = true;
    },
    startGame() {
      MS.Audio.init();
      MS.HUD.reset(); MS.HUD.show();
      this.world = new MS.World({ demo: false });
      this.state = 'playing'; this.goShown = false;
      MS.Input.mouse.down = false;
      MS.UI.hideAll();
      this.canvas.classList.add('playing');
      MS.Audio.setMode('game');
      MS.Audio.play('start');
    },
    pause() {
      if (this.state !== 'playing') return;
      this.state = 'paused';
      MS.UI.open('pause');
      this.canvas.classList.remove('playing');
    },
    resume() {
      if (this.state !== 'paused') return;
      this.state = 'playing';
      MS.UI.hideAll();
      MS.Input.mouse.down = false;
      this.canvas.classList.add('playing');
      this.last = performance.now();
    },
    toMenu() {
      this.state = 'menu';
      MS.HUD.hide();
      this.world = new MS.World({ demo: true });
      MS.UI.open('main');
      this.canvas.classList.remove('playing');
      MS.Audio.setMode('menu');
    },
    gameOver() {
      this.state = 'gameover';
      const w = this.world;
      const run = {
        score: Math.floor(w.score), time: Math.floor(w.time), level: w.level, kills: w.kills, bosses: w.bossKills,
        maxCombo: w.stats.maxCombo, accuracy: w.stats.shots ? Math.min(100, Math.round(w.stats.hits / w.stats.shots * 100)) : 0,
      };
      const res = MS.Storage.submit(run);
      MS.HUD.hide();
      MS.UI.showGameOver(run, res);
      this.canvas.classList.remove('playing');
      MS.Audio.play((res.newScore || res.newTime) && !res.firstGame ? 'newRecord' : 'gameOver');
      MS.Audio.setMode('menu');
    },
    loop(ts) {
      let dt = (ts - this.last) / 1000;
      this.last = ts;
      if (!(dt > 0)) dt = 0.016;
      this.fpsAcc += dt; this.fpsN++;
      if (this.fpsAcc >= 0.5) { this.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
      dt = Math.min(dt, 0.05);
      const I = MS.Input, UI = MS.UI;
      if (I.wasPressed('Escape') || I.wasPressed('KeyP')) {
        if (this.state === 'playing') this.pause();
        else if (this.state === 'paused' && UI.current === 'pause') this.resume();
        else if (UI.current === 'settings' || UI.current === 'controls' || UI.current === 'records') UI.action('back');
      }
      if (I.wasPressed('Enter') && (UI.current === 'main' || UI.current === 'gameover')) this.startGame();
      // Menü pencereleri açıkken arkadaki sahne dondurulur, ana menüde 30 FPS çizilir: arayüz akıcı kalır
      const frozen = this.state === 'paused' || (this.state !== 'playing' && UI.current !== 'main' && UI.current !== 'gameover');
      if (!frozen) this.world.update(dt);
      if (this.state === 'playing' && this.world.over && this.world.deathT > 2.0 && !this.goShown) { this.goShown = true; this.gameOver(); }
      this.drawAcc = (this.drawAcc || 0) + (frozen ? 0 : dt);
      if (this.redraw || this.state === 'playing' || (!frozen && this.drawAcc >= 0.03)) {
        const ctx = this.ctx;
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.world.render(ctx, this.vw, this.vh, this.state === 'playing', this.drawAcc);
        this.drawAcc = 0; this.redraw = false;
      }
      if (this.state === 'playing' || this.state === 'paused') MS.HUD.update(this.world, dt, this.fps);
      I.endFrame();
      requestAnimationFrame(t => this.loop(t));
    },
  };

  MS.Game = Game;
  window.addEventListener('DOMContentLoaded', () => Game.init());
})(window.MS);
