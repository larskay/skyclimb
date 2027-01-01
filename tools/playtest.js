// Dev-only playtest bot: plays the game from the start through input events alone
// (keyboard on window, pointer events on the canvas, clicks on the panel buttons).
// It reads the player's position like a person reads the screen, but never edits game state.
// Paste into the console on index.html, or inject it, then: await playtest.run()
window.playtest = (() => {
  const log = [];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const note = (...a) => { log.push(a.join(" ")); };

  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  async function hold(code, ms) { key("keydown", code); await wait(ms); key("keyup", code); }

  function client(cx, cy) {
    const r = canvas.getBoundingClientRect();
    return { clientX: r.left + ((cx + 0.5 - camX) / viewW) * r.width, clientY: r.top + ((cy + 0.5 - camTop) / VIEW_H) * r.height };
  }
  const pointer = (type, cx, cy, button = 0) =>
    canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: "mouse", button, buttons: type === "pointerup" ? 0 : 1, ...client(cx, cy) }));

  async function tap(cx, cy) { pointer("pointerdown", cx, cy); await wait(40); pointer("pointerup", cx, cy); await wait(60); }

  async function mine(cx, cy) {
    if (get(cx, cy) === C.AIR) return true;
    pointer("pointerdown", cx, cy);
    const t0 = performance.now();
    while (get(cx, cy) !== C.AIR && performance.now() - t0 < 3000) { await wait(50); pointer("pointermove", cx, cy); }
    pointer("pointerup", cx, cy);
    await wait(60);
    return get(cx, cy) === C.AIR;
  }

  const col = () => player.x + player.w / 2;
  async function walkTo(x) {
    const t0 = performance.now();
    while (Math.abs(col() - (x + 0.5)) > 0.25 && performance.now() - t0 < 6000) {
      const code = col() < x + 0.5 ? "KeyD" : "KeyA";
      await hold(code, Math.min(120, Math.abs(col() - (x + 0.5)) * 150));
    }
    await wait(150);
  }

  async function climbUp(ms = 6000) {
    key("keydown", "KeyW");
    const t0 = performance.now();
    let last = player.y;
    while (performance.now() - t0 < ms) {
      await wait(250);
      if (Math.abs(player.y - last) < 0.01) break;
      last = player.y;
    }
    key("keyup", "KeyW");
    await wait(200);
  }

  async function openPanel() { if (sheet.hidden) document.getElementById("btn-craft").click(); await wait(300); }
  async function closePanel() { if (!sheet.hidden) document.getElementById("btn-close").click(); await wait(300); }
  async function craft(id, times = 1) {
    await openPanel();
    const r = RECIPES.find((x) => x.id === id);
    const btn = recipeRows.get(r).btn;
    let made = 0;
    for (let i = 0; i < times; i++) {
      if (btn.disabled) break;
      btn.click(); made++;
      await wait(120);
    }
    await closePanel();
    return made;
  }

  // Mine every cell of one kind within reach, nearest first.
  async function harvest(kinds) {
    let got = 0;
    for (let pass = 0; pass < 3; pass++) {
      const cells = [];
      for (let y = Math.floor(player.y) - 6; y <= Math.floor(player.y) + 6; y++)
        for (let x = 0; x < W; x++) if (kinds.includes(get(x, y)) && inReach(x, y)) cells.push([x, y]);
      if (!cells.length) break;
      for (const [x, y] of cells) if (await mine(x, y)) got++;
    }
    return got;
  }

  const feet = () => (player.y + player.h).toFixed(1);
  const bag = () => `wood ${inv.wood} fiber ${inv.fiber} ladders ${inv.ladder}`;

  async function gatherAround(xs) {
    for (const x of xs) {
      await walkTo(x);
      await harvest([C.WOOD, C.BUSH, C.LEAVES, C.VINE]);
    }
  }

  // Swing at any monster that comes close, like a player keeping an eye on the bats.
  let guard = null;
  function startGuard() {
    clearInterval(guard);
    guard = setInterval(() => {
      if (state !== "playing") return;
      const px = player.x + player.w / 2, py = player.y + player.h / 2;
      if (monsters.some((m) => !m.dead && Math.hypot(m.x - px, m.y - py) < SWING_REACH)) { key("keydown", "KeyF"); key("keyup", "KeyF"); }
    }, 90);
  }

  // Launch the boat from the shore at column x and row toward dir until it reaches the other bank, then step out.
  async function rowAcross(x, dir) {
    await walkTo(x);
    slotEls.get("boat")?.click();
    await wait(150);
    if (player.ride?.type !== "boat") return;
    key("keydown", dir);
    const t0 = performance.now();
    let lastX = -1;
    while (performance.now() - t0 < 8000) { await wait(200); if (Math.abs(player.x - lastX) < 0.01) break; lastX = player.x; }
    key("keydown", "Space"); await wait(60); key("keyup", "Space");
    await wait(500);
    key("keyup", dir);
    await wait(200);
  }

  async function run() {
    log.length = 0;
    if (state !== "playing") { key("keydown", "Enter"); key("keyup", "Enter"); await wait(300); }
    note("start", feet(), bag());

    await gatherAround([2, 4]);
    note("start shore gathered", bag(), "boat", await craft("boat"));
    await rowAcross(5, "KeyD");
    note("across the lake?", "x", player.x.toFixed(2), "ride", player.ride?.type ?? "none");
    await gatherAround([15, 17, 19, 21, 23]);
    note("far shore gathered", bag(), "ladder crafts", await craft("ladder", 2));
    await rowAcross(14, "KeyA");
    note("back?", "x", player.x.toFixed(2));

    // Fill the broken ladder's missing bottom rungs at column 1, climbing as they go in.
    await walkTo(1);
    const gap = [];
    for (let y = GROUND - 1; y > L1.top + 6; y--) {
      if (get(1, y) === C.AIR) { toasts.length = 0; await tap(1, y); if (get(1, y) !== C.LADDER) gap.push(`row ${y}: ${toasts.map((t) => t.text).join("/")}`); }
      await hold("KeyW", 230);
    }
    note("rungs", gap.length ? gap.join("; ") : "all placed");
    await climbUp();
    await hold("KeyD", 300);
    note("island 1?", feet(), state);
    await gatherAround([5, 8, 11]);
    note("island 1 gathered", bag());
    note("sword", await craft("sword"));
    startGuard();

    await walkTo(12); await climbUp();
    await hold("KeyD", 300);
    note("island 2?", feet(), state);
    await gatherAround([15, 17, 19, 21, 23]);
    note("island 2 gathered", bag());

    const made = await craft("ladder", 5);
    note("crafted ladder x4 times", made, bag());

    // Build up column 13 from island 2's grass to island 3's height.
    await walkTo(13);
    let placed = 0, failures = [];
    for (let y = L2.top - 1; y >= L3.top; y--) {
      if (get(13, y) === C.AIR) {
        const before = inv.ladder;
        toasts.length = 0;
        await tap(13, y);
        if (inv.ladder < before) placed++;
        else failures.push(`row ${y}: ${toasts.map((t) => t.text).join("/") || "no message"}`);
      }
      await hold("KeyW", 230);
    }
    await climbUp(3000);
    note("ladder column placed", placed, "failures", failures.length ? failures.join("; ") : "none", "feet", feet());
    await hold("KeyA", 500);
    await wait(300);
    note("island 3?", feet(), "x", player.x.toFixed(2), "seen", [...seenLevels].join(","), state, "hearts", player.hearts,
      "monsters killed", monsters.filter((m) => m.dead).length);
    return log;
  }

  return { run, log, hold, tap, mine, walkTo, craft, climbUp, harvest, gatherAround };
})();
