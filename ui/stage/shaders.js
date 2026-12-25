// What the stage is painted with. Colors are premultiplied all through, so that
// fire can add its light and smoke can cover in the same pass.
const head = `#version 300 es
precision highp float;`;

const noise = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float n = 0., a = .5; for (int i = 0; i < 4; i++) { n += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return n; }`;

export const quad = `${head}
in vec2 at;
uniform vec4 box;      // left, top, width, height in pixels
uniform vec2 screen;
uniform float turn;
out vec2 uv;
void main() {
  uv = at;
  vec2 half_ = box.zw * .5, p = (at - .5) * box.zw;
  float c = cos(turn), s = sin(turn);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + box.xy + half_;
  gl_Position = vec4(p / screen * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;

/* The place: the painting, the lantern's light on it, two mists, and the floor's shine. */
export const place = `${head}
in vec2 uv; out vec4 color;
uniform sampler2D art, was, fired;   // fired: the same place, painted as a great fire lights it
uniform sampler2D ledge; uniform vec3 ledgeIs;   // the painted floor before them: whether there is one, how far down it its edge is, and its height, both in its widths
uniform float hasFire;
uniform float mixed, time, pale, level, dusk, foot, end, ready, alone, own;   // own: the painting brings its floor
uniform vec4 crop, box;    // of the painting: left, top, width, height
uniform vec3 lamp, tint, hue, fireTint;
uniform vec2 lampAt, pane, fireAt;   // a great fire that lights the room: where, and in what color
uniform float dawnTo; uniform float dawn;   // how far the great lantern's light has run out over all that lies below it; under 0, where there is none
uniform float filled;   // how much of the great lantern on the summit burns, from its foot up
uniform float glow, storm, bare, lift_;     // how strong it is; whether the night has broken open; the foes' turn
${noise}
void main() {
  vec2 p = uv * box.zw;
  vec2 q = crop.xy + uv * crop.zw;
  float far_x = q.x;
  // In a picture by itself the wind goes through what hangs loose, and the fog goes on.
  if (alone > .5) { vec2 near_ = (p - lampAt) / box.w; float cloth = exp(-pow(near_.x * 6.5, 2.) - pow((near_.y + .14) * 6., 2.)); 
    // What is near goes by more than what is far, as if the eye drifted.
    float man = exp(-pow((near_.x - .055) * 7.5, 2.) - pow((near_.y + .08) * 4.6, 2.)), depth = max(max(smoothstep(.70, .92, uv.y), man * .72), smoothstep(.35, .85, uv.y) * .40) - .18;
    q += vec2(sin(time * .52) * .0070, sin(time * .37 + 1.) * .0030) * depth * vec2(crop.z, crop.w);
    // One wind, from the right: what hangs follows it late, the further from its root the later and the wider.
    float gust = .65 + .35 * sin(time * .7) + .5 * smoothstep(.75, 1., sin(time * .83 + 2.)), far2 = clamp(-near_.x * 9. + .3, 0., 1.6);
    q.x += (sin(time * 3.9 + near_.x * 40. + q.y * 30.) * .0062 + sin(time * 6.3 + q.y * 90. + near_.x * 60.) * .0022) * cloth * gust * (.5 + far2); q.y += sin(time * 3.9 + near_.x * 46.) * .0036 * cloth * gust * far2; }
  // Under its foot a place goes on in stone alone, folded to and fro, so that no second floor comes up out of the fold.
  if (own > .5 && q.y > .996) { float under = mod(q.y - .996, .40); q.y = .996 - (under < .20 ? under : .40 - under); }
  else if (alone > .5) q.y = min(q.y, 2. - q.y - .004);
  // On a wide page the clouds and the stones go on past the picture's left side, folded over and drawn out.
  if (dawn > -.5) { far_x = q.x; if (q.x < 0.) { float t_ = mod(-q.x / 1.7, .36); q.x = t_ < .18 ? t_ : .36 - t_; } }
  vec3 c = mix(texture(was, q).rgb, texture(art, q).rgb, mixed) * ready;
  // The deeper under a place, the less is seen of its stone: where it folds back there is only the dark.
  if (own > .5) c = mix(c, vec3(.020, .023, .030), smoothstep(1.02, 1.17, crop.y + uv.y * crop.w) * .97);
  // Where a picture is moved up past its foot, there is only night under it.
  if (alone > .5 && crop.y + crop.w > 1.002) c = mix(c, vec3(.030, .040, .046), smoothstep(.90, .995, crop.y + uv.y * crop.w));
  // The painted cloud itself goes by: two passes of it, each fading as it has gone too far.
  if (alone > .5) {
    vec3 low_ = texture(art, q, 4.5).rgb; float mask = smoothstep(.015, .055, low_.g - low_.r) * smoothstep(.07, .17, low_.g) * smoothstep(.80, .60, uv.y); vec2 off_ = (p - lampAt) / box.w; mask *= 1. - smoothstep(.45, 1.2, exp(-pow((off_.x - .055) * 6.0, 2.) - pow((off_.y + .16) * 3.4, 2.)) * 2.); mask *= smoothstep(.0, .035, c.g - c.r);
    if (mask > .01) { float t1 = fract(time * .085), t2 = fract(t1 + .5), w_ = abs(t1 * 2. - 1.); vec2 way = vec2(.085, .010) * vec2(crop.z, 1.) * (.6 + .8 * smoothstep(.1, .3, low_.g)); vec2 curl = (vec2(noise(uv * 9. + time * .09), noise(uv * 9. + 20. - time * .07)) - .5) * .024;
      // Only what is broad in it moves: what is drawn fine, a staff or an edge of stone, stays where it is and leaves no second one.
      vec3 fine = c - low_ * ready, c1 = texture(art, q + way * (t1 - .5) + curl, 4.5).rgb, c2 = texture(art, q + way * (t2 - .5) + curl, 4.5).rgb; c1 = mix(c, c1 * ready + fine, smoothstep(.005, .045, c1.g - c1.r)); c2 = mix(c, c2 * ready + fine, smoothstep(.005, .045, c2.g - c2.r)); c = mix(c, max(mix(c1, c2, w_), 0.), mask * mixed); }
  }
  // Where no lantern hangs yet, nothing lights the wall behind where it will.
  if (alone < .5) c *= mix(vec3(1.), vec3(.40, .55, .80), exp(-pow((uv.x - .5) / .24, 2.) - pow((p.y / foot - .42) / .34, 2.)) * .88 * (bare > .5 ? 1. : 1. - clamp(max(lamp.r, max(lamp.g, lamp.b)) * 1.25 - .06, 0., 1.)) * (1. - pale * .6));
  c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, .92) * hue;
  float d = distance(p, lampAt) / box.z, wide = box.z / box.w;
  float near = exp(-d * d * mix(5.5, 2.4, smoothstep(1., 1.8, wide)) );
  float own_ = max(lamp.r, max(lamp.g, lamp.b)), light = mix(.68, mix(.92, 1.50, clamp(own_, 0., 1.)), near) * level;
  if (pale > .5) light = mix(.72, 1.12, near) * mix(1., level, .35);
  // A picture by itself is lit as it was painted.
  light = mix(light, mix(.96, 1.10, near) * level, alone);
  c *= light;
  c += lamp * tint * near * mix(.10, .085, pale) * level * (1. - alone * .55);
  // The great lantern before it is lit: its glass is cold, and so is all it will shine on. The light climbs it from the wick.
  if (alone > .5 && filled < .999) {
    float l = dot(c, vec3(.33, .52, .15)), hot_ = smoothstep(.03, .20, c.r - c.b), side_ = .375 + .165 * smoothstep(.32, .0, q.y), glass_ = smoothstep(side_ - .018, side_ + .018, q.x) * smoothstep(.555, .50, q.y), rag = (fbm(vec2(q.x * 16., q.y * 10. - time * 1.6)) - .5) * .16;
    float up_ = mix(.50, -.16, clamp(filled * 1.25, 0., 1.)), there = smoothstep(up_ - .02, up_ + .05, q.y + rag) * step(.001, filled), run_ = clamp(filled * 1.9 - .75 - distance(q, vec2(.66, .55)) * .9, 0., 1.), own_lamp = smoothstep(.085, .03, distance(q * vec2(1., 1.4), vec2(.285, 1.057)));
    // Past its side the glow thins out into the night, with no edge to it.
    float halo_ = smoothstep(side_ - .10, side_ + .075, q.x + (fbm(q * 7.) - .5) * .05) * smoothstep(.60, .47, q.y), on_ = mix(run_, there, halo_ * halo_), edge_ = glass_ * hot_ * mix(.06, 1., smoothstep(.20, .46, l)) * exp(-pow((q.y + rag - up_ - .02) / .035, 2.)) * step(.001, filled) * step(filled, .98);
    vec3 cold_ = mix(c * vec3(.36, .46, .60), l * vec3(.10, .145, .19) + vec3(.004, .008, .012), hot_);
    c = mix(cold_, c, max(on_, own_lamp * hot_)) + vec3(1.2, .72, .26) * edge_ * .75;
    c += vec3(1., .5, .16) * exp(-dot((q - vec2(.66, .455)) * vec2(1., 1.5), (q - vec2(.66, .455)) * vec2(1., 1.5)) / .0022) * smoothstep(0., .04, filled) * (1. - smoothstep(.2, .5, filled)) * (.9 + .2 * sin(time * 40.));
  }
  // Its light runs out over the stone, the clouds and the land: with every greater tower further, and brighter.
  if (dawn > -.5) {
    vec2 to_ = (vec2(far_x, q.y) - vec2(.66, .27)) * vec2(1., 1.5); float r_ = length(to_), front_ = dawn * 2.1 * (1. + .22 * (fbm(vec2(far_x * 5., q.y * 9.) + 3.) - .5)), lit_ = smoothstep(front_, front_ * .45, r_) * step(.001, dawn);
    float l = dot(c, vec3(.33, .52, .15)), glass_ = smoothstep(.34, .42, q.x) * smoothstep(.52, .48, q.y) * smoothstep(.12, .34, c.r - c.b), sky_ = smoothstep(.66, .52, q.y) * (1. - glass_);
    c *= mix(mix(vec3(.62, .68, .80), vec3(1.), smoothstep(1., .3, filled)), vec3(1.), lit_);
    float much_ = lit_ * (1. - glass_) * (.40 + .60 * dawn) * (1. - .45 * smoothstep(.42, .75, l)); c = mix(c, l * (.22 + 1.22 * smoothstep(.05, .50, l)) * vec3(1.50, 1.02, .60), much_ * .74 * (1.15 - .3 * min(r_, 2.)));
    float ang_ = atan(to_.y, to_.x), beam_ = smoothstep(.46, .80, noise(vec2(ang_ * 5.5 + 20., time * .12)) * .7 + noise(vec2(ang_ * 13. + 7., time * .2)) * .42);
    c += vec3(1., .62, .26) * beam_ * lit_ * sky_ * smoothstep(.22, .50, r_) * exp(-r_ * .9) * (.05 + .20 * dawn);
    c += vec3(1., .56, .22) * exp(-r_ * r_ * 3.2) * lit_ * (1. - glass_) * (.03 + .05 * dawn);
    // While it runs, its edge is seen.
    c += vec3(1., .6, .24) * (l + .05) * exp(-pow((r_ - front_ * .82) / .10, 2.)) * smoothstep(1., .6, dawn / max(.001, dawnTo)) * step(.001, dawn) * .6;
  }
  if (alone > .5) {
    // The little lantern beats, and all it lights with it; high up someone's window comes and goes.
    float beat = sin(time * 7.3) * .5 + sin(time * 12.7 + 1.) * .3 + sin(time * 3.1) * .4, warm_ = smoothstep(.02, .20, c.r - c.b);
    c += c * vec3(1.1, .75, .35) * warm_ * beat * .13 + lamp * exp(-dot(p - lampAt, p - lampAt) / (box.w * box.w * .006)) * (.10 + .07 * beat);
    if (pane.x > 0.) { float lit = smoothstep(.15, .5, sin(time * .55) + .4 * sin(time * 1.7)); c *= 1. + exp(-dot((p - pane) / (box.w * .045), (p - pane) / (box.w * .045))) * (lit * 1.5 - .55) * smoothstep(.16, .34, c.g); }
  }
  // By day it is dawn: gold where light falls, and blue green where it does not. The far is pale and cool, the near dark.
  if (pale > .5 && alone < .5) {
    float l = dot(c, vec3(.3, .55, .15)); vec3 cool = l * vec3(.66, .92, 1.10) * vec3(.98, .96, 1.04), gold_ = l * vec3(1.26, 1.02, .74);
    float high = smoothstep(.95, .05, p.y / foot), sun = smoothstep(.30, .72, l + high * .10);
    c = mix(c, mix(cool, gold_, sun), .82); c *= mix(.80, 1.14, smoothstep(.22, .62, l)); c += vec3(.16, .09, .01) * high * sun;
    c *= mix(1., .74, smoothstep(foot * .92, foot * 1.10, p.y)); c += vec3(-.012, -.004, .022) * (1. - sun);
  }
  // A great fire lights stone after stone, on the sides that look at it, and the near ones most.
  float kept_ = 0.;   // what a great fire lights, the dark does not take back
  if (glow > .002) {
    vec2 to_ = (fireAt - p) / box.w; float far_ = dot(to_ * vec2(1.2, 1.), to_ * vec2(1.2, 1.)), side_ = to_.x > 0. ? 1. : -1.; vec2 s_ = vec2(side_ * crop.z * 5. / box.z, 0.);
    float l = dot(c, vec3(.33)), relief = clamp((dot(texture(art, q - s_).rgb, vec3(.33)) - dot(texture(art, q + s_).rgb, vec3(.33))) * 5. , -.6, 1.), fall = exp(-far_ * 5.5);
    float ragged = .82 + .36 * noise(vec2(p.x / 90., p.y / 70. - time * 3.)); 
    c += fireTint * (l * (3.4 + 2.0 * relief) + .03) * fall * glow * ragged * mix(1., .55, pale) * (1. - hasFire * .62);
    // Every arch and step as it was painted in that light; the nearer to the fire, the sooner and the stronger.
    if (hasFire > .5) { vec3 f_ = texture(fired, q).rgb; float fl = dot(f_, vec3(.40, .45, .15)), much = clamp(glow * (1.25 - .30 * sqrt(far_)) , 0., 1.) * ragged; vec3 lit_ = mix(fl * fireTint * 2.1, f_ * 1.12, smoothstep(.1, .6, fireTint.r - fireTint.b)); kept_ = clamp(much, 0., 1.); c = max(c, mix(c, lit_ + c * .30, clamp(much, 0., 1.) * mix(.95, .60, pale))); }
  }
  // Mist, lighter than what stands before it, so that the dark ones are seen.
  float fy = p.y / foot;
  float band = smoothstep(.28, .72, fy) * (1. - smoothstep(.98, 1.16, fy));
  float m1 = fbm(vec2(p.x / 210. + time * .018, p.y / 90. - time * .01));
  float m2 = fbm(vec2(p.x / 120. - time * .03, p.y / 60. + 9.));
  float mist = (1. - alone) * band * (.45 + .75 * m1) * (.6 + .5 * m2);
  if (alone > .5) { float drift = fbm(vec2(p.x / 300. + time * .06, p.y / 105. + time * .02)) * .62 + fbm(vec2(p.x / 190. + time * .22, p.y / 70. + 9.)) * .42, low = smoothstep(.30, .75, uv.y) * smoothstep(1.02, .8, uv.y); c += (vec3(.10, .15, .17) + lamp * .10 * near) * smoothstep(.40, .74, drift) * (low * 1.05 + .35) * (1. - .8 * clamp(dawn, 0., 1.)) * (1. - .75 * exp(-pow((p.x - lampAt.x - box.z * .09) / (box.z * .13), 2.) - pow((p.y - lampAt.y + box.w * .08) / (box.w * .16), 2.))); }
  vec3 air = pale > .5 ? mix(vec3(.62, .76, .80), vec3(.96, .84, .68), smoothstep(.75, .15, fy)) : mix(vec3(.21, .31, .34), lamp * .50 + vec3(.10, .14, .16), near * .55) * hue;
  c = mix(c, air * mix(1., level, .6), clamp(mist * mix(.74, .72, pale), 0., 1.));
  // Behind those who stand there the air holds the light, knee to brow, so that each is dark against it.
  if (alone < .5) { float up_ = exp(-pow((fy - .80) / .15, 2.)), broad_ = exp(-pow((p.x / box.z - .5) / .46, 4.)), thin = .62 + .6 * m1; vec3 lit_ = pale > .5 ? vec3(.30, .24, .15) : mix(vec3(.105, .185, .205), vec3(.235, .165, .095), clamp(near * .9 + .12, 0., 1.)) * hue; c += lit_ * up_ * broad_ * thin * mix(1., level, .4) * (1. - dusk * .8) * (1. - min(1., glow) * .5); }
  // Light falls in through a window that isn't seen, and moves with the clouds.
  if (alone < .5) { float slant = (p.x + p.y * .55) / box.w, ray = fbm(vec2(slant * 7. - time * .02, time * .05)) * smoothstep(.0, .25, uv.y) * smoothstep(1., .45, fy); c += mix(vec3(.13, .19, .22), vec3(.16, .15, .11), pale) * smoothstep(.42, .72, ray) * .8 * level; }
  // The lantern's light stands in the dust as a cone.
  if (alone < .5) { vec2 to_ = p - lampAt; float reach = max(to_.y, 0.) * .42 + box.z * .05, rag_ = (fbm(vec2(p.x / 26., p.y / 150. - time * .05)) - .47) * 1.5, cone = smoothstep(reach, reach * .12, abs(to_.x) * (1. + rag_)) * smoothstep(0., foot * .05, to_.y) * smoothstep(foot * 1.02, foot * .45, p.y), dust = .55 + .8 * fbm(vec2(p.x / 60. + time * .05, p.y / 80. - time * .04)); c += lamp * cone * dust * mix(.115, .05, pale) * level; }
  // The floor gives the lantern's light back.
  float under = (1. - alone) * smoothstep(foot * .985, foot * 1.03, p.y);
  float pool = exp(-pow((p.x - lampAt.x) / (box.z * .36), 2.)) * exp(-pow((p.y - foot * 1.012) / (foot * .055), 2.));
  c += lamp * pool * under * .22 * level * (.75 + .5 * noise(vec2(p.x / 26., p.y / 5.)));
  // The floor they stand on and the wall below its edge, as they were painted.
  if (ledgeIs.x > .5) {
    float wide_ = box.z * 1.02, lip = foot * 1.055; vec2 at_ = vec2((p.x + box.z * .01) / wide_, ((p.y - lip) / wide_ + ledgeIs.y) / ledgeIs.z);
    vec3 t = texture(ledge, clamp(at_, vec2(.002), vec2(.998))).rgb;
    // It was painted with a flame above it: that light is the lantern's own now, in its color, and gone when it is out.
    float l = dot(t, vec3(.4, .45, .15)), lit_ = smoothstep(.05, .26, t.r - t.b), down = clamp((p.y - lip) / (box.w - lip), 0., 1.), top_ = smoothstep(lip + 1., lip - 3., p.y);
    vec3 cold_ = l * mix(vec3(.60, .70, .74), vec3(.74, .76, .74), top_) * .72;
    t = mix(t * mix(1.35, 1.75, top_), cold_ + l * lamp * 2.1, lit_) * (.72 + .5 * level);
    t += lamp * l * near * mix(.55, 1.1, top_);
    if (pale > .5) t = mix(l * vec3(1.9, 2.05, 2.2), l * vec3(2.6, 2.2, 1.7), top_ * .8) * mix(1., .8, down) + .03;
    t *= 1. + lift_ * .35 * (1. - top_);
    c = mix(c, t, smoothstep(foot * .925, foot * .985, p.y + (fbm(vec2(p.x / 60., 3.)) - .5) * foot * .04));
  }
  // The ledge they stand on: worn slabs seen a little from above, up to its edge.
  if (alone + own + ledgeIs.x < .5) {
    float in2 = smoothstep(foot * .945, foot * .972, p.y + (fbm(vec2(p.x / 40., 3.)) - .5) * foot * .030);
    float far = clamp((p.y - foot * .95) / (foot * .10), 0., 1.), lean = (p.x - box.z * .5) * (1. + far * .28);
    float slab = lean / (foot * .25), cut = abs(fract(slab) - .5) * 2.;
    vec3 top = mix(vec3(.13, .145, .145), vec3(.27, .275, .26), fbm(vec2(lean / 30., p.y / 5.)) * 1.2) * (.80 + .30 * hash(vec2(floor(slab), 5.)));
    top *= mix(.55, 1., smoothstep(1., .965, cut)) * mix(.70, 1.18, far) * mix(.72, 1.9, pale) * (.72 + .5 * level);
    top += lamp * top * near * mix(1.1, .3, pale) + lamp * pool * .10 * mix(1., .5, pale);
    c = mix(c, top, in2 * .92);
  }
  // Below the ledge stands the tower's own wall, block on block.
  if (alone + own + ledgeIs.x < .5) {
    float unit = foot * .118, y = (p.y - foot * 1.065) / unit, row = floor(y), x = p.x / (unit * 2.5) + .5 * mod(row, 2.) + hash(vec2(row, 3.)) * .35, col = floor(x);
    vec2 in_ = vec2(fract(x), fract(y)), wob = vec2(noise(p / 13.) - .5, noise(p / 11. + 40.) - .5) * vec2(.030, .085);
    vec2 e = min(in_ + wob, 1. - in_ - wob) * vec2(2.5, 1.);
    float joint = mix(1., smoothstep(-.02, .15, min(e.x, e.y)), mix(1., .55, pale)), own = hash(vec2(col, row) + 7.), grain = fbm(p / 34. + own * 30.), fine = noise(p / 3.5);
    vec3 stone = mix(vec3(.105, .118, .122), vec3(.215, .222, .215), grain * grain * 1.5) * (.86 + .26 * own) * (.90 + .20 * fine);
    stone *= mix(.52, 1., joint);
    stone += vec3(.040, .040, .038) * smoothstep(.22, .04, in_.y + wob.y) * joint;          // the light lies on their upper edges
    stone *= mix(1., .62, smoothstep(.55, 1., in_.y));
    float down = (p.y - foot * 1.065) / (box.w - foot * 1.065);
    stone *= mix(1.25, .38, clamp(down * 1.5, 0., 1.)) * mix(.62, 1.9, pale) * (.75 + .45 * level);
    stone += lamp * stone * exp(-pow((p.x - lampAt.x) / (box.z * .5), 2.)) * smoothstep(.55, 0., down) * mix(.9, .22, pale);
    if (pale > .5) stone *= vec3(.58, .64, .76);
    c = mix(c, stone, smoothstep(foot * 1.046, foot * 1.054, p.y + (noise(p / 9.) - .5) * 7.));
    c += vec3(.10, .095, .08) * (1. + lamp * near) * exp(-pow((p.y - foot * 1.046 + (noise(p / 9.) - .5) * 7.) / 2.2, 2.)) * mix(1., 1.8, pale);
  }
  if (own > .5) { float down = clamp((p.y - foot * 1.05) / (box.w - foot * 1.05), 0., 1.); c *= mix(1., .80, down) * (1. + 1.0 * smoothstep(foot * 1.005, foot * 1.10, p.y) * (1. - pale));
    // What lies before their feet is the same place: the lantern catches the edges of its stones, and more so while the foes move.
    float l = dot(c, vec3(.33)), up_ = dot(texture(art, q - vec2(0., crop.w * 3.5 / box.w)).rgb, vec3(.33)), edge_ = clamp((dot(texture(art, q).rgb, vec3(.33)) - up_) * 6., 0., 1.), reach_ = exp(-pow((p.x - lampAt.x) / (box.z * .62), 2.)) * smoothstep(1.05, 0., down);
    c += lamp * (l * .9 + edge_ * .16) * reach_ * smoothstep(foot * .985, foot * 1.01, p.y) * (exp(-max(0., p.y - foot * 1.01) / (foot * .07)) * 1.1 + .30) * mix(.5, .85, lift_) * mix(1., .4, pale); c *= 1. + lift_ * .55 * smoothstep(foot * 1.04, foot * 1.16, p.y); c += lamp * c * pool * .5; }
  // Once the night has broken open, embers burn far behind it and the air is red.
  if (storm > .001 && alone < .5) { float l = dot(c, vec3(.33)), sky = smoothstep(foot * 1.0, foot * .30, p.y), beat = .75 + .25 * sin(time * 2.8) + .2 * noise(vec2(time * 3., p.x / 120.)); c = mix(c, l * vec3(1.05, .56, .50), storm * .66 * (.45 + .55 * sky)); c += vec3(.26, .045, .012) * storm * beat * exp(-pow((p.y - foot * .74) / (foot * .20), 2.)) * (.4 + .9 * fbm(vec2(p.x / 100. + time * .1, p.y / 60. - time * .35))); }
  c *= 1. - dusk * (1. - near * .75) * (1. - kept_ * .85);
  color = vec4(c, 1);
}`;

/* One who stands there: the painting bent on a net, so that it breathes. */
export const bodyVertex = `${head}
in vec2 at;
uniform float glowSide;
uniform vec4 box;      // the feet's middle, then the picture's width and height
uniform vec4 part;     // where the drawn body is in the picture: left, top, right, bottom
uniform vec2 screen;
uniform vec4 stir;     // breath, sway, wave, swell
uniform vec4 pose;     // lean, squash, turn, flip
uniform float time, flap, clock;
uniform vec4 limb[5];  // what hangs loose or turns by itself: its middle and its reach, by the drawn body
uniform vec4 loose[5]; // how far across and up it goes, how late, how often
uniform vec2 nudge[5]; // where it is put for a moment
uniform int limbs;
out vec2 uv; out float up, across;
void main() {
  uv = at; across = (at.x - part.x) / max(.01, part.z - part.x);
  up = clamp((part.w - at.y) / (part.w - part.y), 0., 1.);
  float side = (at.x - (part.x + part.z) * .5);
  vec2 p = vec2(side, at.y - part.w) * box.zw;
  float tall = (part.w - part.y) * box.w;
  float turn_ = fract(time / 6.2832), breath = turn_ < .375 ? -cos(turn_ / .375 * 3.1416) : turn_ < .44 ? 1. : cos((turn_ - .44) / .56 * 3.1416);
  p.y *= 1. + breath * stir.x * smoothstep(.1, .9, up);
  p.x *= 1. - breath * stir.x * .45 * up;
  p.x += sin(time - .5 - up * 1.7) * stir.y * tall * up * up;
  p.x += sin(time * 1.6 - at.y * 9.) * stir.z * tall * up;
  p.x *= 1. + stir.w * smoothstep(.0, .5, up) * (1. - smoothstep(.55, 1., up)) * (1.2 + .25 * sin(time * 3.));
  vec2 in_ = (at - part.xy) / (part.zw - part.xy);
  for (int i = 0; i < limbs; i++) {
    vec2 d = (in_ - limb[i].xy) / limb[i].zw; float f = exp(-dot(d, d) * 1.6), beat_ = sin(clock * loose[i].w - loose[i].z) + .35 * sin(clock * loose[i].w * 2.3 - loose[i].z * 1.7);
    p += f * (loose[i].xy * beat_ + nudge[i]) * tall;
  }
  // Wings beat: what is far from the middle and high goes up and down the most.
  float wing = smoothstep(.10, .46, abs(at.x - .5)) * smoothstep(.15, .55, up);
  p.y += flap * wing * tall * .30; p.x -= sign(p.x) * abs(flap) * wing * tall * .07;
  p *= vec2(1. + pose.y * .8, 1. - pose.y);
  p.x += pose.x * tall * pow(up, 1.4);
  float c = cos(pose.z * pose.w), s = sin(pose.z * pose.w);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  p.x *= pose.w;
  p += box.xy;
  gl_Position = vec4(p / screen * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;
export const body = `${head}
in vec2 uv; in float up, across; out vec4 color;
uniform sampler2D art, was, veins;
uniform float glow, glowSide, veined;   // a great fire near by: how strong, and on which side
uniform vec3 fireTint;
uniform float mixed, flash, burn, drain, level, pale, grey, clear, inner, side, shade, crack, clock, rushed;
uniform vec3 lamp, flare;
uniform vec2 grain;
${noise}
void main() {
  // The new pose is whole before the old one goes, so that neither is ever seen through.
  // The old one is drawn out along the way it goes, and the new one comes out of the same rush: never two at once.
  float rush = 4. * mixed * (1. - mixed) * rushed; vec4 c;
  if (rush > .02) {
    float far = rush * .062; c = vec4(0);
    for (int i = 0; i < 11; i++) { float j = float(i) / 10. - .5; vec2 at_ = uv + vec2(j * far, j * far * .10); c += (mixed < .5 ? texture(was, at_) : texture(art, at_)) / 11.; }
    float full = min(1., c.a * 1.35); c *= c.a > .001 ? full / c.a : 1.;
  } else c = mixed < .5 ? texture(was, uv) : texture(art, uv);
  float a = c.a;
  // The lantern's edge of light, on the side that looks at it.
  vec2 dir = vec2(side, -1.) * grain;
  float out1 = 1. - (mixed < .5 ? texture(was, uv + dir * 2.2).a : texture(art, uv + dir * 2.2).a), out2 = 1. - (mixed < .5 ? texture(was, uv + dir * 6.).a : texture(art, uv + dir * 6.).a);
  float edge = (1. - rush * .6) * a * (out1 * .85 + out2 * .4) * smoothstep(.02, .3, up + .15) * mix(1., .04, smoothstep(.36, .68, side < 0. ? uv.x : 1. - uv.x));
  edge *= (.35 + .9 * noise(uv * 17.)) * mix(.35, 1.1, smoothstep(.1, .95, up));
  float back_ = a * (1. - (mixed < .5 ? texture(was, uv + vec2(-side, -.5) * grain * 2.4).a : texture(art, uv + vec2(-side, -.5) * grain * 2.4).a)) * smoothstep(.05, .5, up);
  float deep = dot(c.rgb, vec3(.3, .55, .15));
  c.rgb += (vec3(.030, .024, .046) * a * smoothstep(.20, .02, deep / max(a, .01)) + vec3(.13, .23, .25) * back_ * 1.35) * (1. - shade) * (1. - pale * .7);
  c.rgb = mix(c.rgb, vec3(deep) * vec3(.72, .8, 1.), drain * .75 * smoothstep(-.1, .5, up + noise(uv * 9.) * .3));
  c.rgb *= mix(level, 1., .35) * (.86 + .22 * up);
  c.rgb += pale * a * .055;
  // A great fire lights the whole side that looks at it: brow, chest and leg, not the edge alone.
  if (glow > .002) {
    vec2 g_ = vec2(glowSide * grain.x, 0.); float open = 0.;
    for (int i = 1; i < 6; i++) { float j = float(i); vec2 at_ = uv + g_ * j * j * 2.6 + vec2(0., grain.y * j * 1.2); open += 1. - (mixed < .5 ? texture(was, at_) : texture(art, at_)).a; }
    open /= 5.; float front = smoothstep(-.1, 1.05, glowSide > 0. ? across : 1. - across), l0 = dot((mixed < .5 ? texture(was, uv - g_ * 3.) : texture(art, uv - g_ * 3.)).rgb, vec3(.33)), l1 = dot((mixed < .5 ? texture(was, uv + g_ * 3.) : texture(art, uv + g_ * 3.)).rgb, vec3(.33));
    float relief = clamp((l0 - l1) * 5. + .15, 0., 1.), lit = open * open * 1.15 + front * front * front * .22 + relief * front * .9; lit *= smoothstep(.0, .24, deep / max(a, .01));
    c.rgb *= mix(vec3(1.), vec3(.42, .36, .50), min(1., glow * 1.15) * (1. - clamp(lit * 1.3, 0., 1.)));
    float brow = 1. - (mixed < .5 ? texture(was, uv - vec2(0., grain.y * 5.)) : texture(art, uv - vec2(0., grain.y * 5.))).a; lit += brow * .8 * smoothstep(.5, 1., up);
    c.rgb += fireTint * (c.rgb * 3.0 + a * deep * .55) * lit * glow;
  }
  // The fire it swallowed glows by itself.
  float hot = smoothstep(.10, .35, c.r - c.b) * inner;
  c.rgb += c.rgb * hot;
  c.rgb += lamp * edge * mix(.85, .45, pale) * level * (1. - min(1., glow * 1.6) * .88);
  // Struck, it lights up in its own shape, and is no flat patch.
  float near_ = smoothstep(.46, .06, distance(vec2(side < 0. ? across : 1. - across, up), vec2(.10, .52)) + (noise(uv * 11.) - .5) * .16);
  // Two tones and no more, for a blink: its darks go to deep red and its lights to cream, so that folds and face stay.
  float tone_ = smoothstep(.09, .33, deep / max(a, .01)); vec3 duo = mix(flare * vec3(.17, .035, .04), flare * vec3(1.05, 1.02, .94), tone_) * a;
  c.rgb = mix(c.rgb, duo + flare * edge * .9, clamp(flash * mix(max(0., flash - .72) * 1.6, 1.05, near_), 0., 1.));
  c.rgb *= 1. - min(1., flash * 1.4) * (1. - near_) * .22;
  // Cracks that grow over it, with fire behind them.
  if (crack > 0. && veined > .5) {
    // Painted ones, that run on by jolts from the middle of its chest.
    vec2 m = (uv - vec2(.56, .42)) * vec2(1.02, 1.0) + .5; float far_ = distance(m, vec2(.5)) + (noise(uv * 16.) - .5) * .10, run = crack * .78;
    vec4 v = texture(veins, clamp(m, .003, .997)); float in_ = step(.0, m.x) * step(m.x, 1.) * step(0., m.y) * step(m.y, 1.), line = v.a * in_ * smoothstep(run, run - .05, far_), core = smoothstep(.35, .95, line) * smoothstep(run, run - .32, far_);
    c.rgb *= 1. - line * .55; c.rgb += (vec3(1.15, .34, .05) * line + vec3(1., .86, .52) * core * core) * a * 1.45;
  } else if (crack > 0.) {
    vec2 q = uv * vec2(6.5, 6.) + (vec2(noise(uv * 9.), noise(uv * 9. + 30.)) - .5) * .55; float one_ = 9., two_ = 9.; vec2 cell = floor(q);
    for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = cell + vec2(x, y); float r = distance(q, o + vec2(hash(o), hash(o + 7.))); if (r < one_) { two_ = one_; one_ = r; } else two_ = min(two_, r); }
    float line = smoothstep(.075 * crack + .01, 0., (two_ - one_) + noise(uv * 30.) * .03) * smoothstep(crack * 1.35, crack * 1.35 - .30, distance(uv, vec2(.58, .34)) + noise(uv * 14.) * .22) * step(.15, noise(uv * 11. + 3.));
    c.rgb = c.rgb * (1. - line * .5) + (vec3(1., .40, .07) * line + vec3(1., .80, .42) * line * line * .8) * a * 1.5;
  }
  // Against a great light, or with all lights out, only its shape is left, and what burns in it.
  float ember = smoothstep(.22, .55, max(c.r, c.g) - c.b * 1.1);
  ember = max(ember, smoothstep(.62, .85, min(c.g, max(c.r, c.b))));
  c.rgb = mix(c.rgb, c.rgb * mix(vec3(.10), vec3(1.25), ember) + (vec3(.075, .052, .115) * (.35 + 1.6 * deep) * a + lamp * edge * .30) * (1. - ember), shade);
  c.rgb = mix(c.rgb, vec3(deep) * .8, grey);
  // Going to ash, from the feet up.
  float n = fbm(uv * vec2(13., 11.)) * .55 + up * .75;
  float gone = burn * 1.45;
  float left = smoothstep(gone - .012, gone + .012, n);
  float glow = burn > 0. ? smoothstep(gone + .055, gone, n) * left : 0., black_ = burn > 0. ? smoothstep(gone + .34, gone + .05, n) : 0.;
  c.rgb *= 1. - black_ * .88; c *= left;
  c.rgb += (vec3(1., .36, .07) * glow + vec3(1., .85, .5) * glow * glow * glow) * a * 1.5;
  color = c * clear;
}`;

export const picture = `${head}
in vec2 uv; out vec4 color;
uniform sampler2D art;
uniform vec4 crop;
uniform vec3 lamp;
uniform vec3 tone;
uniform float level, clear, heat, soft;   // soft: how far out of sight's reach, in steps of the picture's own points
void main() {
  vec2 at_ = crop.xy + uv * crop.zw; vec4 c = texture(art, at_);
  // What is too near to be sharp is mixed from all about each point: a smaller copy drawn large would show its steps.
  if (soft > 0.) { vec2 one_ = soft * 1.6 / vec2(textureSize(art, 0)); float all = 1.; for (int i = 1; i < 17; i++) { float r = sqrt(float(i) / 16.), a = float(i) * 2.39996, w = 1. - r * r * .72; c += texture(art, at_ + vec2(cos(a), sin(a)) * r * one_ * 1.5, .5) * w; all += w; } c /= all; }
  c.rgb *= level * tone;
  float lit = dot(c.rgb, vec3(.33));
  c.rgb += lamp * lit * heat * 1.6 + vec3(1., .30, .06) * c.a * heat * heat * .32;
  color = c * clear;
}`;

/* The lantern's window and all its flames together, so that those of a color run into one fire. */
export const flames = `${head}
in vec2 uv; out vec4 color;
uniform vec4 box, glass;       // the quad, and the window in it: left, top, right, bottom, in its pixels
uniform float time, gap, base, first, unit, pale, surge;
uniform int count, slots;
uniform vec3 tintAll;          // what it bursts in
uniform vec4 fire[7];          // kind, height, seed, joined to the next
uniform vec3 tints[7];
${noise}
// A tongue of fire, as with a loaded brush: full at the wick, drawn out to a point. How deep within it, 0 at its edge.
float tongue(vec2 p, float h, float w, float kind, float seed) {
  float y = p.y / h; if (y < -.2 || y > 1.) return 0.;
  float fast = kind < .5 ? 2.6 : kind < 1.5 ? 1.0 : kind < 2.5 ? .7 : 1.4, wild = kind < .5 ? 1. : kind < 1.5 ? .55 : kind < 2.5 ? .30 : .65;
  float up_ = clamp(y, 0., 1.), sway = noise(vec2(seed * 7.3, y * 1.5 - time * fast)) - .5, curl = noise(vec2(seed * 3.1 + 9., y * 3.6 - time * fast * 1.8)) - .5;
  p.x += w * wild * (sway * 2.0 * up_ + curl * 1.1 * up_ * (1.2 - up_));
  float full = kind > .5 && kind < 1.5 ? .95 : 1.25, width = w * smoothstep(-.20, .20, y) * pow(1. - up_, full) * (kind > 1.5 && kind < 2.5 ? 1.05 : 1.55);
  return width < .5 ? 0. : max(0., 1. - abs(p.x) / width);
}
void main() {
  vec2 p = uv * box.zw;
  vec3 light = vec3(0), fires_ = vec3(0);
  float smoke = 0., body = 0.;
  for (int i = 0; i < count; i++) {
    float kind = fire[i].x, h = fire[i].y, seed = fire[i].z, x = first + gap * float(i);
    if (h <= .01) continue;
    vec2 q = vec2(p.x - x, base - p.y);
    float w = unit * 15. * mix(.7, 1., min(1., h));
    if (kind > 3.5) {
      // Shade: smoke that pours down from the wick.
      vec2 s = q; s.x += (noise(vec2(s.x * .05 + seed, s.y * .05 + time * .9)) - .5) * unit * 22.;
      float f = smoothstep(unit * 21., unit * 3., length((s - vec2(0, unit * 11.)) * vec2(1., .62)));
      f *= .65 + .5 * fbm(vec2(q.x * .07, q.y * .06 + time * .7) + seed);
      smoke = max(smoke, f * h * .55);
      light += vec3(.36, .16, .55) * smoothstep(.12, .3, f) * smoothstep(.65, .3, f) * h * .55;
      // And it burns the wrong way round: night within, violet along the edge.
      float tall_ = (base - glass.y) * h * .78, up_ = q.y / tall_, inner_ = max(tongue(q, tall_, w * 1.05, 0., seed), .85 * tongue(q - vec2(w * .55, 0), tall_ * (.5 + .1 * sin(time * 1.9 + seed)), w * .6, 0., seed + 2.3));
      float mark_ = noise(vec2(p.x / unit * .55 + seed * 5., p.y / unit * .12 - 5. + time * 1.5)) - .5, f_ = smoothstep(.02, .14, inner_ + mark_ * .08 * step(.001, inner_)) * smoothstep(1.02, .88, up_);
      vec3 own_ = mix(vec3(.74, .44, 1.12), vec3(.36, .15, .62), smoothstep(.08, .26, inner_)); own_ = mix(own_, vec3(.045, .020, .085), smoothstep(.24, .52, inner_ + mark_ * .10));
      fires_ = mix(fires_, own_, f_); body = max(body, f_); light += vec3(.42, .20, .72) * exp(-dot(q, q) / (unit * unit * 700.)) * .34 * h;
      continue;
    }
    // One beside another of its color is the greater for it, and their feet run together.
    float with_ = max(fire[i].w, i > 0 ? fire[i - 1].w : 0.), room_ = base - glass.y;
    float tall = room_ * h * mix(.70, .88, with_) * (kind < .5 ? 1. : kind < 1.5 ? .86 : kind < 2.5 ? .96 : .92);
    float side_ = fract(seed * 5.7) < .5 ? -1. : 1.;
    float deep_ = tongue(q, tall, w, kind, seed);
    deep_ = max(deep_, .8 * tongue(q - vec2(side_ * w * .52, 0), tall * (.52 + .12 * sin(time * 2.1 + seed * 4.)), w * .62, kind, seed + 2.3));
    if (kind < .5) deep_ = max(deep_, .8 * tongue(q + vec2(side_ * w * .60, 0), tall * (.40 + .12 * sin(time * 2.9 + seed)), w * .55, kind, seed + 5.1));
    float high_ = q.y / tall;
    if (fire[i].w > .5) for (int j = 0; j < 3; j++) {
      float at_ = (float(j) + 1.) / 4., s_ = seed + 1.7 * float(j) + 3.;
      deep_ = max(deep_, .85 * tongue(q - vec2(gap * at_, 0), tall * (.40 + .16 * noise(vec2(s_, time * 1.6))) * (j == 1 ? .85 : 1.), max(w * .8, gap * .24), kind, s_));
    }
    // Brush marks run up through it; its edge is rough.
    float mark = noise(vec2(p.x / unit * .55 + seed * 5., p.y / unit * .10 - 7. + time * 2.2)) - .5, grain_ = noise(p / unit * .6 + seed) - .5;
    float f = smoothstep(.02, .16, deep_ + (mark * .10 + grain_ * .06) * step(.001, deep_)) * smoothstep(1.02, .90, high_);
    float warm_ = deep_ * (1.18 - .50 * clamp(high_, 0., 1.)) + mark * .34;
    vec3 rim = kind > 2.5 ? mix(tints[i], vec3(.92, .60, .30), .55) * .85 : tints[i] * tints[i] * .80 + tints[i] * .10, heart = mix(tints[i], vec3(1., .97, .86), kind > 2.5 ? .9 : .80);
    // White burns like the rest: moonlit violet at its edge, silver within, and a warm heart.
    bool pale_ = kind > 2.5; if (pale_) { rim = vec3(.30, .30, .52); heart = vec3(1.08, 1.03, .92); }
    vec3 own = mix(rim, pale_ ? vec3(.62, .66, .86) : tints[i] * 1.12, smoothstep(.06, .40, warm_)); own = mix(own, heart * (pale_ ? 1. : 1.15), smoothstep(.44, .80, warm_));
    if (pale_) f *= mix(.55, 1., smoothstep(.04, .34, deep_));
    fires_ = mix(fires_, own, f); body = max(body, f);
    float r = length((q - vec2(0, tall * .35)) / vec2(1., 1.25));
    light += (kind > 2.5 ? vec3(.62, .68, .95) : tints[i]) * exp(-r * r / (unit * unit * 900.)) * .50 * h;
  }
  // Embers at the wicks that wait.
  for (int i = count; i < slots; i++) {
    vec2 q = vec2(p.x - first - gap * float(i), base - p.y - unit * 1.5);
    float r = length(q) / unit, beat = .75 + .25 * sin(time * 1.7 + float(i) * 2.);
    light += vec3(1., .36, .08) * (exp(-r * r * .16) * .9 + exp(-r * .22) * .16) * beat;
  }
  // The old glass: dark, sooty, and taking the color of what burns behind it.
  vec2 g = (p - glass.xy) / (glass.zw - glass.xy);
  float in_ = step(0., g.x) * step(g.x, 1.) * step(0., g.y) * step(g.y, 1.);
  float soot = fbm(p / unit * .055);
  float rimmed = min(min(g.x, 1. - g.x) * (glass.z - glass.x), min(g.y, 1. - g.y) * (glass.w - glass.y)) / unit;
  vec3 pane = vec3(.032, .044, .050) * (1. + soot) + light * (.20 + .28 * soot) + vec3(1., .9, .8) * smoothstep(1.6, .0, rimmed) * .05;
  float streak = smoothstep(.055, .0, abs(g.x - g.y * .16 - .16)) + .6 * smoothstep(.02, .0, abs(g.x - g.y * .16 - .235));
  pane += vec3(.6, .75, .8) * streak * .045;
  float cover = in_ * .90;
  vec3 c = pane * cover + light * (1. - cover) * mix(1., .55, pale);
  float a = cover + (1. - cover) * pale * clamp(dot(light, vec3(.3)), 0., .5);
  c = c * (1. - smoke * .95) + vec3(.045, .025, .07) * smoke; a = max(a, smoke * .95);
  c = mix(c, fires_ * 1.12, body); a = max(a, body);
  vec3 blind = mix(tintAll, vec3(1., .95, .82), smoothstep(.35, 1.0, surge));
  c += blind * surge * (in_ * (.30 + .75 * exp(-pow(length((p - mix(glass.xy, glass.zw, vec2(.5, .62))) / ((glass.zw - glass.xy) * vec2(.42, .7))), 2.))) + .5 * exp(-pow(length((p - box.zw * vec2(.5, .55)) / (box.zw * .42)), 2.) * 2.));
  color = vec4(c, clamp(a + surge * in_, 0., 1.));
}`;

/* Everything that flares and is gone, one kind a number. */
export const effect = `${head}
in vec2 uv; out vec4 color;
uniform int kind;
uniform float part, seed, time, clear, pale, ratio;    // how far it has come, 0 to 1
uniform vec3 one, two;
uniform vec2 more;
${noise}
void main() {
  vec2 p = uv * 2. - 1.;
  vec3 c = vec3(0); float a = 0.;
  if (kind == 0) {                                   // a glow
    float f = exp(-dot(p, p) * 4.) - .018; c = one * max(f, 0.);
  } else if (kind == 1) {                            // a ring running out
    float r = length(p), go = part * .86, n = noise(p / max(r, .001) * 7. + seed + time * 1.5), n2 = noise(p / max(r, .001) * 19. - seed), w = mix(.035, .010, part);
    float out_ = r - go, f = (out_ < 0. ? smoothstep(w * .5, 0., -out_) : smoothstep(w + .13 * n * n2 * 2., 0., out_)) * (1. - part) * smoothstep(.22, .45, n + n2 * .3); c = mix(one, two, f * f) * f * 1.5;
  } else if (kind == 2) {                            // a brush stroke of fire
    float x = uv.x, bend = sin(x * 3.14159) * .34, y = p.y + bend - .16;
    float head_ = part * 1.7, tail = part * 1.7 - .72;
    float along = smoothstep(tail - .25, tail + .25, x) * (1. - smoothstep(head_ - .10, head_, x));
    float w = .30 * pow(sin(clamp(x, .001, .999) * 3.14159), .65) * mix(1., .55, part);
    float hair = noise(vec2(x * 5. + seed, p.y * 24. + seed * 3.)), hair2 = noise(vec2(x * 16. + seed, p.y * 60.));
    float f = smoothstep(w, w * .45, abs(y) + (hair - .35) * .16) * along * mix(1., hair2 * 1.4, .45);
    float heart = smoothstep(w * .42, 0., abs(y)) * along;
    c = one * f * 1.5 + two * heart * 1.6; a = f * .5;
  } else if (kind == 3 || kind == 4) {               // fire along the floor, its front to the right; or a stand of it in one place
    float up = 1. - uv.y, wave = kind == 3 ? 1. : 0., grow = smoothstep(0., .22, part), gone = smoothstep(.50, 1., part), t = time * 1.25;
    // Measured in its own height, so that no tongue is drawn wide.
    float many = wave > .5 ? clamp(1. / max(ratio, .16), 2.5, 6.) : 1.35, x = uv.x * many + seed * 7., v = up * max(1., ratio * many * .62), side_ = wave > .5 ? smoothstep(0., .26, uv.x) * smoothstep(1., .74, uv.x) : pow(max(0., 1. - p.x * p.x), 1.4);
    // The air pulls it about, more the higher it is.
    x += (fbm(vec2(x * 1.7, v * 1.5 - t * 1.3)) - .47) * 1.1 * up + (noise(vec2(x * 6., v * 4.5 - t * 3.6)) - .5) * .16 * up;
    float tip = noise(vec2(x * 3.4, t * .8)), tip2 = noise(vec2(x * 8. + 9., t * 1.3)), high_ = side_ * mix(.35, 1., grow) * (1. - gone * .45) * (.20 + .66 * tip * tip * (.6 + .8 * tip2) + .26 * tip2), at_ = up / max(high_, .02);
    float tear = fbm(vec2(x * 4.2, v * 3.2 - t * 2.6)), lick = 1. - abs(2. * noise(vec2(x * 7.5 + 3., v * 3. - t * 2.9)) - 1.), dab = noise(vec2(x * 26., v * 9. - t * 4.));
    float f = 1. - at_ + (tear - .47) * 1.7 * smoothstep(.0, .8, at_) - gone * (.2 + .9 * smoothstep(.35, .65, tear)); f *= smoothstep(0., .25, side_);
    float edge = smoothstep(0., .13, f + (dab - .5) * .06), heat = clamp(f * .72 + (lick - .55) * .55 + (dab - .5) * .16 - up * .35, 0., 1.);
    // From the dark of its edges to the white of its heart, in strokes and not in bands.
    bool warm_ = one.r > one.b; vec3 deep = one * (warm_ ? vec3(.66, .34, .30) : vec3(.40, .52, .82)), mid = warm_ ? mix(one, two, .30) * vec3(1.05, .86, .42) : mix(one, two, .22), heart_ = warm_ ? vec3(1.05, .86, .46) : two;
    c = mix(deep, one * (warm_ ? vec3(1., .80, .55) : vec3(1.)), smoothstep(.04, .26, heat)); c = mix(c, mid, smoothstep(.22, .46, heat)); c = mix(c, heart_, smoothstep(.48, .80, heat));
    c *= edge * smoothstep(0., .03, up) * (.84 + .30 * dab); a = edge * smoothstep(0., .03, up) * (.38 + .34 * smoothstep(.1, .5, heat));
  } else if (kind == 15) {                           // two rows of teeth that close
    float row = p.y < 0. ? 1. : -1., y = abs(p.y), shut = smoothstep(0., .22, part), gum = mix(1.05, .52, shut) - p.x * p.x * .30, n = p.x * 3.1 + (row > 0. ? .5 : 0.), at_ = abs(fract(n) - .5) * 2.;
    float size_ = .60 * (1. - p.x * p.x * .6) * (.70 + .5 * hash(vec2(floor(n), row + seed))), thin = clamp(1. - at_ * 1.45, 0., 1.), point = gum - size_ * pow(thin, .8), body_ = smoothstep(point - .01, point + .05, y) * smoothstep(gum + .02, gum - .34, y) * smoothstep(0., .10, thin);
    float left = 1. - smoothstep(.36, 1., part), heart = smoothstep(.10, .75, thin) * smoothstep(gum - .05, gum - .45, y);
    float f = body_ * left * smoothstep(1., .75, abs(p.x)); c = mix(one * .8, two, heart) * f * 1.15; a = f * .5;
  } else if (kind == 5) {                            // a dome woven of blue flame; struck, it gives way where it is struck
    vec2 q = vec2(p.x, 1. - uv.y); float hitAt = length(q - vec2(.80, .46)), wave = part * 1.9, press = more.x * (1. - part) * exp(-hitAt * hitAt * 9.);
    q *= 1. + press * .20; float r = length(q), ang = atan(q.y, q.x);
    // Tongues that climb from the ground to the top, eight of them.
    float sway = (fbm(vec2(ang * 2.4 + seed, r * 3. - time * 1.4)) - .47) * .22, body_ = r + sway * smoothstep(.0, .5, q.y), strand = abs(fract(ang * 2.55 + seed + sway * 1.6) - .5) * 2., low = 1. - smoothstep(.10, 1., q.y);
    float shell = smoothstep(.20, .0, abs(body_ - .80)) * (.35 + .65 * smoothstep(.25, .95, strand)), rim = smoothstep(.045, 0., abs(body_ - .885)) * (.5 + .5 * noise(vec2(ang * 9., time * 2.))), veil_ = step(body_, .86) * (.05 + .20 * low * strand + .10 * r * r);
    // Glass over it: two streaks of light.
    float streak = smoothstep(.022, 0., abs(r - .72)) * smoothstep(.34, .0, abs(ang - 2.15)) + .7 * smoothstep(.014, 0., abs(r - .64)) * smoothstep(.20, 0., abs(ang - 2.05));
    float ripple = more.x * smoothstep(.09, 0., abs(hitAt - wave * .55)) * (1. - part) * step(r, .93) + more.x * exp(-hitAt * hitAt * 26.) * (1. - part);
    float rise = smoothstep(0., .10, more.x > 0. ? 1. : part * 5.5 - q.y * .95), f = (shell * (.45 + .75 * low) + rim * .8 + veil_) * rise * smoothstep(1., .93, r);
    f *= mix(.42, 1., smoothstep(.34, .74, length(vec2(q.x * 1.1, (q.y - .45) * 1.2)))); c = mix(one * vec3(.55, .75, 1.), mix(one, two, .75), clamp(shell * strand * .8 + rim * .8, 0., 1.)) * f + two * (streak * .75 + ripple * .9) * rise; a = clamp(f * .42, 0., .6);
    c *= smoothstep(0., .07, uv.x) * smoothstep(1., .93, uv.x) * smoothstep(1., .985, uv.y); a *= smoothstep(0., .07, uv.x) * smoothstep(1., .93, uv.x) * smoothstep(1., .985, uv.y);
  } else if (kind == 6) {                            // a shadow on the floor
    float f = smoothstep(1., .1, length(p)); a = f * f * .62; color = vec4(0, 0, 0, a * clear); return;
  } else if (kind == 7) {                            // rays out of the lantern
    float r = length(p); vec2 d = p / max(r, .001);
    float n = noise(d * 6. + seed + part * .9) * noise(d * 13. - seed + 40.) * 2.2;
    float f = n * smoothstep(1., .05, r) * smoothstep(.02, .12, r); c = mix(one, two, f) * f;
  } else if (kind == 8) {                            // a ring of flame rising from the feet
    float up = 1. - uv.y, y = up - part * .62, n = noise(vec2(p.x * 6. + seed, up * 7. - time * 3.));
    float e = abs(y - .12 - (1. - p.x * p.x) * -.10);
    float f = smoothstep(.17, .0, e + (n - .5) * .10) * smoothstep(1., .15, abs(p.x)) * sin(part * 3.14159);
    c = mix(one, two, smoothstep(.5, 1., f)) * f * 1.4;
  } else if (kind == 9) {                            // smoke
    float n = fbm(p * 1.7 + vec2(seed, seed + time * .3)), f = smoothstep(1., .1, length(p) + (n - .5) * .9) * (1. - part);
    c = one * f * .55; a = f * .55;
  } else if (kind == 10) {                           // a wide sweep over the floor
    vec2 q = vec2(p.x, (p.y - .25) * 1.5); float r = length(q), t = (atan(q.x, -q.y) / 3.14159 + 1.) * .5;
    float head_ = part * 1.55, along = smoothstep(head_ - .62, head_ - .1, t) * (1. - smoothstep(head_ - .06, head_, t));
    float n = noise(vec2(t * 9. + seed, r * 26.)), w = .20 * sin(clamp(t, 0., 1.) * 3.14159);
    float f = smoothstep(w, w * .3, abs(r - .74) + (n - .4) * .13) * along;
    c = mix(one, two, smoothstep(.4, 1., f)) * f * 1.7; a = f * .45;
  } else if (kind == 11) {                           // cracks of a wound
    float n = fbm(vec2(p.x * 2. + seed, p.y * 2.5)) - .5, f = smoothstep(.10 * sin(uv.y * 3.14), .0, abs(p.x + n * .55)) * smoothstep(part * 3., part * 3. - .4, uv.y);
    f *= 1. - smoothstep(.55, 1., part); c = mix(one, two, f) * f * 1.6; a = f * .5;
  } else if (kind == 12) {                           // air drawn in, toward the left middle
    float r = length(p); vec2 d = p / max(r, .001); float curl = r * 1.3, s_ = sin(curl), k = cos(curl); d = vec2(d.x * k - d.y * s_, d.x * s_ + d.y * k);
    float thread = noise(d * 11. + seed + part * 1.4) * .7 + noise(d * 23. + seed) * .3, run = noise(vec2(r * 2.6 + time * 4.5, thread * 5. + seed));
    float f = smoothstep(.55, .78, thread) * smoothstep(.30, .80, run) * smoothstep(1., .55, r / (1. - part * .62)) * smoothstep(.06, .35, r) * smoothstep(0., .16, part) * smoothstep(1., .72, part); c = one * f * .30;
  }
  else if (kind == 13) {                             // a flame that flies, its head to the right
    float x = uv.x, n = noise(vec2(x * 5. + time * 9. + seed, p.y * 2.5)) - .5, n2 = noise(vec2(x * 13. + time * 15., p.y * 6. + seed)) - .5;
    float y = p.y + (n * 1.5 + n2 * .8) * (1.05 - x), w = .50 * smoothstep(0., .82, x) * sqrt(max(0., 1. - pow(max(0., (x - .80) / .19), 2.)));
    float f = w > 0. ? smoothstep(w, w * .15, abs(y)) * smoothstep(.05, .75, x + n * .5 + n2 * .7) : 0.;
    float heart = w > 0. ? smoothstep(w * .5, 0., abs(y)) * smoothstep(.45, .85, x) : 0.;
    c = one * f * 1.5 + two * heart * 1.3; a = f * .45;
  } else if (kind == 14) {                           // three teeth or claws, one beside the other
    for (int i = 0; i < 3; i++) {
      float j = float(i) - 1., y = uv.y * 1.25 - part * .0 - abs(j) * .10 - .02, x = p.x - j * .46 + sin(y * 2.6) * .16 - .08, w = .115 * sin(clamp(y, 0., 1.) * 3.14159) * (1. - part * .5);
      float down_ = smoothstep(part * 4.5 + .1, part * 4.5 - .15, y), n = noise(vec2(x * 30., y * 9.) + seed);
      float f = w > .001 ? smoothstep(w, w * .3, abs(x) + (n - .5) * .03) * down_ : 0.;
      c += one * f * 1.5 + two * (w > .001 ? smoothstep(w * .45, 0., abs(x)) * down_ : 0.) * 1.5; a = max(a, f * .6);
    }
  }
  else if (kind == 16) {                             // the lantern bursting: white heart, orange, dark red, and night around it
    float r = length(p); vec2 d = p / max(r, .001); float t = smoothstep(0., .16, part), fade_ = 1. - smoothstep(.25, 1., part);
    float ray = noise(d * 5. + seed) * .6 + noise(d * 14. - seed) * .4, reach = mix(.35, 1., t) * (.62 + .62 * ray), x = r / max(reach, .01);
    float grainy = fbm(p * 5. + d * part * 3. + seed);
    x += (grainy - .47) * .38 * smoothstep(.08, .4, r);
    float heart = smoothstep(.20, .02, x) * (1. - smoothstep(.12, .55, part)), mid = smoothstep(.52, .16, x), far = smoothstep(.98, .42, x);
    vec3 deep = one * (one.r > one.b ? vec3(.46, .20, .16) : vec3(.22, .34, .55));
    c = deep * far * .75 * fade_ + one * mid * 1.05 * fade_ * (.75 + .5 * grainy) + (mix(one, two, .6) * smoothstep(.34, .08, x) * .9 + vec3(1., .95, .78) * heart * 1.5) * fade_;
    a = clamp(far * .50 * fade_ + mid * .25, 0., .8) * fade_;
  }
  else if (kind == 17) {                             // a fan of light that opens and slowly turns
    float r = length(p), ang = atan(p.y, p.x) + part * .55, open = smoothstep(0., .20, part), gone_ = 1. - smoothstep(.55, 1., part), n = noise(vec2(floor((ang + 3.1416) * 11. / 6.2832), seed));
    float ray = abs(fract((ang + 3.1416) * 11. / 6.2832) - .5) * 2., wide_ = mix(.45, .72, n), f = smoothstep(1. - wide_ * open, 1., ray) * smoothstep(mix(.2, mix(.72, 1., n), open), .04, r) * (.72 + .45 * fbm(vec2(ang * 9., r * 3. - time * .8)));
    c = mix(one, two, smoothstep(.45, 0., r)) * f * gone_ * .50; a = f * gone_ * .10;
  } else if (kind == 21) {                           // rays that keep their root in the lantern, each with its own length, breadth and hour
    float r = length(p), ang = atan(p.y, p.x), sum_ = 0.;
    for (int i = 0; i < 11; i++) {
      float n = float(i), h1 = hash(vec2(n, seed)), h2 = hash(vec2(n + 9., seed)), h3 = hash(vec2(n + 23., seed)), at_ = (n + h1 * .8) / 11. * 6.2832 + part * .10 * (h2 > .5 ? 1. : -1.);
      float d = abs(mod(ang - at_ + 3.1416, 6.2832) - 3.1416), wide_ = mix(.035, .13, h2 * h2), long_ = mix(.38, 1., h3), open = smoothstep(.04 * h1, .14 + .06 * h1, part), gone_ = smoothstep(.95, .45, part + h1 * .40 - .20);
      sum_ += exp(-d * d / (wide_ * wide_)) * smoothstep(max(.03, long_ * open), 0., r) * smoothstep(0., .02, open) * gone_ * (.55 + .45 * h3);
    }
    float dust = .72 + .5 * fbm(p * 5. + vec2(time * .3, -time * .2)), core = exp(-r * r * 60.) * smoothstep(0., .08, part) * smoothstep(1., .35, part);
    c = mix(one, two, smoothstep(.40, .0, r)) * sum_ * dust * .46 + vec3(1., .95, .80) * core * 1.3 + one * exp(-r * r * 9.) * smoothstep(0., .08, part) * smoothstep(.8, .25, part) * .30;
  } else if (kind == 18) {                           // a wave of light along the floor; more.x: which way it runs
    float x = more.x > 0. ? uv.x : 1. - uv.x, up = 1. - uv.y, n = noise(vec2(uv.x * 16. + seed, up * 5. - time * 5.)), crest = smoothstep(0., .80, x) * smoothstep(1., .93, x), high_ = crest * (.45 + .55 * n);
    float f = smoothstep(high_, high_ * .30, up) * crest * (1. - smoothstep(.75, 1., part)); c = mix(one * vec3(.9, .62, .4), two, smoothstep(.35, .95, f * x + (n - .5) * .3)) * f * 1.3; a = f * .5;
  } else if (kind == 19) {                           // a candle by the wall that wakes and goes out again
    float up = 1. - uv.y, t = smoothstep(0., .08, part) * (1. - smoothstep(.78, 1., part)), bend = (noise(vec2(time * 3. + seed, up * 2.)) - .5) * up * .7, w = .40 * sqrt(max(0., up)) * (1. - up) * 1.9;
    float f = smoothstep(w, w * .4, abs(p.x + bend)) * smoothstep(t, t * .8, up) * step(.01, t); c = mix(one, two, smoothstep(w, 0., abs(p.x + bend)) * (1. - up)) * f * 1.4; a = f * .6;
  }
  color = vec4(c * clear, a * clear);
}`;

/* A painted flame, stroke or puff in ivory and grey: it is given its color here, torn as it goes, and shown from its foot or along its length. */
export const paint = `${head}
in vec2 uv; out vec4 color;
uniform sampler2D art, was;
uniform float part, seed, time, clear, mixed, flip, wild, rise, along, airy, floored;   // airy: it comes out of a hole, not off a floor
uniform vec4 bend;     // a stroke drawn round: from which angle to which, its reach, and how broad
uniform vec4 cropWas, cropArt; // where the drawn part is in each
uniform vec3 one, two;
${noise}
void main() {
  vec2 q = vec2(flip > .5 ? 1. - uv.x : uv.x, uv.y); float up = 1. - uv.y, far = uv.x;
  if (bend.w > 0.) { vec2 m = uv * 2. - 1.; far = (bend.x - atan(-m.y, m.x)) / (bend.x - bend.y); if (far < 0. || far > 1.) discard; float w_ = bend.w * pow(far, .75) * (1. - smoothstep(.94, 1., far) * .6); q = vec2(far, (length(m) - bend.z * mix(1.08, .96, far)) / max(w_, .001) + .5); if (q.y < 0. || q.y > 1.) discard; }
  vec2 d = vec2(noise(vec2(uv.x * 5. + seed, uv.y * 4. + time * 2.6)) - .5, noise(vec2(uv.x * 6., uv.y * 5. + time * 3.4 + seed)) - .5);
  q += d * wild * vec2(.13, .09) * smoothstep(.0, .5, up + along);
  q = clamp(q, .004, .996);
  vec4 t = mix(texture(was, mix(cropWas.xy, cropWas.zw, q)), texture(art, mix(cropArt.xy, cropArt.zw, q)), mixed);
  float l = t.a > .01 ? clamp(dot(t.rgb, vec3(.33)) / t.a, 0., 1.) : 0., tear = fbm(uv * 7. + seed + vec2(0., time * .8));
  // The hottest is low down and small; toward the tips it reddens. Its foot is no line.
  if (airy < .5 && along <= 0. && floored > .5) { l *= mix(1., .64, smoothstep(.10, .66, up)); l = min(l, mix(1., .74, smoothstep(.16, .30, abs(uv.x - .5)))); }
  // It climbs, then comes apart.
  float shown = 1.; if (rise > 0.) shown *= smoothstep(0., .22, part / rise * 1.25 - up + (tear - .5) * .35);
  if (along > 0.) shown *= smoothstep(0., .10, part / along * 1.15 - far) * mix(1., smoothstep(part * 1.7 - 1.05, part * 1.7 - .60, far), .8);
  if (bend.w > 0.) l = clamp(l * mix(.40, 1.20, far) + smoothstep(.80, .98, far) * .22, 0., 1.);
  float gone = smoothstep(.45, 1., part), left = smoothstep(gone * 1.05 - .12, gone * 1.05 + .06, tear * .85 + l * .30 + .02 - up * gone * .25);
  float a = t.a * shown * (gone > 0. ? left : 1.);
  if (floored > .5) a *= smoothstep(0., .10, uv.x + (tear - .5) * .05) * smoothstep(1., .90, uv.x + (tear - .5) * .05);
  if (floored > .5 && airy < .5) { float foot_ = .055 * noise(vec2(uv.x * 9. + seed, time * 2.)) + .035 * noise(vec2(uv.x * 27. - seed, time * 3.)) + .30 * (uv.x - .5) * (uv.x - .5); a *= smoothstep(foot_ - .012, foot_ + .035, up); }
  if (airy > .5) a *= smoothstep(.0, .22, up + (tear - .5) * .30) * smoothstep(.52, .20, abs(uv.x - .5) + max(0., .30 - up) * .9);
  bool warm_ = one.r > one.b; float heat = clamp(l * 1.12 - gone * .35 + (noise(uv * 23. + seed) - .5) * .08, 0., 1.);
  vec3 dark_ = one * (warm_ ? vec3(.20, .10, .10) : vec3(.12, .20, .34)), deep = one * (warm_ ? vec3(.72, .34, .24) : vec3(.42, .56, .86)), mid = warm_ ? mix(one, two, .35) * vec3(1.05, .82, .40) : mix(one, two, .30);
  vec3 c = mix(dark_, deep, smoothstep(.04, .22, heat)); c = mix(c, one, smoothstep(.18, .40, heat)); c = mix(c, mid, smoothstep(.38, .62, heat)); c = mix(c, two * 1.08, smoothstep(.62, .92, heat));
  color = vec4(c * a, a * mix(.90, .55, smoothstep(.3, .8, heat))) * clear;
}`;

export const sparkVertex = `${head}
in vec2 at;
in vec4 where;     // x, y, length, width
in vec4 tone;      // color and strength
in vec2 spin;      // cosine and sine
uniform vec2 screen;
out vec2 uv; out vec4 shade;
void main() {
  uv = at * 2. - 1.; shade = tone;
  vec2 p = (at - .5) * where.zw;
  p = vec2(p.x * spin.x - p.y * spin.y, p.x * spin.y + p.y * spin.x) + where.xy;
  gl_Position = vec4(p / screen * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;
export const spark = `${head}
in vec2 uv; in vec4 shade; out vec4 color;
void main() {
  float r = dot(uv, uv); if (r > 1.) discard;
  float f = (1. - r); f *= f;
  // Below zero it is ash: it covers, and gives no light.
  float s = abs(shade.a);
  color = shade.a < 0. ? vec4(shade.rgb * f * s, f * s) : vec4(mix(shade.rgb, vec3(1., .95, .82), f * f * .7) * f * s, f * s * .15);
}`;

export const bright = `${head}
in vec2 uv; out vec4 color; uniform sampler2D art; uniform vec2 texel; uniform float floor_;
void main() {
  vec2 q = vec2(uv.x, 1. - uv.y);
  vec3 c = vec3(0);
  for (int x = -1; x < 2; x += 2) for (int y = -1; y < 2; y += 2) c += texture(art, q + vec2(x, y) * texel).rgb;
  c *= .25; float l = max(c.r, max(c.g, c.b));
  color = vec4(c * smoothstep(floor_, floor_ + .45, l) * min(1., 1.6 / max(l, .001)), 1);
}`;
export const blur = `${head}
in vec2 uv; out vec4 color; uniform sampler2D art; uniform vec2 step_;
void main() {
  vec2 q = vec2(uv.x, 1. - uv.y);
  vec3 c = texture(art, q).rgb * .227;
  c += (texture(art, q + step_ * 1.385).rgb + texture(art, q - step_ * 1.385).rgb) * .316;
  c += (texture(art, q + step_ * 3.231).rgb + texture(art, q - step_ * 3.231).rgb) * .070;
  color = vec4(c, 1);
}`;
export const finish = `${head}
in vec2 uv; out vec4 color;
uniform sampler2D art, glow, wide;
uniform vec2 screen;
uniform float time, pale, danger, flash, bloom, edge;
uniform vec3 flare, zoom;   // zoom: toward where, and how much
${noise}
void main() {
  vec2 q = zoom.xy + (uv - zoom.xy) / zoom.z; q.y = 1. - q.y;
  vec3 c = texture(art, q).rgb;
  c += (texture(glow, q).rgb * .75 + texture(wide, q).rgb * .85) * bloom;
  vec2 v = uv - .5;
  float dark = smoothstep(.32, .86, length(v * vec2(1.05, .95)));
  c *= 1. - dark * mix(.55, .22, pale) - edge * smoothstep(.12, .62, length(v));
  c = mix(c, vec3(.55, .02, .0), danger * smoothstep(.22, .72, length(v)));
  c = mix(c, flare, flash);
  // Too bright is brought down whole, so that fire stays the color of fire and only its heart goes white.
  float most = max(c.r, max(c.g, c.b));
  if (most > .78) { float to = .78 + .22 * (1. - exp(-(most - .78) * 1.3)); c = mix(c * to / most, vec3(to), clamp((most - 1.7) * .16, 0., .5)); }
  c += (hash(uv * screen + fract(time) * 91.) - .5) * .018;
  color = vec4(c, 1);
}`;
