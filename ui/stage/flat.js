// The stage where there is no WebGL: the same pictures, held still, with plain
// light. Everything can be played; it only shines less.
export function openFlat(canvas) {
  const pen = canvas.getContext("2d");
  const css = ([r, g, b], a = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
  const glow = (x, y, r, color, a) => {
    if (!(r > 0) || !Number.isFinite(x + y + r)) return;
    const light = pen.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, css(color, a)); light.addColorStop(1, css(color, 0));
    pen.fillStyle = light; pen.fillRect(x - r, y - r, r * 2, r * 2);
  };
  return {
    most: 200,
    draw(scene, ratio) {
      const w = Math.round(scene.w * ratio), h = Math.round(scene.h * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.globalCompositeOperation = "source-over"; pen.globalAlpha = 1;
      pen.fillStyle = scene.pale ? "#99998f" : "#070a0c"; pen.fillRect(0, 0, scene.w, scene.h);
      const { art, crop } = scene.place;
      if (art?.ready) {
        const [x, y, cw, ch] = crop, bottom = Math.min(1, y + ch), top = Math.max(0, y);
        pen.drawImage(art.img, x * art.w, top * art.h, cw * art.w, (bottom - top) * art.h, 0, (top - y) / ch * scene.h, scene.w, (bottom - top) / ch * scene.h);
        const sink = pen.createLinearGradient(0, scene.foot, 0, scene.end);
        sink.addColorStop(0, "#0000"); sink.addColorStop(1, scene.pale ? "#99998f" : "#070a0c");
        if (scene.bodies.length || scene.lantern) { pen.fillStyle = sink; pen.fillRect(0, scene.foot, scene.w, scene.h - scene.foot); }
        pen.fillStyle = `rgba(0,0,0,${Math.max(0, .45 - scene.level * .3 + scene.dusk * .5)})`; pen.fillRect(0, 0, scene.w, scene.h);
      }
      pen.globalCompositeOperation = "lighter";
      if (scene.lantern) glow(scene.lamp.x, scene.lamp.y, scene.w * .5, scene.lamp.color, .3);
      pen.globalCompositeOperation = "source-over";
      for (const each of scene.bodies) {
        if (!each.art.ready) continue;
        pen.save(); pen.translate(each.x, each.y); pen.rotate(each.pose[2]); pen.globalAlpha = each.clear * (1 - each.burn);
        const [l, , r, b] = each.part;
        pen.drawImage(each.art.img, -(l + r) / 2 * each.w, -b * each.h, each.w, each.h);
        if (each.flash > .2) { pen.globalCompositeOperation = "lighter"; pen.globalAlpha *= each.flash; pen.drawImage(each.art.img, -(l + r) / 2 * each.w, -b * each.h, each.w, each.h); }
        pen.restore();
      }
      const pictures = (list) => { for (const { art: piece, x, y, w: wide, h: high, crop: [cx, cy, cw, ch] = [0, 0, 1, 1], clear = 1 } of list) if (piece.ready) { pen.globalAlpha = clear; pen.drawImage(piece.img, cx * piece.w, cy * piece.h, cw * piece.w, ch * piece.h, x, y, wide, high); } pen.globalAlpha = 1; };
      const { lantern } = scene;
      if (lantern) {
        pictures(lantern.behind);
        const [l, t, r, b] = lantern.glass, [x, y] = lantern.box;
        pen.fillStyle = "#0b1012e6"; pen.fillRect(x + l, y + t, r - l, b - t);
        pen.globalCompositeOperation = "lighter";
        lantern.fires.forEach((fire, i) => {
          const cx = x + lantern.first + i * lantern.gap, cy = y + lantern.base, high = 44 * lantern.unit * fire.height;
          if (fire.kind > 3) { pen.globalCompositeOperation = "source-over"; pen.fillStyle = "#1d1430"; pen.beginPath(); pen.arc(cx, cy - high * .3, high * .3, 0, 7); pen.fill(); pen.globalCompositeOperation = "lighter"; return; }
          glow(cx, cy - high * .4, high, fire.tint, .5);
          pen.fillStyle = css(fire.tint); pen.beginPath(); pen.moveTo(cx, cy - high); pen.quadraticCurveTo(cx + high * .45, cy - high * .2, cx, cy); pen.quadraticCurveTo(cx - high * .45, cy - high * .2, cx, cy - high); pen.fill();
          if (fire.joined > .5) pen.fillRect(cx, cy - high * .22, lantern.gap, high * .2);
        });
        pen.globalCompositeOperation = "source-over";
        pictures(lantern.before);
      }
      pen.globalCompositeOperation = "lighter";
      for (const each of scene.effects) if (each.arts) { const piece = each.arts[Math.floor(Math.min(each.arts.length - 1, each.part * each.arts.length))]; if (piece.ready) { const [l, t, r, b] = piece.part; pen.globalAlpha = (each.clear ?? 1) * (1 - each.part); pen.drawImage(piece.img, l * piece.w, t * piece.h, (r - l) * piece.w, (b - t) * piece.h, each.x - each.w / 2, each.y - each.h / 2, each.w, each.h); pen.globalAlpha = 1; } } else if (each.kind !== 6) glow(each.x, each.y, Math.max(each.w, each.h) * .5, each.one, .5 * each.clear * (1 - each.part));
      for (const s of scene.sparks) if (s.a > 0) { pen.fillStyle = css([s.r, s.g, s.b], s.a); pen.fillRect(s.x, s.y, s.wide, s.wide); }
      pen.globalCompositeOperation = "source-over";
      pictures(scene.front);
      if (scene.danger > .02) { pen.fillStyle = `rgba(140,5,0,${scene.danger * .4})`; pen.fillRect(0, 0, scene.w, scene.h); }
      if (scene.flash > .02) { pen.fillStyle = css(scene.flare, scene.flash); pen.fillRect(0, 0, scene.w, scene.h); }
    },
  };
}
