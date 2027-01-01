// Small programs that run on the graphics card. They place, colour and light every dot.
//
// Each dot carries four numbers: x, y, z and "part". Part says what the dot belongs to, for example
// the pipeline, the padlock or the clouds, so one part can move or light up without touching the rest.

export const DOT_VERTEX = /* glsl */ `
precision highp float;

attribute vec4 from;    // the dot in the shape we are leaving
attribute vec4 to;      // the dot in the shape we are going to
attribute vec4 chance;  // four random numbers, the same for this dot at all times

uniform float fromKind, toKind, progress, sameKind;
uniform vec3 fromPlace, toPlace;   // x, y, size
uniform mat3 fromTurn, toTurn;
uniform float time, aspect, dotSize, faceDotSize, moving, phone, light;
uniform vec3 BLUE, STAR, AMBER, RED;
uniform float ground, runner;      // height of the ground, and where the moving light is on the loop
uniform vec3 answer;               // yes, no, it depends
uniform vec3 skillsA, skillsB;     // how lit each skill is: infrastructure, pipelines, security / platform, monitoring, reliability
uniform vec3 steps;                // how lit each of the three steps is

varying vec3 dotColour;
varying float dotLight;

float sizeFactor = 1.;
float mayGlow = 1.;
const float PI = 3.14159265;

bool is(float a, float b) { return abs(a - b) < .5; }

/** A point on the figure-eight loop. t goes round once from 0 to 2 PI. */
vec3 loopPoint(float t) {
  float s = sin(t), c = cos(t), d = 1. + s * s;
  return vec3(1.6 * c / d, -2.15 * s * c / d, .16 * s);
}

vec3 turn(vec3 p, float x, float y) {
  float c = cos(y), s = sin(y);
  p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
  c = cos(x); s = sin(x);
  return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
}

float bump(float x, float centre, float width) { float d = (x - centre) / width; return exp(-d * d); }

/** Three pictures with their own movement: the conveyor, the payment card and the hospital. */
vec3 animated(vec3 p, float picture, float part, out vec3 colour, out float glow) {
  colour = mix(BLUE, STAR, chance.y * chance.y);
  glow = .85;
  float sway = sin(time * .35 + picture * 2.) * .12;

  if (picture < .5) { // conveyor: boxes pass a scanner, and the bad one falls off
    if (part < .5) glow = .7;
    else if (part < 1.5) { p.x = mod(p.x + time * .1125 + 1.25, 2.5) - 1.25; glow = .5; }
    else if (part < 9.5) { colour = AMBER; glow = part < 2.5 ? 1. : .12 + .75 * pow(.5 + .5 * sin(p.y * 16. - time * 3.), 6.); }
    else {
      float box = part - 10.;
      float u = fract(box * .25 + time * .045), x = mix(-1.25, 1.25, u);
      float bad = 1. - step(.5, abs(box - 2.));
      float fall = bad * smoothstep(.16, .62, x), scanned = smoothstep(-.02, .12, x);
      colour = mix(colour, mix(AMBER, RED, bad), scanned);
      p = turn(p, fall * 1.5, 0.) + vec3(x, -.2 - fall * fall * .75, fall * .72);
      glow = smoothstep(0., .05, u) * smoothstep(1., .95, u) * (1. - smoothstep(.75, 1., fall));
    }
    p = turn(p, .42, -.5 + sway);
  } else if (picture < 1.5) { // payment card, with a heartbeat running across it
    if (part < .5) glow = 1.;
    else if (part < 1.5) glow = .16;
    else if (part < 3.5) { colour = STAR; glow = .95; }
    else {
      float beat = fract(p.x * .72 - time * .3);
      p.y += .09 * bump(beat, .22, .05) - .10 * bump(beat, .40, .018) + .62 * bump(beat, .45, .022)
           - .24 * bump(beat, .50, .02) + .14 * bump(beat, .70, .06);
      p.z += .2;
      colour = AMBER; glow = 1.15 * smoothstep(1.38, 1.1, abs(p.x)); sizeFactor = 1.25;
    }
    p = turn(p, .2, .42 + sway);
  } else { // hospital: small boxes leave it and rise into the cloud
    if (part < .5) glow = .8;
    else if (part < 1.5) {
      colour = STAR;
      glow = .55 + .45 * step(.35, fract(sin(floor(p.x * 7.) * 3.1 + floor(p.y * 6.) * 7.7) * 43.));
    }
    else if (part < 2.5) { colour = AMBER; glow = 1.2; }
    else if (part < 3.5) { glow = .75; colour = mix(BLUE, STAR, smoothstep(.2, .8, p.y)); }
    else {
      float u = fract((part - 10.) / 6. + time * .06), v = 1. - u;
      p = turn(p, u * 3., u * 4.) * (1. - .25 * u)
        + v * v * v * vec3(-.62, .2, 0.) + 3. * v * v * u * vec3(-.6, .95, .1)
        + 3. * v * u * u * vec3(.1, 1.05, .1) + u * u * u * vec3(.62, .46, 0.);
      colour = mix(STAR, AMBER, smoothstep(.1, .6, u));
      glow = smoothstep(0., .12, u) * smoothstep(1., .86, u);
    }
    p.y -= .1;
    p = turn(p, .16, .3 + sway);
  }
  glow *= mix(.42, 1.1, smoothstep(-.6, .5, p.z));
  return p;
}

/** The AI agent question: changes go to a gate, and the answer decides what gets through. */
vec3 gate(vec3 p, float part, out vec3 colour, out float glow) {
  colour = mix(BLUE, STAR, .35 + .65 * chance.y);
  glow = .95;
  float yes = answer.x, no = answer.y, depends = answer.z;
  if (part < .5) return p;                                                       // the agent
  if (part < 1.5) { colour = AMBER; glow = 1.15; return p; }                     // its eyes
  if (part < 2.5) { colour = mix(STAR, AMBER, depends * .8); glow = 1.; return p; }
  if (part < 3.5) { colour = RED; glow = 1.3 * no; return p; }                   // the bar
  if (part < 4.5) { colour = mix(STAR, AMBER, depends); glow = .3 + depends; return p; } // the person
  if (part < 5.5) {                                                              // production
    colour = mix(mix(colour, AMBER, depends * .9), RED, yes * .55 * (.6 + .4 * sin(time * 2.5)));
    return p;
  }
  if (part < 6.5) { glow = .5; return p; }
  float id = part - 20., risky = step(.5, mod(id, 3.)) * (1. - step(1.5, mod(id, 3.)));
  float u = fract(id / 6. + time * .055), passes = yes + depends * (1. - risky);
  float waiting = yes + depends > .5 ? floor(id / 3.) : id;                      // place in the queue
  vec3 queue = vec3(-.2 - waiting * .145, -.22 + sin(time * 1.3 + id) * .008, 0.);
  queue = mix(queue, vec3(-.24 - floor(id / 3.) * .2, -.52, .2), depends * risky); // risky ones step aside
  vec3 flow = vec3(mix(-.86, .86, u), -.22, 0.);
  colour = mix(mix(STAR, AMBER, depends * smoothstep(-.03, .05, flow.x) * passes), RED, risky);
  glow = mix(1., smoothstep(0., .07, u) * smoothstep(1., .93, u), passes) * (1.05 + risky * .5);
  sizeFactor = 1.15;
  return p + mix(queue, flow, passes);
}

/** The skills picture. Each part belongs to one skill and turns amber when that skill is chosen. */
vec3 skillLoop(vec3 p, float part, out vec3 colour, out float glow) {
  float upright = 0., lit = 0.;
  vec2 leftLobe = phone > .5 ? vec2(0., .95) : vec2(-.95, 0.);
  if (part < 1.5) { // 0 the pipeline itself, 1 the security coil around it
    float t = p.x * 2. * PI + PI * .5;
    vec3 centre = loopPoint(t), along = normalize(loopPoint(t + .01) - loopPoint(t - .01));
    vec3 out1 = normalize(cross(along, vec3(0., 0., 1.))), out2 = cross(along, out1);
    float radius = part < .5 ? p.z : .15;
    float clearOfMiddle = smoothstep(.22, .5, length(centre.xy));
    if (part < .5) {
      lit = skillsA.y;
      colour = mix(mix(BLUE, STAR, .35 + .65 * chance.y), AMBER, lit * .85);
      glow = (.45 + lit * .35 + .9 * smoothstep(.25, 0., fract(p.x * 6. - time * .10))) * clearOfMiddle;
    } else {
      lit = skillsA.z;
      colour = mix(BLUE, AMBER, lit); glow = mix(.5, 1.2, lit) * clearOfMiddle; sizeFactor = mix(.85, 1.2, lit);
    }
    p = centre + (out1 * cos(p.y) + out2 * sin(p.y)) * radius;
  } else if (part < 2.5) { // 2 reliability: the light that never stops
    lit = skillsB.z;
    float t = (runner - p.y * (1. + lit * 1.8)) * 2. * PI + PI * .5;
    p = loopPoint(t) + vec3(sin(chance.z * 40.), cos(chance.w * 40.), sin(chance.x * 40.)) * .05 * (1. + lit * .35) * (1. - p.y * 5.);
    colour = mix(AMBER, vec3(1., .55, .12), 1. - light);
    glow = mix(.5, 1.2, light) * (1. - chance.x * .4) * (1. + lit * .35);
    sizeFactor = 1.35 + lit * .35;
  } else if (part < 3.5) { // 3 platform engineering: the team in the middle
    lit = skillsB.x; upright = 1.;
    colour = mix(STAR, AMBER, lit); glow = mix(.72, 1.15, lit); sizeFactor = .85;
  } else if (part < 4.5) { // 3.6 to 4.4 infrastructure: server racks, brighter for higher numbers
    lit = skillsA.x; upright = 1.;
    float bright = (part - 3.6) * 1.25;
    if (phone > .5) p.x *= .72;
    p.y += ground;
    colour = mix(mix(BLUE, STAR, bright), AMBER, lit * .85);
    glow = mix(.36 + .4 * bright, .75 + .5 * bright, lit) * smoothstep(2.7, 1.5, abs(p.x));
  } else if (part < 5.5) { // 5 infrastructure: the clouds
    lit = skillsA.x; upright = 1.;
    p.x += sin(time * .25) * .05;
    if (phone > .5) p.x -= sign(p.x) * .84;
    p.y += ground;
    colour = mix(mix(BLUE, STAR, .7), AMBER, lit * .85); glow = mix(.5, 1., lit);
  } else if (part < 6.5) { // 6 security: the padlock
    lit = skillsA.z; upright = 1.;
    p.xy += leftLobe;
    colour = mix(STAR, AMBER, lit); glow = mix(.72, 1.15, lit); sizeFactor = .85;
  } else if (part < 8.) { // 7 monitoring: the screen, with a pulse running along its line
    lit = skillsB.y; upright = 1.;
    float u = part - 7., pulse = u > .001 ? smoothstep(.3, 0., fract(time * .3 - u)) : 0.;
    p.xy -= leftLobe;
    colour = mix(STAR, AMBER, max(lit, pulse * .7)); glow = mix(.66, 1.1, lit) + pulse * .6; sizeFactor = .85 + pulse * .3;
  } else { // 20 and up: the joints of the pipeline
    lit = skillsA.y;
    float id = part - 20., side = step(3.5, id), j = id - side * 4.;
    float along = j < .5 ? .27 : j < 1.5 ? .43 : j < 2.5 ? .57 : .73;
    p = loopPoint(PI * .5 + PI * (side + along)) + p * (.8 + lit * .3);
    colour = mix(STAR, AMBER, lit); glow = mix(.7, 1., lit);
  }
  // on a phone the loop stands up, but the icons inside it stay the right way round
  return phone > .5 && upright < .5 ? vec3(-p.y, -p.x, p.z) : p;
}

/** Colour and movement for the small pictures. The tone comes from tone() in kit.js. */
vec3 toned(vec3 p, float part, float strength, inout vec3 colour, out float glow) {
  float tone = floor(part * .1 + .0001), v = (part - tone * 10.) / 9.9;
  if (tone < .5) glow = .85;                                          // 0 plain
  else if (tone < 1.5) glow = .17;                                    // 1 faint
  else if (tone < 2.5) { colour = AMBER; glow = 1.05; }               // 2 accent
  else if (tone < 3.5) { colour = STAR; glow = .95; }                 // 3 bright
  else if (tone < 4.5) {                                              // 4 light flows along v
    float g = smoothstep(.26, 0., fract(time * .24 - v + chance.z * .015));
    colour = mix(BLUE, AMBER, g); glow = .34 + g * .9; sizeFactor *= 1. + g * .25;
  }
  else if (tone < 5.5) { float g = .5 + .5 * sin(time * 1.7 + v * 44.); colour = mix(BLUE, AMBER, g); glow = .25 + .9 * g; } // 5 blinks
  else if (tone < 6.5) { p.z += .16 + .14 * sin(time * 1.1); colour = AMBER; glow = 1.; } // 6 floats towards you
  else if (tone < 7.5) { float h = fract(time * .17); p.z += .85 * (1. - smoothstep(.08, .22, h) + smoothstep(.34, .52, h)); colour = STAR; glow = .9; } // 7 the stamp
  else if (tone < 8.5) { float h = fract(time * .17); glow = 1.1 * smoothstep(.2, .24, h) * (1. - smoothstep(.92, 1., h)); colour = AMBER; } // 8 the mark it leaves
  else { // 9, 10, 11 a blue/green release: traffic moves from the old version to the new one
    float h = fract(time * .085), moved = smoothstep(.42, .52, h) * (1. - smoothstep(.94, 1., h));
    if (tone < 9.5) {
      float isNew = step(.5, v), u = (v - isNew * .5) * 2., on = mix(1. - moved, moved, isNew), g = smoothstep(.3, 0., fract(time * .5 - u));
      colour = mix(BLUE, AMBER, g * on); glow = .12 + on * (.2 + .95 * g);
    }
    else if (tone < 10.5) glow = mix(.95, .2, moved);
    else { colour = mix(colour, AMBER, moved); glow = mix(.32, 1., moved); }
  }
  glow *= mix(.22, 1.1, strength);
  return p;
}

/** Puts one dot in its place for one shape. */
vec3 place(vec4 dot4, float kind, mat3 turning, vec3 spot, out vec3 colour, out float glow) {
  vec3 p = dot4.xyz;
  float part = dot4.w;
  colour = mix(BLUE, STAR, chance.y * chance.y);
  glow = .8;

  if (is(kind, 2.)) p = gate(p, part, colour, glow);
  else if (is(kind, 3.)) { // portrait: the whole number of part is how amber, the rest is how bright
    if (part < -.5) { p.y += sin(time * .3 + chance.z * 6.3) * .05; glow = (.12 + .35 * chance.y * chance.y) * step(-1.5, part); sizeFactor = .8; }
    else {
      float bright = fract(part), amber = floor(part) * .1;
      colour = mix(mix(BLUE * mix(1.1, 1., light), STAR, smoothstep(.15, .75, bright)), AMBER, clamp(amber * 1.6, 0., 1.));
      glow = mix(.30 + bright * 1.75 + amber * .9, .18 + bright * .95 + amber * .6, light);
      sizeFactor = .66 + bright * .55 + amber * .2; mayGlow = 0.;
    }
  }
  else if (is(kind, 5.)) p = skillLoop(p, part, colour, glow);
  else if (is(kind, 6.)) {
    float picture = floor(part / 100.);
    p = animated(p, picture, part - picture * 100., colour, glow);
    sizeFactor *= .82;
    return p * spot.z + vec3(spot.xy, 0.);
  }
  else if (is(kind, 7.) || is(kind, 8.)) {
    float step3 = floor(part / 200. + .0001), strength = 1.;
    if (is(kind, 8.)) strength = step3 < .5 ? steps.x : step3 < 1.5 ? steps.y : steps.z;
    sizeFactor *= .82;
    p = toned(p, part - step3 * 200., strength, colour, glow);
  }
  else if (is(kind, 1.)) { // globe: -1 the sea, 0 land, 1 and up the line from India to Texas
    if (part < -.5) { glow = .5; colour = BLUE; }
    else if (part > .5) { float g = smoothstep(.2, 0., fract(time * .14 - fract(part))); colour = mix(BLUE, AMBER, .55 + .45 * g); glow = .7 + g * 1.1; sizeFactor = 1.2; }
    else { glow = 1.; colour = mix(BLUE, STAR, .45 + .55 * chance.y); }
  }
  else if (is(kind, 4.)) { p.y += sin(time * .2 + chance.z * 6.3) * .06; glow = .16 + .42 * chance.y * chance.y; }

  p = turning * p;

  // dots at the back are dimmer
  if (is(kind, 5.)) glow *= mix(.45, 1.1, smoothstep(-.9, .6, p.z));
  else if (is(kind, 7.) || is(kind, 8.)) glow *= mix(.4, 1.12, smoothstep(-.6, .5, p.z));
  else if (is(kind, 1.)) {
    if (part < -.5) glow *= step(-.05, p.z) * (.07 + 1.5 * pow(1. - clamp(abs(p.z), 0., 1.), 2.6));
    else glow *= mix(part > .5 ? .1 : .03, 1., smoothstep(-.1, .45, p.z));
  }
  return p * spot.z + vec3(spot.xy, 0.);
}

void main() {
  vec3 colourA, colourB;
  float glowA, glowB;
  vec3 a = place(from, fromKind, fromTurn, fromPlace, colourA, glowA);
  float sizeA = sizeFactor, mayGlowA = mayGlow;
  sizeFactor = 1.; mayGlow = 1.;
  vec3 b = place(to, toKind, toTurn, toPlace, colourB, glowB);

  // each dot leaves at a slightly different moment and takes a curved way
  float t = mix(clamp(progress * 1.7 - chance.x * .7, 0., 1.), progress, sameKind);
  t = t * t * (3. - 2. * t);
  float size = mix(sizeA, sizeFactor, t), glows = mix(mayGlowA, mayGlow, t);
  vec3 p = mix(a, b, t);
  float travelling = sin(t * PI) * moving * (1. - sameKind);
  p += travelling * .42 * vec3(sin(p.y * 2.7 + chance.z * 6.3 + time * .5), cos(p.x * 2.3 + chance.w * 6.3), sin(p.x * 1.9 + p.y * 2.1 + chance.z * 4.) * 1.2);

  dotColour = mix(colourA, colourB, t);
  dotLight = mix(glowA, glowB, t);
  float depth = 4.2 - p.z;
  float big = step(.985, chance.w) * glows * (1. - light); // a few dots are large and soft
  gl_Position = vec4(p.x * 2.7475 / aspect, p.y * 2.7475, (depth - 4.) * .1, max(depth, .05));
  float pixels = dotSize * mix(1.55 + chance.y * 1.75, faceDotSize, 1. - glows) * size * (1. + big * 4.5) * 4.2 / max(depth, .6);
  gl_PointSize = max(pixels, 1.);
  dotLight *= mix(1., .26, big) * min(1., pixels);
  if (depth < .35) dotLight = 0.;
}
`;

export const DOT_FRAGMENT = /* glsl */ `
precision mediump float;
varying vec3 dotColour;
varying float dotLight;
uniform float lightMode;
void main() {
  float d = length(gl_PointCoord - .5) * 2., g = max(0., 1. - d);
  float glowing = g * g * .55 + smoothstep(.75, .35, d) * .6, printed = smoothstep(.95, .6, d);
  float a = dotLight * mix(glowing, printed, lightMode);
  a = mix(a, min(a, 1.), lightMode);
  gl_FragColor = vec4(dotColour * a, a * lightMode); // dark mode adds light, light mode covers like ink
}
`;

export const SKY_VERTEX = /* glsl */ `
attribute vec2 corner;
varying vec2 at;
void main() { at = corner; gl_Position = vec4(corner, 0., 1.); }
`;

export const SKY_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 at;
uniform vec3 halo;   // x, y and strength of the soft light behind the shape
uniform float aspect, warmth, grain, light;
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = vec2(at.x * aspect, at.y), c = halo.xy * .655;
  float d = length((p - c) * vec2(.8, 1.));
  float sunrise = exp(-pow(length((p - vec2(c.x * .6, -1.5)) * vec2(.42, 1.5)), 2.) * 1.9);
  float down = smoothstep(1., -1., at.y);

  vec3 night = mix(vec3(.020, .032, .105), vec3(.045, .052, .165), down);
  night += vec3(.050, .070, .235) * exp(-d * d * 1.15) * halo.z + vec3(.42, .17, .05) * sunrise * (.35 + warmth * .9);
  night *= 1. - .32 * smoothstep(.7, 1.9, length(p * vec2(.62, .9)));

  vec3 day = mix(vec3(.985, .985, 1.), vec3(.955, .96, 1.), down);
  day -= vec3(.105, .09, .0) * exp(-d * d * 1.15) * halo.z;
  day = mix(day, vec3(1., .79, .60), clamp(sunrise * (.35 + warmth * .75), 0., 1.));

  vec3 colour = mix(night, day, light);
  gl_FragColor = vec4(colour + (noise(gl_FragCoord.xy + fract(grain)) - .5) * .016, 1.);
}
`;
