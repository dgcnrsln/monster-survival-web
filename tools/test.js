/* Geliştirme yardımcıları: oyunu elle kare kare ilerletir (tarayıcı konsolunda kullanılır). */
(() => { const G = MS.Game; G.loop = () => {}; MS.R3 && MS.R3.quality('2');
  window.ini = (lv = 4) => { G.startGame(); const w = G.world; w.level = lv; w.player.hp = w.player.maxHp = 1e6; w.bossTimer = 1e9; w.delayed = []; w.spawnT = 1e9; MS.UI.hideAll(); return w; };
  window.step = (s, fire = true) => { MS.Input.mouse.down = fire; for (let i = 0; i < s * 60; i++) { G.world.update(1 / 60); if (i % 3 === 0 || i > s * 60 - 3) G.world.render(G.ctx, G.vw, G.vh, true, 1 / 60 * (i % 3 ? 1 : 3)); } MS.HUD.frame = 2; MS.HUD.update(G.world, 1 / 60, 60); };
  window.boss = (lv, wp, s = 3.4) => { const w = ini(lv); w.spawnBoss(); const b = w.bosses[0]; b.x = w.player.x + 230; b.y = w.player.y - 40; w.player.addWeapon(wp); const i = w.player.weapons.findIndex((x) => x.def.id === wp); if (i >= 0) w.player.switchTo(i); MS.Input.mouse.x = innerWidth * 0.71; MS.Input.mouse.y = innerHeight * 0.43; step(s); return b.def.id + ' ' + w.player.wep.def.id; };
})();
