// Puts a scene on the canvas with WebGL2; flat.js does where there is none.
import * as code from "./shaders.js";

const most = 900;     // sparks at once

export function openPaint(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  let kit = null;

  function build() {
    const make = (vertex, fragment, attributes = ["at"]) => {
      const program = gl.createProgram();
      for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(program, shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
      }
      attributes.forEach((name, index) => gl.bindAttribLocation(program, index, name));
      gl.linkProgram(program);
      const places = {};
      for (let i = 0, n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const { name } = gl.getActiveUniform(program, i);
        places[name.replace("[0]", "")] = gl.getUniformLocation(program, name);
      }
      return { program, places };
    };
    const buffer = (data, kind = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b; };
    const programs = {
      place: make(code.quad, code.place), body: make(code.bodyVertex, code.body), picture: make(code.quad, code.picture), flames: make(code.quad, code.flames),
      effect: make(code.quad, code.effect), paint: make(code.quad, code.paint), spark: make(code.sparkVertex, code.spark, ["at", "where", "tone", "spin"]),
      bright: make(code.quad, code.bright), blur: make(code.quad, code.blur), finish: make(code.quad, code.finish),
    };
    // One square, and one cut into a net for those who breathe.
    const square = gl.createVertexArray(); gl.bindVertexArray(square);
    const corners = buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const net = gl.createVertexArray(); gl.bindVertexArray(net);
    const [across, down] = [26, 34], points = [], faces = [];
    for (let y = 0; y <= down; y++) for (let x = 0; x <= across; x++) points.push(x / across, y / down);
    for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) { const i = y * (across + 1) + x; faces.push(i, i + 1, i + across + 1, i + 1, i + across + 2, i + across + 1); }
    buffer(new Float32Array(points)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    buffer(new Uint16Array(faces), gl.ELEMENT_ARRAY_BUFFER);
    const many = gl.createVertexArray(); gl.bindVertexArray(many);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const sparks = buffer(new Float32Array(most * 10), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([index, size, from]) => { gl.enableVertexAttribArray(index); gl.vertexAttribPointer(index, size, gl.FLOAT, false, 40, from); gl.vertexAttribDivisor(index, 1); });
    gl.bindVertexArray(null);
    const fine = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    const blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    kit = { programs, square, net, faces: faces.length, many, sparks, fine, blank, targets: null, textures: new Map() };
  }

  function targets(w, h) {
    if (kit.targets?.w === w && kit.targets.h === h) return kit.targets;
    for (const each of kit.targets?.all ?? []) { gl.deleteTexture(each.tex); gl.deleteFramebuffer(each.frame); }
    const one = (width, height) => {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      if (kit.fine) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
      const frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, frame, w: width, h: height };
    };
    const small = [Math.max(1, w >> 2), Math.max(1, h >> 2)], tiny = [Math.max(1, w >> 4), Math.max(1, h >> 4)];
    const all = [one(w, h), one(...small), one(...small), one(...tiny), one(...tiny)];
    return kit.targets = { w, h, all, whole: all[0], a: all[1], b: all[2], c: all[3], d: all[4] };
  }

  const texture = (piece) => {
    if (!piece?.ready) return kit.blank;
    let tex = kit.textures.get(piece);
    if (!tex) {
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, piece.img);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
      kit.textures.set(piece, tex);
    }
    return tex;
  };
  let now = null;
  const use = (name, screen) => { now = kit.programs[name]; gl.useProgram(now.program); if (now.places.screen) gl.uniform2f(now.places.screen, ...screen); };
  const set = (values) => {
    for (const [name, value] of Object.entries(values)) {
      const place = now.places[name];
      if (!place) continue;
      if (typeof value === "number") gl.uniform1f(place, value);
      else if (value.length > 4) gl[`uniform${name === "nudge" ? 2 : 4}fv`](place, value);
      else gl[`uniform${value.length}f`](place, ...value);
    }
  };
  const whole = (name, value) => gl.uniform1i(now.places[name], value);
  const bind = (unit, name, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(now.places[name], unit); };
  const square = () => { gl.bindVertexArray(kit.square); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

  build();
  canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); kit = null; });
  canvas.addEventListener("webglcontextrestored", () => build());

  const row = new Float32Array(most * 10);
  return {
    most,
    draw(scene, ratio) {
      if (!kit) return;
      const w = Math.round(scene.w * ratio), h = Math.round(scene.h * ratio), screen = [scene.w, scene.h];
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const to = targets(w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.whole.frame);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);

      const { place, lamp } = scene;
      use("place", screen);
      set({ box: [0, 0, scene.w, scene.h], turn: 0, time: scene.time, pale: scene.pale, level: scene.level, dusk: scene.dusk, glow: scene.glow.much, fireAt: [scene.glow.x, scene.glow.y], fireTint: scene.glow.color, storm: scene.storm, lift_: scene.lift, bare: scene.bare, filled: scene.filled ?? 1, dawn: scene.dawn ?? -1, dawnTo: scene.dawnTo ?? 1, foot: scene.foot, end: scene.end, own: place.own ?? 0, crop: place.crop, lamp: lamp.color, lampAt: [lamp.x, lamp.y], pane: lamp.pane ?? [0, 0], tint: [1, 1, 1], hue: place.hue, mixed: place.mixed, ready: place.ready, alone: place.alone ?? 0, ledgeIs: place.ledge ? place.ledge.is : [0, 0, 1], hasFire: place.fired && scene.glow.much > .002 ? 1 : 0 });
      bind(0, "art", texture(place.art)); bind(1, "was", texture(place.was ?? place.art)); bind(2, "fired", texture(place.fired ?? place.art)); bind(3, "ledge", texture(place.ledge?.art ?? place.art));
      square();

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const effects = (layer) => {
        const some = scene.effects.filter((each) => each.layer === layer);
        if (some.length === 0) return;
        let using = "";
        const turnTo = (name) => { if (using !== name) { use(name, screen); using = name; } };
        for (const each of some) {
          if (each.pic) {
            if (!each.pic.ready) continue;
            turnTo("picture"); const { w: w_, h: h_ } = each.pic, most_ = Math.max(w_, h_);
            set({ box: [each.x - each.w * w_ / most_ / 2, each.y - each.w * h_ / most_ / 2, each.w * w_ / most_, each.w * h_ / most_], turn: each.turn ?? 0, crop: [0, 0, 1, 1], level: 1, clear: each.clear ?? 1, heat: 0, soft: 0, tone: each.tone ?? [1, 1, 1], lamp: lamp.color });
            bind(0, "art", texture(each.pic)); square();
            continue;
          }
          if (each.arts) {
            const n = each.arts.length, at = Math.min(n - .001, each.loop ? each.age / each.loop % n : each.part * n), i = Math.floor(at), next = each.arts[each.loop ? (i + 1) % n : Math.min(n - 1, i + 1)], now_ = each.arts[i];
            if (!now_.ready) continue;
            turnTo("paint");
            const [l_, t_, r_, b_] = now_.part, tall = each.keep ? each.w * (b_ - t_) * now_.h / Math.max(1, (r_ - l_) * now_.w) : each.h;
            set({ box: [each.x - each.w / 2, each.y - tall / 2, each.w, tall], turn: each.turn ?? 0, part: each.part, seed: each.seed, time: scene.time, clear: each.clear ?? 1, mixed: next.ready && !each.keep ? Math.max(0, (at - i) * 2 - 1) : 0, flip: each.flip ? 1 : 0, bend: each.bend ?? [0, 0, 0, 0], wild: each.wild ?? 1, rise: each.rise ?? 0, along: each.along ?? 0, airy: each.airy ? 1 : 0, floored: each.foot !== undefined ? 1 : 0, cropWas: now_.part, cropArt: (next.ready ? next : now_).part, one: each.one, two: each.two });
            bind(0, "was", texture(now_)); bind(1, "art", texture(next.ready ? next : now_));
            square();
            continue;
          }
          turnTo("effect");
          set({ box: [each.x - each.w / 2, each.y - each.h / 2, each.w, each.h], turn: each.turn ?? 0, part: each.part, seed: each.seed, time: scene.time, clear: each.clear ?? 1, pale: scene.pale, ratio: each.h / each.w, more: each.more ?? [0, 0], one: each.one, two: each.two });
          whole("kind", each.kind);
          square();
        }
      };
      const pictures = (list) => {
        if (list.length === 0) return;
        use("picture", screen);
        for (const each of list) {
          if (!each.art.ready) continue;
          set({ box: [each.x, each.y, each.w, each.h], turn: each.turn ?? 0, crop: each.crop ?? [0, 0, 1, 1], level: each.level ?? 1, tone: [1, 1, 1], clear: each.clear ?? 1, heat: each.heat ?? 0, soft: each.soft ?? 0, lamp: lamp.color });
          bind(0, "art", texture(each.art));
          square();
        }
      };
      effects(0);
      if (scene.bodies.length > 0) {
        use("body", screen);
        gl.bindVertexArray(kit.net);
        for (const each of scene.bodies) {
          if (!each.art.ready) continue;
          set({ box: [each.x, each.y, each.w, each.h], part: each.part, stir: each.stir, flap: each.flap ?? 0, pose: each.pose, time: each.time, mixed: each.mixed, flash: each.flash, flare: each.flare, burn: each.burn, drain: each.drain, grey: each.grey, clear: each.clear, inner: each.inner, side: each.side, level: scene.level, pale: scene.pale, lamp: lamp.color, grain: [1 / each.w, 1 / each.h], shade: each.shade, glow: scene.glow.much * (each.x < scene.glow.x - 4 || each.pose[3] < 0 ? 1 : .8), glowSide: each.x < scene.glow.x ? 1 : -1, fireTint: scene.glow.color, veined: scene.veins?.ready ? 1 : 0, crack: each.crack, rushed: each.rushed, clock: scene.time, limb: each.limb, loose: each.loose, nudge: each.nudge });
          whole("limbs", each.limbs);;
          bind(0, "art", texture(each.art)); bind(1, "was", texture(each.was?.ready ? each.was : each.art)); bind(2, "veins", texture(scene.veins?.ready ? scene.veins : each.art));
          gl.drawElements(gl.TRIANGLES, kit.faces, gl.UNSIGNED_SHORT, 0);
        }
      }
      effects(1);
      const { lantern } = scene;
      if (lantern) {
        pictures(lantern.behind);
        use("flames", screen);
        set({ box: lantern.box, glass: lantern.glass, turn: lantern.turn, time: scene.time, gap: lantern.gap, base: lantern.base, first: lantern.first, unit: lantern.unit, pale: scene.pale, surge: lantern.surge, tintAll: lantern.burst });
        whole("count", lantern.fires.length); whole("slots", lantern.slots);
        const fire = new Float32Array(28), tints = new Float32Array(21);
        lantern.fires.forEach((each, i) => { fire.set([each.kind, each.height, each.seed, each.joined], i * 4); tints.set(each.tint, i * 3); });
        gl.uniform4fv(now.places.fire, fire); gl.uniform3fv(now.places.tints, tints);
        square();
        pictures(lantern.before);
      }
      pictures(scene.far);
      effects(2);
      const n = Math.min(most, scene.sparks.length);
      if (n > 0) {
        for (let i = 0; i < n; i++) {
          const s = scene.sparks[i], o = i * 10;
          row[o] = s.x; row[o + 1] = s.y; row[o + 2] = s.long; row[o + 3] = s.wide; row[o + 4] = s.r; row[o + 5] = s.g; row[o + 6] = s.b; row[o + 7] = s.a; row[o + 8] = s.c; row[o + 9] = s.s;
        }
        use("spark", screen);
        gl.bindVertexArray(kit.many); gl.bindBuffer(gl.ARRAY_BUFFER, kit.sparks); gl.bufferSubData(gl.ARRAY_BUFFER, 0, row, 0, n * 10);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      }
      pictures(scene.front);

      // What is bright spills over: a narrow glow and a wide one.
      gl.disable(gl.BLEND);
      const pass = (into, name, from, values) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, into.frame); gl.viewport(0, 0, into.w, into.h);
        use(name, [into.w, into.h]); set({ box: [0, 0, into.w, into.h], turn: 0, ...values }); bind(0, "art", from.tex); square();
      };
      pass(to.a, "bright", to.whole, { texel: [1 / w, 1 / h], floor_: scene.pale ? .84 : .62 });
      pass(to.b, "blur", to.a, { step_: [1 / to.a.w, 0] });
      pass(to.a, "blur", to.b, { step_: [0, 1 / to.a.h] });
      pass(to.c, "blur", to.a, { step_: [2 / to.a.w, 0] });
      pass(to.d, "blur", to.c, { step_: [0, 1.6 / to.c.h] });
      pass(to.c, "blur", to.d, { step_: [1.6 / to.c.w, 0] });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
      use("finish", [w, h]);
      set({ box: [0, 0, w, h], turn: 0, time: scene.time, pale: scene.pale, danger: scene.danger, flash: scene.flash, flare: scene.flare, bloom: scene.bloom, edge: scene.edge, zoom: scene.zoom });
      bind(0, "art", to.whole.tex); bind(1, "glow", to.a.tex); bind(2, "wide", to.c.tex);
      square();
    },
  };
}
