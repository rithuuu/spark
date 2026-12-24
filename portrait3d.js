// Hero portrait, lifted to 3D: the 2D avatar becomes a relief mesh (head-shaped depth map displacing a grid),
// floating in black space. Her eyes and head follow the pointer (mouse or touch) with springs; she blinks, double-blinks and idles.
// The <img> in the hero stays as the fallback (no WebGL, no network for three.js) and as the accessible image.
import * as THREE from 'three';
import { SparkleTransition } from './sparkle-transition.js';

const CFG = {
  image: 'avatar-3d.webp',
  depth: 0.40,                  // how far the face bulges toward you (world units; the image is 2 wide)
  blink: { min: 2600, max: 6200, close: 55, hold: 20, open: 80, double: 0.18 },  // ms (~130-185 in all, varied per blink); "double" = chance of a quick second blink
  float: { y: 0.045, roll: 0.025, seconds: 6.5 },  // the idle hover: bob distance, sway (rad), period
  talk: false,                  // PAUSED for now: set to true to bring back click-to-talk (voice + lip sync)
  voice: 'assets/voice.m4a',    // YOUR recording (any browser-playable audio). She lip-syncs to it; drop the file in and it just works
  expr: { oo: 'assets/expressions/oo.jpg', ah: 'assets/expressions/ah.jpg', wow: 'assets/expressions/wow.jpg', grin: 'assets/expressions/grin.jpg', smile: 'assets/expressions/smile.jpg', wink: 'assets/expressions/wink.jpg' },
  wink: { at: Infinity, ant: 150, close: 220, hold: 320, open: 260, recover: 320, side: 0, expand: true, expandMs: 2000, sparkle: [292, 540] },   // one wink, `at` ms after the page loads (once per load); close/hold/open in ms; side: 0 = her right eye (the left of the picture), 1 = her left; sparkle = where the sparkle sits (picture px, off the outer corner of that eye). Old note: how long the lid takes to close, stays shut and opens; side: 0 = the left of the picture, 1 = the right
  smile: { min: 3500, max: 9000, rise: 700, hold: [1500, 3000], fall: 900, teeth: 0, size: 1.05 },   // ms: how often she smiles, how long it takes to come, stay and go; "teeth" = chance a smile shows her teeth, "size" = how large the teeth smile is (1 = the full grin frame, bigger = smaller)
  light: 0.5,                   // shading that sells the volume
  blur: 9                       // smoothing of the relief, in depth-map px: bigger = fewer torn edges, softer features
};

// the two eye openings, in picture pixels (inside the black liner, so the liner never moves)
const EYE_D = ['M305,562 C330,543 396,537 427,567 C451,591 463,621 467,646 C430,657 380,654 344,636 C318,623 305,600 305,562Z',
               'M553,646 C557,616 571,589 599,565 C638,537 690,543 714,562 C714,600 702,623 674,637 C640,654 590,657 553,646Z'];

const wrap = document.getElementById('portrait');
const canvas = document.getElementById('portraitGL');
if (wrap && canvas) boot().catch(err => console.warn('portrait3d: staying on the 2D image.', err));

async function boot() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 0, 6.4);

  const tex = await new Promise((res, rej) => new THREE.TextureLoader().load(CFG.image, res, undefined, rej));
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  // the mouth shapes (the generated expression set): drawn over the base face inside a soft mouth zone, mixed by weight
  const loadTex = u => new Promise(res => new THREE.TextureLoader().load(u, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }, undefined, () => res(tex)));
  const [tOo, tAh, tWow, tGrin, tSmile, tWink] = await Promise.all([CFG.expr.oo, CFG.expr.ah, CFG.expr.wow, CFG.expr.grin, CFG.expr.smile, CFG.expr.wink].map(loadTex));
  const depthTex = new THREE.CanvasTexture(buildDepth());
  depthTex.minFilter = depthTex.magFilter = THREE.LinearFilter;
  const eyeTex = new THREE.CanvasTexture(buildEyeMask());   // white where the eyeballs are (the openings inside the liner)
  eyeTex.minFilter = eyeTex.magFilter = THREE.LinearFilter;

  const mat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide,
    uniforms: { uMap: { value: tex }, uDepth: { value: depthTex }, uEye: { value: eyeTex }, uGaze: { value: new THREE.Vector4() }, uHair: { value: new THREE.Vector4(0, 0, 0, 1) }, uIrisL: { value: new THREE.Vector3(400, 595, 45) }, uIrisR: { value: new THREE.Vector3(635, 595, 45) }, uPlate: { value: null }, uMatte: { value: null }, uBlinkLR: { value: new THREE.Vector2() }, uOo: { value: tOo }, uAh: { value: tAh }, uWow: { value: tWow }, uGrin: { value: tGrin }, uSmileTex: { value: tSmile }, uWinkTex: { value: tWink }, uWinkArt: { value: 0 }, uFace: { value: new THREE.Vector4() }, uSmile: { value: 0 }, uTeeth: { value: 0 }, uTeethSize: { value: CFG.smile.size }, uLid: { value: 0 }, uV: { value: new THREE.Vector4() }, uScale: { value: CFG.depth }, uLight: { value: new THREE.Vector3(.35, .55, 1) }, uK: { value: CFG.light } },
    vertexShader: `uniform sampler2D uDepth; uniform float uScale; uniform vec4 uHair, uFace; varying vec2 vUv;
      void main(){
        vUv = uv; vec3 p = position; p.z += texture2D(uDepth, uv).r * uScale;
        // hair: only what hangs outside the face (side locks and the curls), swinging more toward the free ends, like a pendulum.
        // uHair.xy = how far the hair lags behind the head (picture px), uHair.z = time, uHair.w = idle amount
        vec2 px = vec2(uv.x * 1024., (1. - uv.y) * 1024.);
        float rf = length((px - vec2(508., 560.)) / vec2(262., 330.));
        float w = smoothstep(.98, 1.32, rf) * smoothstep(430., 900., px.y);
        float side = px.x < 512. ? 0. : 1.7;
        float wave = sin(px.y * .018 + uHair.z * 1.05 + side) * 2.4 * uHair.w + sin(px.y * .045 - uHair.z * .8 + side * 2.) * .9 * uHair.w;
        p.x += (uHair.x + wave) * w * .00195;
        p.y += uHair.y * w * .00195;
        // the wink's supporting expression, on the winking side only (uFace = brow, cheek, mouth corner, side). Soft falloffs, small distances (picture px), so skin
        // stretches rather than slides: the brow arches (the outer end more), the cheek lifts and gathers toward the eye, and one corner of the mouth lifts
        float sg = uFace.w > .5 ? -1. : 1.;                                // mirror for the other side
        vec2 q = vec2(uFace.w > .5 ? 1024. - px.x : px.x, px.y);
        float gb = exp(-(pow((q.x - 372.) / 105., 2.) + pow((q.y - 492.) / 30., 2.)));
        float gc = exp(-(pow((q.x - 385.) / 95., 2.) + pow((q.y - 688.) / 52., 2.)));
        float gm = exp(-(pow((q.x - 442.) / 40., 2.) + pow((q.y - 778.) / 30., 2.)));
        float outer = 1. + .6 * smoothstep(400., 290., q.x);              // the outer end of the brow lifts more: a small arch
        float dy = uFace.x * 7. * outer * gb + uFace.y * 5.5 * gc + uFace.z * 6.5 * gm;
        float dx = -uFace.y * 3. * gc * clamp((q.x - 385.) / 60., -1., 1.) + uFace.z * -2.5 * gm;   // the cheek gathers toward the eye; the corner of the mouth widens a little
        p.y += dy * .00195; p.x += dx * sg * .00195;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D uMap, uDepth, uEye, uPlate, uMatte, uOo, uAh, uWow, uGrin, uSmileTex, uWinkTex; uniform float uWinkArt, uSmile, uTeeth, uTeethSize, uLid; uniform vec4 uV; uniform vec3 uLight, uIrisL, uIrisR; uniform vec4 uGaze; uniform float uK, uScale; uniform vec2 uBlinkLR; varying vec2 vUv;
      float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
      // how much of the iris (pupil, glints and all) sits at picture pixel p: a disc, only inside the eye opening, plus its dark anti-aliased rim
      float irisAt(vec2 p, vec3 ir, float reach){
        vec2 uvs = vec2(p.x / 1024., 1. - p.y / 1024.);
        float d = length(p - ir.xy);
        float core = 1. - smoothstep(ir.z - 4., ir.z - 1., d);
        float rim = (1. - smoothstep(ir.z + reach - 5., ir.z + reach, d)) * (1. - smoothstep(.04, .2, lum(texture2D(uMap, uvs).rgb)));
        return max(core, rim) * smoothstep(.2, .6, texture2D(uEye, uvs).r);
      }
      void main(){
        float uBlink = vUv.x < .5 ? uBlinkLR.x : uBlinkLR.y;   // each eye has its own lid, so one can close (a wink) while the other stays open
        vec2 em = texture2D(uEye, vUv).rg; float m = em.r, ml = em.g;
        if (uBlink > .002) {   // soften the lid's edge so it melts into the surrounding skin instead of looking pasted on
          float s = 3.5 / 1024.; ml = ml * .2;
          ml += texture2D(uEye, vUv + vec2(s, 0.)).g * .15 + texture2D(uEye, vUv - vec2(s, 0.)).g * .15 + texture2D(uEye, vUv + vec2(0., s)).g * .15 + texture2D(uEye, vUv - vec2(0., s)).g * .15;
          ml += texture2D(uEye, vUv + vec2(s, s) * 2.).g * .05 + texture2D(uEye, vUv - vec2(s, s) * 2.).g * .05 + texture2D(uEye, vUv + vec2(s, -s) * 2.).g * .05 + texture2D(uEye, vUv - vec2(s, -s) * 2.).g * .05;
        }
        vec4 c = texture2D(uMap, vUv);
        vec2 px = vec2(vUv.x * 1024., (1. - vUv.y) * 1024.);
        if (m > .002) {
          // eyeballs: only the iris moves. Where it was, the white of the eye is filled back in; the iris is re-drawn shifted, clipped to the eye opening
          vec3 ir = px.x < 512. ? uIrisL : uIrisR;
          // the whole eye opening is painted fresh: a clean off-white with soft shading (no dark rim round the iris), then a light-brown iris on top.
          // The opening mask clips both, and the liner/lids around it stay exactly as drawn.
          // how much lid sits just above this pixel (the shadow it casts): several taps, so the shade fades in softly instead of as a band
          float mUp = 0.;
          for (int i = 1; i <= 5; i++) mUp += texture2D(uEye, vUv + vec2(0., float(i) * 5. / 1024.)).r * .2;
          mUp = smoothstep(.0, 1., mUp);
          // and how close the lower edge of the opening is: the lower lash line is drawn along it
          float eDn = 0.;
          for (int i = 1; i <= 4; i++) eDn += texture2D(uEye, vUv - vec2(0., float(i) * 2.2 / 1024.)).r * .25;
          float lowLine = (1. - smoothstep(.20, .80, eDn)) * smoothstep(.2, .7, m);
          float cxE = px.x < 512. ? 386. : 633., uu = (px.x - cxE) / 84.;
          vec3 white = pow(vec3(.90, .885, .86), vec3(2.2));
          white *= mix(.80, 1., mUp) * (1. - .13 * uu * uu) * mix(.93, 1., 1. - lowLine);
          white = mix(white, white * vec3(1., .93, .90), .35 * uu * uu);   // a faint warmth toward the corners
          white *= mix(1., .10, smoothstep(.55, 1.02, abs(uu)));                 // the two corners of each eye fall away to near-black, like the liner they meet
          vec3 o = white;
          vec2 dd = px - (ir.xy + (px.x < 512. ? uGaze.xy : uGaze.zw));
          float R = (ir.z + 1.5) * .98, rr = length(dd), rn = rr / R, ang = atan(dd.y, dd.x);
          float disc = 1. - smoothstep(R - 1.2, R + .5, rr);
          // layer order, back to front: the white, the iris, then the lashes and liner. The iris runs right up under the liner (clipped by the eye opening, with no
          // gap), and the lower lash line below is drawn over it
          disc *= smoothstep(.18, .55, m);
          // light brown iris: amber by the pupil, deeper brown toward a soft limbal ring (brown, never black), fine radial fibres, black pupil
          vec3 ic = mix(vec3(.36, .23, .14), vec3(.22, .13, .075), smoothstep(.36, .95, rn));
          ic = mix(ic, vec3(.07, .045, .03), smoothstep(.78, 1., rn) * .85);
          float fib = sin(ang * 34. + sin(ang * 6.) * 2.) * .5 + .5;
          ic *= .90 + .20 * fib * smoothstep(.42, .62, rn) * (1. - smoothstep(.86, 1., rn));
          ic *= 1. + .14 * (1. - smoothstep(.40, .58, rn));                                  // a lighter collar round the pupil
          ic = mix(vec3(.02), ic, smoothstep(.33, .39, rn));                                 // the pupil
          vec3 pup = pow(ic, vec3(2.2)) * mix(.55, 1., mUp);           // the upper lid shades the top of the iris
          float g1 = 1. - smoothstep(.15 * R, .27 * R, length((dd - vec2(-.38, -.42) * R) * vec2(1., 1.08)));   // the big window glint, upper left
          float g2 = (1. - smoothstep(.04 * R, .10 * R, length(dd - vec2(.40, .38) * R))) * .55;                // the small one, lower right
          pup = mix(pup, vec3(.97, .97, .96), max(g1, g2) * disc);
          o = mix(o, pup, disc);
          o = mix(o, pow(vec3(.10, .07, .06), vec3(2.2)), lowLine * .95);   // the lower lash line: a dark outline along the bottom of the eye
          // looking down, the upper lid follows: the dark liner along the top of the opening thickens by uLid px (the opening, cut from its top edge), shading the iris
          float aD = texture2D(uEye, vUv + vec2(0., uLid / 1024.)).r;
          float lidCover = (1. - smoothstep(.3, .8, aD)) * smoothstep(.2, .6, m) * min(1., uLid);
          o = mix(o, pow(vec3(.075, .052, .045), vec3(2.2)), lidCover);
          c.rgb = mix(c.rgb, o, m);
        }
        if (uBlink > .002 && ml > .002) {
          float yImg = (1.0 - vUv.y) * 1024.0, xImg = vUv.x * 1024.0;
          float cxE = xImg < 512.0 ? 386.0 : 633.0, u = (xImg - cxE) / 84.0;
          float edge = mix(534.0, 641.0, uBlink) + (1.0 - u * u) * 9.0 * uBlink;   // the lid edge: sags a little in the middle as it closes
          float cover = max(1.0 - smoothstep(edge - 1.5, edge + 1.5, yImg), smoothstep(.55, .95, uBlink));   // upper lid falls; the lower lid rises to meet it
          // lid colour: the painted eyeshadow carried onto the closed lid. A deeper rose crease at the top, rose pink, then gold shimmer
          // toward the lash line (the gold is stronger on the inner, nose side), with the cheek skin taking over on the lower lid
          vec3 skin = vec3(0.);
          for (int i = 0; i < 4; i++) {
            float sx = (cxE + (float(i) - 1.5) * 42.0) / 1024.0;
            skin += texture2D(uMap, vec2(sx, 1.0 - 690.0 / 1024.0)).rgb + texture2D(uMap, vec2(sx, 1.0 - 716.0 / 1024.0)).rgb;
          }
          skin *= .125;
          vec3 crease = pow(vec3(.70, .38, .34), vec3(2.2)), rose = pow(vec3(.89, .60, .56), vec3(2.2)), gold = pow(vec3(.86, .68, .52), vec3(2.2));
          float lineY = 641.0 + (1.0 - u * u) * 9.0;
          float ty = (yImg - 534.0) / (lineY - 534.0);                       // 0 at the top of the lid, 1 on the lash line
          float inner = smoothstep(-.9, .9, xImg < 512.0 ? u : -u);           // 1 toward the nose
          vec3 lid = mix(crease, rose, smoothstep(.0, .2, ty));
          lid = mix(lid, gold, smoothstep(.42, .92, ty) * (.5 + .4 * inner));
          lid = mix(lid, mix(gold, skin, .3), smoothstep(.78, 1., ty));
          lid += gold * step(.987, fract(sin(dot(floor(vec2(xImg, yImg)), vec2(12.9898, 78.233))) * 43758.5453)) * .16 * smoothstep(.2, .6, ty);   // a few specks of shimmer
          lid = mix(lid, skin * vec3(1., .97, .95), smoothstep(1., 1.1, ty));   // below the lash line: the lower lid is plain skin
          float line = (1.0 - smoothstep(0., 2.0 + 2.6 * uBlink, abs(yImg - edge))) * smoothstep(.25, .8, uBlink);   // lash line on the lid edge
          c.rgb = mix(c.rgb, lid, cover * ml);
          c.rgb = mix(c.rgb, vec3(.006, .005, .004), line * ml);
        }
        if (uBlink > .002 && px.y > 480. && px.y < 680. && px.x > 282. && px.x < 745. && (px.x < 490. || px.x > 535.)) {
          // the thick winged liner rides on the lid: lift it off the skin it was painted on and draw it again, lowered by as far as the lid has fallen,
          // so its lower edge ends on the lash line and the wing swings down with it (the same pixels, only moved)
          float travel = 94. * uBlink;
          vec2 so = px - vec2(0., travel);
          vec2 u0 = vec2(px.x / 1024., 1. - px.y / 1024.), u1 = vec2(so.x / 1024., 1. - so.y / 1024.);
          float inB0 = step(506., px.y) * step(px.y, 612.), inB1 = step(506., so.y) * step(so.y, 612.);
          float l0 = dot(texture2D(uMap, u0).rgb, vec3(.3, .59, .11)), l1 = dot(texture2D(uMap, u1).rgb, vec3(.3, .59, .11));
          float k0 = (1. - smoothstep(.007, .075, l0)) * (1. - step(.5, texture2D(uEye, u0).r)) * inB0;   // liner where it was painted
          float k1 = (1. - smoothstep(.007, .03, l1)) * (1. - texture2D(uEye, u1).r) * inB1;   // liner where it has moved to
          vec3 shade = pow(vec3(.74, .45, .40), vec3(2.2));                                      // the crease colour of the lid, left behind where the liner was
          c.rgb = mix(c.rgb, shade, k0 * (1. - k1) * smoothstep(.0, .3, uBlink));
          c.rgb = mix(c.rgb, texture2D(uMap, u1).rgb, k1 * (1. - (px.x < 512. ? uWinkArt : 0.)));   // (the drawn wink brings its own liner)
        }
        if (uWinkArt > .002 && px.x < 520. && px.x > 238. && px.y > 470. && px.y < 704.) {
          // the wink: the drawn winking eye (the generated frame: lashes, raised cheek, softer shadow) is brought down over this eye like a lid falling. Above the lid edge
          // is the drawn closed eye, below it the open eye; the edge travels from the top of the socket to the bottom as the wink closes, and back up as it opens
          float zx = (px.x - 376.) / 132., zy = (px.y - 598.) / 98.;
          float zw = 1. - smoothstep(.55, 1., zx * zx * zx * zx + zy * zy * zy * zy);   // a rounded box (not an ellipse), so it takes in the whole liner wing and the lower lash line
          float wa = uWinkArt, ew = wa * wa * (3. - 2. * wa);
          float uw = clamp((px.x - 372.) / 100., -1., 1.);
          float edgeY = mix(500., 690., ew) + (1. - uw * uw) * 9. * sin(ew * 3.14159);          // sags a little in the middle while it travels
          float feather = 3. + 7. * sin(ew * 3.14159);                                           // softer while it moves
          float lidA = 1. - smoothstep(edgeY - feather, edgeY + feather, px.y);
          c.rgb = mix(c.rgb, texture2D(uWinkTex, vUv).rgb, zw * lidA);
          float lash = (1. - smoothstep(0., 2.6, abs(px.y - edgeY))) * sin(ew * 3.14159) * zw * (1. - smoothstep(.55, .95, abs(px.x - 375.) / 95.));   // the lash line (only across the eye itself) rides on the lid edge, and melts into the drawn lashes at the end
          c.rgb = mix(c.rgb, pow(vec3(.09, .06, .05), vec3(2.2)), lash * .85);
        }
        float vs = uV.x + uV.y + uV.z + uV.w;
        if (vs > .004 && px.x > 360. && px.x < 660. && px.y > 660. && px.y < 920.) {
          // talking: the generated mouth shapes crossfade over the base face (oo, ah, wow, grin), only inside a soft zone around the mouth and chin
          vec3 mix4 = c.rgb * (1. - min(vs, 1.)) + (texture2D(uOo, vUv).rgb * uV.x + texture2D(uAh, vUv).rgb * uV.y + texture2D(uWow, vUv).rgb * uV.z + texture2D(uGrin, vUv).rgb * uV.w) / max(vs, 1.);
          float zone = 1. - smoothstep(.5, 1., pow((px.x - 507.) / 140., 2.) + pow((px.y - 785.) / 105., 2.));
          c.rgb = mix(c.rgb, mix4, zone);
        }
        if ((uSmile > .002 || uTeeth > .002) && px.x > 360. && px.x < 660. && px.y > 660. && px.y < 920.) {
          // the occasional smile: the closed, wider smile frame fades in over the base mouth (inside the same soft mouth-and-chin zone), and for the bigger ones
          // a smaller open smile with teeth comes in over that
          float zoneS = 1. - smoothstep(.5, 1., pow((px.x - 507.) / 140., 2.) + pow((px.y - 785.) / 105., 2.));
          c.rgb = mix(c.rgb, texture2D(uSmileTex, vUv).rgb, zoneS * uSmile);
          // the grin frame is sampled from a slightly larger area around the mouth, which draws the whole grin a little smaller (uTeethSize > 1 = smaller)
          vec2 mc = vec2(507., 770.) / 1024., guv = vec2(mc.x, 1. - mc.y) + (vUv - vec2(mc.x, 1. - mc.y)) * uTeethSize;
          c.rgb = mix(c.rgb, texture2D(uAh, guv).rgb, zoneS * uTeeth);   // the smaller frame with teeth showing (the 'ah' mouth) is the teeth smile
        }
        // the picture's own backdrop is a dark grey (about 20-23 of 255), which read as a grey halo on the black page: lift the black point so
        // it becomes true black, and hide the generator watermark in the lower right corner. No edge mask: the hair is never cut.
        c.rgb = max(c.rgb - .0105, 0.) / (1. - .0105);
        float a = smoothstep(.04, .056, length(vUv - vec2(905., 1024. - 905.) / 1024.));
        a *= texture2D(uMatte, vUv).r;   // the picture's grey backdrop is cut away (see buildMatte), so the page behind shows through
        a *= smoothstep(.0, .11, vUv.y);   // the hair runs off the bottom of the picture: fade it out softly there instead of a hard cut
        float t = 1.0 / 256.0;
        float dx = texture2D(uDepth, vUv + vec2(t, 0.)).r - texture2D(uDepth, vUv - vec2(t, 0.)).r;
        float dy = texture2D(uDepth, vUv + vec2(0., t)).r - texture2D(uDepth, vUv - vec2(0., t)).r;
        vec3 n = normalize(vec3(-dx * uScale * 60., -dy * uScale * 60., 1.));
        c.rgb *= 1.0 + uK * (dot(n, normalize(uLight)) - .85);
        gl_FragColor = vec4(c.rgb, a);
        #include <colorspace_fragment>
      }`
  });
  // find each iris (centre + radius) and the colour of the eye white from the picture itself, so nothing is hand-guessed
  const meas = measureEyes(tex.image);
  // the two irises rest as exact mirror images: the same size, the same height, and the same small step toward the nose from the middle of their own eye
  // (the measured ones were a few px apart in height and unequal in how far in they sat)
  const IRIS_R = (meas.eyes[0].r + meas.eyes[1].r) / 2, IRIS_Y = 592, IRIS_IN = 7;
  mat.uniforms.uIrisL.value.set(386 + IRIS_IN, IRIS_Y, IRIS_R);
  mat.uniforms.uIrisR.value.set(633 - IRIS_IN, IRIS_Y, IRIS_R);
  const plateTex = new THREE.CanvasTexture(meas.plate); plateTex.colorSpace = THREE.SRGBColorSpace; plateTex.minFilter = plateTex.magFilter = THREE.LinearFilter;
  mat.uniforms.uPlate.value = plateTex;
  const matteTex = new THREE.CanvasTexture(buildMatte(tex.image)); matteTex.minFilter = matteTex.magFilter = THREE.LinearFilter;
  mat.uniforms.uMatte.value = matteTex;

  const head = new THREE.Group(); scene.add(head);
  head.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 320, 320), mat));

  // a little gold dust at different depths: parallax is what reads as "space"
  const N = 70, pos = new Float32Array(N * 3);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) { pos.set([(rnd() - .5) * 4.6, (rnd() - .5) * 4.6, -1.6 + rnd() * 3.2], i * 3); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xE6C15A, size: 0.028, transparent: true, opacity: .55, depthWrite: false }));
  scene.add(dust);

  // ---- sizing: the canvas is the portrait box; fit the 2-wide plane to ~92% of it
  function resize() {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = 2.18 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z);   // plane height / view height at z=0
    camera.zoom = 1 / fit * 1; camera.updateProjectionMatrix();
    draw(performance.now());
  }

  // ---- loop
  let raf = 0, visible = true, gazeT = performance.now(), lidPx = 0;
  const smile = { at: 0, next: performance.now() + 3000, dur: 0, hold: 0, amt: 0, teeth: false };
  const EYE_C = [mat.uniforms.uIrisL.value, mat.uniforms.uIrisR.value].map(v => [v.x, v.y]);   // where each iris rests (measured from the picture), in picture px
  // how far each iris may travel from rest, in picture px, worked out per eye from its own opening: the irises rest toward the nose, so there is
  // little room inward and plenty outward. x: [toward the left of the picture, toward the right]; y: [up, down]. (An opening is ~160 wide, ~105 tall.)
  const LIM = [{ xn: 12, xp: 12, yn: 9, yp: 10 }, { xn: 12, xp: 12, yn: 9, yp: 10 }];   // both eyes share one path, so one range (an iris that goes a little past its inner corner is simply cut by the lid)
  const hair = { x: 0, vx: 0, y: 0, vy: 0 };   // follow-through: springs that trail the head
  const heroEl = document.querySelector('.hero');
  const pointer = { x: 0, y: 0, px: 0, py: 0, at: 0, on: false }, eyes = [0, 1].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 })), hd = { x: 0, y: 0, vx: 0, vy: 0 }, sacc = { x: 0, y: 0, next: 0 }, micro = { x: 0, y: 0, d: [[0, 0], [0, 0]], next: 0 };
  // mouse, pen and touch all arrive as pointer events; passive, so scrolling is never blocked
  addEventListener('pointermove', e => {
    const r = wrap.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .42;
    pointer.x = Math.max(-1, Math.min(1, (e.clientX - cx) / (innerWidth * .5)));
    pointer.y = Math.max(-1, Math.min(1, (e.clientY - cy) / (innerHeight * .5)));
    const hr = heroEl ? heroEl.getBoundingClientRect() : null;   // only the first fold counts as "near her": beyond it she settles back to rest
    pointer.px = e.clientX; pointer.py = e.clientY; pointer.at = performance.now(); pointer.on = !hr || (e.clientY >= hr.top && e.clientY <= hr.bottom);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.on = false; });

  // blink timeline: 0 open -> 1 shut -> 0 open
  const B = CFG.blink;
  let blinkAt = 0, blinkK = 1, nextBlink = performance.now() + 1800;
  const WK = CFG.wink, wink = { at: 0, k: 1, next: performance.now() + WK.at, done: false }, sparkle = new SparkleTransition({ size: 34 });
  let spAt = 0;
  // the wink: the lid follows a target (shut while she holds it, open again after) through a critically damped spring, so it starts and
  // stops with no sudden change of speed: it eases off the open position, settles shut, then lifts away gently
  // The wink is a small performance, not one lid: a timeline of springs that overlap. The lid (wx) is the main one; the brow, cheek, mouth corner and head tilt each
  // follow their own target with their own speed, so the face moves as one expression (anticipation: brow and tilt first, then the lid, then the cheek and smile
  // arrive, and everything relaxes a beat after the eye reopens). fx = {brow, cheek, mouth, tilt}, all 0..1, read by the shader and the head each frame.
  const fx = { brow: 0, cheek: 0, mouth: 0, tilt: 0 }, fv = { brow: 0, cheek: 0, mouth: 0, tilt: 0 };
  const FX_OM = { brow: 15, cheek: 11, mouth: 9, tilt: 8 };
  let wv = 0, wx = 0, winkT = 0;
  function winkAmount(now) {
    const dt = Math.min(.05, Math.max(.001, (now - (winkT || now)) / 1000)); winkT = now;
    if (!wink.at) { wx = wv = 0; for (const k in fx) fx[k] = fv[k] = 0; return 0; }
    const p = now - wink.at, A = WK.ant, shut = p >= A && p < A + WK.close + WK.hold, over = p >= A + WK.close + WK.hold;
    const tg = {                                                              // where each part is heading right now
      brow: p < A + WK.close + WK.hold + 40 ? 1 : 0,                         // the brow goes first (anticipation) and lets go just after the eye starts to open
      tilt: p < A + WK.close + WK.hold + 60 ? 1 : 0,
      cheek: p >= A + 30 && p < A + WK.close + WK.hold + 90 ? 1 : 0,         // the cheek comes up with the lid
      mouth: p >= A + 50 && p < A + WK.close + WK.hold + 120 ? 1 : 0,        // the smile corner arrives a touch later
    };
    const om = shut ? 13 : 10;
    for (let n = 0; n < 4; n++) {
      const h = dt / 4;
      wv += (om * om * ((shut ? 1 : 0) - wx) - 2 * om * wv) * h; wx += wv * h;
      for (const k in fx) { const o = FX_OM[k] * (tg[k] ? 1 : .8); fv[k] += (o * o * (tg[k] - fx[k]) - 2 * o * fv[k]) * h; fx[k] += fv[k] * h; }
    }
    if (over && wx < .004 && fx.brow < .01 && fx.cheek < .01 && fx.mouth < .01 && fx.tilt < .01) { wink.at = 0; wink.done = true; wink.next = Infinity; wx = wv = 0; for (const k in fx) fx[k] = fv[k] = 0; return 0; }   // once per page load
    return Math.max(0, Math.min(1, wx));
  }
  function blinkAmount(now) {
    if (!blinkAt) {
      if (wink.at) return 0;                                                  // no ordinary blink starts while she winks
      if (talking) { nextBlink = Math.max(nextBlink, now + 500); return 0; }   // no blinking while she talks; a blink already under way finishes
      if (now < nextBlink) return 0;
      blinkAt = now; blinkK = .85 + Math.random() * .35;            // no two blinks last exactly the same
    }
    const p = now - blinkAt, cl = B.close * blinkK, ho = B.hold * blinkK, op = B.open * blinkK;
    if (p < cl) { const x = p / cl; return x * x; }                   // the upper lid falls fast and accelerates
    if (p < cl + ho) return 1;
    if (p < cl + ho + op) return Math.pow(1 - (p - cl - ho) / op, 2.2);   // and rises slower, easing out
    blinkAt = 0;
    nextBlink = now + (Math.random() < B.double ? 110 + Math.random() * 70 : B.min + Math.random() * (B.max - B.min));
    return 0;
  }

  function draw(now) {
    const still = reduce.matches;
    const bl = still ? 0 : blinkAmount(now);
    if (!wink.at && !wink.done && !blinkAt && !still && !talking && now > wink.next) { wink.at = now; wink.k = 1; window.WinkSfx && window.WinkSfx.play(WK.ant / 1000); }   // the tink lands as the eye closes (wink-sfx.js)
    const wk = still ? 0 : (winkAmount(now)), bs = [bl, bl];   // the winking eye's lid is the drawn wink itself (uWinkArt), not the ordinary blink lid
    mat.uniforms.uBlinkLR.value.set(bs[0], bs[1]);
    mat.uniforms.uWinkArt.value = wk;   // how far the drawn wink has come down (0 open, 1 shut)
    mat.uniforms.uFace.value.set(fx.brow, fx.cheek * (.6 + .4 * wk), fx.mouth, WK.side);
    const tiltK = still ? 0 : fx.tilt * (WK.side === 0 ? 1 : -1);
    const blMax = Math.max(bs[0], bs[1], wk);
    if (!still) lipSync(now);
    const t = now / 1000, k = still ? 0 : 1;
    const dt = Math.min(.05, Math.max(.001, (now - gazeT) / 1000)); gazeT = now;
    // the pointer: eyes lead (fast spring), the head follows a beat later (slow spring); both ease back to centre when it rests or leaves
    const live = k && pointer.on && now - pointer.at < 3500;
    // idle: with nobody around she slowly looks about a little (slow, uneven drift), so the hand-over to and from the pointer is just a change of target
    const wx = (Math.sin(t * .23) * .3 + Math.sin(t * .57 + 1.3) * .12) * k, wy = (Math.sin(t * .19 + .7) * .16 + Math.sin(t * .43) * .07) * k;
    const tx = live ? pointer.x : wx, ty = live ? pointer.y : wy;
    // idle: tiny darting of the eyes now and then, so she never stares like a doll
    if (now > micro.next) { micro.x = Math.random() * 2 - 1; micro.y = Math.random() * 2 - 1; micro.d = [0, 1].map(() => [(Math.random() - .5) * .12, (Math.random() - .5) * .12]); micro.next = now + 350 + Math.random() * 900; }
    if (now > sacc.next) { sacc.x = (Math.random() - .5) * 2; sacc.y = (Math.random() - .5) * 1.2; sacc.next = now + 900 + Math.random() * 2600; }
    // each eye looks at the pointer from where it sits (so the two converge on it), by an amount that grows with distance and saturates
    const rect = wrap.getBoundingClientRect(), sc = rect.height * .917 / 1024, ox = rect.left + rect.width / 2 - 512 * sc, oy = rect.top + rect.height / 2 - 512 * sc;
    if (wink.at && !spAt) spAt = wink.at + WK.ant;   // the sparkle runs on its own clock so it can fade out after the eye has reopened
    if (spAt && !sparkle.busy) { const tot = (WK.close + WK.hold + WK.open) + 400, p = Math.max(0, (now - spAt) / tot); sparkle.anchor(ox + WK.sparkle[0] * sc, oy + WK.sparkle[1] * sc, 260 * sc); if (WK.expand && !wink.expanded && wink.done === false && (now - spAt) > WK.close + WK.hold - 40) { wink.expanded = true; dispatchEvent(new Event('intro:start')); sparkle.explode({ duration: WK.expandMs, onPeak: () => dispatchEvent(new Event('intro:peak')), done: () => { spAt = 0; } }); } else if (!sparkle.busy) { sparkle.update(Math.min(1, p)); if (p >= 1) spAt = 0; } }
    const toPx = (i, nx, ny) => { const L = LIM[i]; return [nx * (nx > 0 ? L.xp : L.xn), ny * (ny > 0 ? L.yp : L.yn)]; };   // a -1..1 direction -> picture px, within this eye's own limits
    const eyeTarget = (i) => {
      if (!live) return toPx(i, (sacc.x * .12 + wx * .45) * k, (sacc.y * .25 + wy * .6) * k);
      const ex = ox + (EYE_C[0][0] + EYE_C[1][0]) / 2 * sc, ey = oy + (EYE_C[0][1] + EYE_C[1][1]) / 2 * sc, dx = pointer.px - ex, dy = pointer.py - ey, r = Math.hypot(dx, dy) || 1;   // one shared target: both eyes look from the point between them, so they travel the same path
      // aim: each axis maps the pointer's offset to the iris offset on its own (linear near the eyes, easing off far away), so the eyes point at the pointer in both directions, not just along a normalised direction
      const ax = Math.tanh(dx / (innerWidth * .32)), ay = Math.tanh(dy / (innerHeight * .32));
      // micro-saccades: while the pointer sits still the eyes still shiver a hair
      const mx = (micro.x + micro.d[i][0]) * .035 * k, my = (micro.y + micro.d[i][1]) * .05 * k;
      return toPx(i, Math.max(-1, Math.min(1, ax + mx)), Math.max(-1, Math.min(1, ay + my)));
    };
    for (let i = 0; i < 2; i++) {
      const e = eyes[i], [tgx, tgy] = eyeTarget(i);
      // anticipation: when the target jumps, the eye first dips a hair the other way, then goes (the spring does the rest)
      if (blinkAt || (wink.at && i === WK.side && wk > .08)) { /* the eye with a moving lid holds steady (the other keeps following the pointer) */ }
      else {
      const jx = tgx - e.tx, jy = tgy - e.ty;
      if (Math.hypot(jx, jy) > 3.2 && !still) { e.vx -= jx * 9; e.vy -= jy * 9; }
      e.tx = tgx; e.ty = tgy;
      }
      for (let n = 0; n < 2; n++) {                            // a spring with a touch of overshoot, two sub-steps for stability
        const h = dt / 2;
        e.vx += ((e.tx - e.x) * 260 - e.vx * 24) * h; e.vy += ((e.ty - e.y) * 260 - e.vy * 24) * h;
        e.x += e.vx * h; e.y += e.vy * h;
      }
      // the iris never leaves its eye: keep it inside an ellipse well within the opening
      const L = LIM[i], q = Math.hypot(e.x / (e.x > 0 ? L.xp : L.xn), e.y / (e.y > 0 ? L.yp : L.yn)); if (q > 1) { e.x /= q; e.y /= q; }
    }
    const ease = (v, to, tau) => v + (to - v) * (1 - Math.exp(-dt / tau));
    // the head: a softer, slower spring than the eyes (a touch of overshoot), so it settles after the eyes have arrived
    for (let n = 0; n < 2; n++) {
      const h = dt / 2;
      hd.vx += ((tx - hd.x) * 34 - hd.vx * 8.5) * h; hd.vy += ((ty - hd.y) * 34 - hd.vy * 8.5) * h;
      hd.x += hd.vx * h; hd.y += hd.vy * h;
    }
    // upper lid follows a downward gaze, a few px at most, and lets go while she blinks
    const downK = Math.max(0, (eyes[0].y + eyes[1].y) / 2 / LIM[0].yp);
    lidPx += (5 * Math.min(1, downK) * k * (1 - Math.min(1, blMax * 3)) - lidPx) * (1 - Math.exp(-dt / .13));
    mat.uniforms.uLid.value = lidPx;
    // the occasional smile: waits a random while, eases in, holds, eases out; never while she talks or when motion is reduced
    const SM = CFG.smile;
    if (wink.at && !smile.at && !still) { smile.at = now; smile.teeth = false; smile.hold = (WK.close + WK.hold + WK.open) * 1.3; }   // she smiles as she winks
    if (!smile.at && now > smile.next && !talking && !still) { smile.at = now; smile.teeth = Math.random() < SM.teeth; smile.hold = SM.hold[0] + Math.random() * (SM.hold[1] - SM.hold[0]); }
    if (smile.at) {
      const p = now - smile.at, e = p < SM.rise ? p / SM.rise : p < SM.rise + smile.hold ? 1 : 1 - (p - SM.rise - smile.hold) / SM.fall;
      smile.amt = Math.max(0, Math.min(1, e)); smile.amt = smile.amt * smile.amt * (3 - 2 * smile.amt);
      if (p > SM.rise + smile.hold + SM.fall) { smile.at = 0; smile.amt = 0; smile.next = now + SM.min + Math.random() * (SM.max - SM.min); }
    }
    mat.uniforms.uSmile.value = still ? 0 : smile.amt;
    mat.uniforms.uTeeth.value = still || !smile.teeth ? 0 : smile.amt * smile.amt * .9;   // the teeth arrive a little after the smile does
    const upL = bs[0] * 7 + (WK.side === 0 ? wk * 6 : 0), upR = bs[1] * 7 + (WK.side === 1 ? wk * 6 : 0);
                     // the pupils roll up a little under a closing lid, as real eyes do
    mat.uniforms.uGaze.value.set(eyes[0].x, eyes[0].y - upL, eyes[1].x, eyes[1].y - upR);
    const ph = (t / CFG.float.seconds) * Math.PI * 2;
    head.rotation.y = Math.sin(ph * .5) * .03 * k + hd.x * .105;   // yaw: up to ~6 degrees from the pointer, ~8 with the idle drift
    head.rotation.x = Math.sin(ph * .7 + 1) * .025 * k + nod * .03 * k + hd.y * .09 + Math.abs(tiltK) * .014;   // pitch: up to ~5 degrees
    head.rotation.z = Math.sin(ph) * CFG.float.roll * k - hd.x * .05 + tiltK * .038;   // roll: ~3 degrees, a slight tilt toward the side the pointer is on
    head.position.set(0, Math.sin(ph) * CFG.float.y * k - nod * .012 * k, 0);
    // hair: two soft springs chase the head's yaw and its bob. The gap between hair and head is what swings the locks: they trail, overshoot a little, settle
    const yaw = head.rotation.y, bob = head.position.y;
    for (let n = 0; n < 2; n++) {
      const h = dt / 2;
      hair.vx += ((yaw - hair.x) * 30 - hair.vx * 5.2) * h; hair.vy += ((bob - hair.y) * 24 - hair.vy * 4.6) * h;
      hair.x += hair.vx * h; hair.y += hair.vy * h;
    }
    const lim = (v, m) => Math.max(-m, Math.min(m, v));
    mat.uniforms.uHair.value.set(lim((hair.x - yaw) * 130, 12) * k, lim((hair.y - bob) * 260, 8) * k, t, k);
    dust.rotation.y = Math.sin(ph * .3) * .08 * k;
    renderer.render(scene, camera);
  }
  function loop(now) { raf = 0; draw(now); if (visible && !reduce.matches) raf = requestAnimationFrame(loop); }
  const wake = () => { if (!raf && visible && !reduce.matches) { raf = requestAnimationFrame(loop); } };

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake(); }).observe(wrap);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
  reduce.addEventListener('change', () => { cancelAnimationFrame(raf); raf = 0; draw(performance.now()); wake(); });
  new ResizeObserver(resize).observe(wrap);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); wrap.classList.remove('gl-ready'); });
  canvas.addEventListener('webglcontextrestored', () => { wrap.classList.add('gl-ready'); wake(); });

  // she talks when asked: click, tap, or Enter/Space on the portrait. She plays YOUR recording (CFG.voice) and lip-syncs to it.
  // The recording is decoded up front, so the mouth can work from its whole loudness curve: it starts opening a few ms BEFORE the sound
  // (real mouths lead the voice), ignores the room noise between words, and eases with attack and release times instead of snapping.
  // Loudness opens the mouth; the brightness of the sound (zero-crossing rate: low for "oo/ah", high for "ee/ss") picks the shape.
  let talking = false, audio = null, feat = null, silentStart = 0, lastT = 0, prevEn = 0, wowK = 0, nod = 0, enS = 0;
  const FR = .02, LEAD = .06;                      // feature frame (s); how far the mouth leads the sound (s)
  const W = [0, 0, 0, 0], ss = (a, b, x) => { x = Math.min(Math.max((x - a) / (b - a), 0), 1); return x * x * (3 - 2 * x); };
  let actx = null;
  async function analyse(src) {
    const buf = await (await fetch(src)).arrayBuffer();
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const d = (await actx.decodeAudioData(buf)).getChannelData(0), sr = actx.sampleRate, hop = Math.round(sr * FR), n = Math.floor(d.length / hop);
    const rms = new Float32Array(n), zc = new Float32Array(n);
    for (let i = 0; i < n; i++) { let r = 0, z = 0; for (let j = i * hop; j < (i + 1) * hop; j++) { r += d[j] * d[j]; if (j > i * hop && (d[j] > 0) !== (d[j - 1] > 0)) z++; } rms[i] = Math.sqrt(r / hop); zc[i] = z / (hop / sr) / 2; }
    const sorted = Array.from(rms).sort((a, b) => a - b), floor = sorted[Math.floor(n * .15)] * 2.5 + 1e-4, top = Math.max(sorted[Math.floor(n * .97)], floor * 4);
    const en = new Float32Array(n), br = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      en[i] = ss(floor, top * .6, rms[i]);                               // 0 below the noise floor, 1 at the loud part
      let zs = 0, k = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { zs += zc[j]; k++; }
      br[i] = ss(700, 2600, zs / k);                                       // 0 = dark vowel, 1 = bright, hissy
    }
    return { en, br, n };
  }
  const at = (arr, t, n) => { const x = Math.min(Math.max(t / FR, 0), n - 1.001), i = x | 0; return arr[i] + (arr[i + 1] - arr[i]) * (x - i); };
  function lipSync(now) {
    const t = now / 1000, dt = Math.min(Math.max(t - lastT, .001), .1); lastT = t;
    let en = 0, c = .5;
    if (talking && feat && audio && !audio.paused) {
      const ta = audio.currentTime + LEAD; en = ta < feat.n * FR ? at(feat.en, ta, feat.n) : 0; c = at(feat.br, ta, feat.n);
    } else if (talking && !audio) {                         // no recording found: a silent babble so she still looks alive
      en = Math.max(0, Math.sin(t * 9.4) * .5 + .5) * (Math.sin(t * 2.1) > -.7 ? 1 : .1); c = .5 + .5 * Math.sin(t * 2.7);
      if (t - silentStart > 3.2) talking = false;
    }
    enS += (en - enS) * (1 - Math.exp(-dt / (en > enS ? .035 : .075)));   // quick to open, slower to close
    const open = Math.pow(enS, .6);
    wowK = Math.max(wowK * Math.exp(-dt / .09), Math.min(Math.max((en - prevEn) * 5, 0), .6)); prevEn = en;   // a sudden onset reads as a round "o"
    const tg = [open * (1 - c) * (1 - open * .85) * .8, open * (.85 + .15 * (1 - Math.abs(c - .5) * 2)), wowK * (1 - open * .6), open * open * (.4 + .6 * c)];
    const sum = tg[0] + tg[1] + tg[2] + tg[3]; if (sum > 1) for (let i = 0; i < 4; i++) tg[i] /= sum;
    for (let i = 0; i < 4; i++) W[i] += (tg[i] - W[i]) * (1 - Math.exp(-dt / (tg[i] > W[i] ? .05 : .09)));
    mat.uniforms.uV.value.set(W[0] < .01 ? 0 : W[0], W[1] < .01 ? 0 : W[1], W[2] < .01 ? 0 : W[2], W[3] < .01 ? 0 : W[3]);
    nod += (enS - nod) * (1 - Math.exp(-dt / .15));          // the head bobs very slightly with the voice
  }
  function stopTalk() { talking = false; if (audio) { audio.pause(); audio = null; } }
  async function talk(src = CFG.voice) {
    if (reduce.matches || !CFG.talk) return;
    stopTalk(); talking = true; silentStart = performance.now() / 1000; wake();
    const a = new Audio(src); a.preload = 'auto'; audio = a;
    const ended = () => { if (audio === a) stopTalk(); };
    a.addEventListener('ended', ended);
    const missing = () => { if (audio === a) { audio = null; silentStart = performance.now() / 1000; console.info('portrait3d: no voice file at ' + src + ' yet. Put your recording there and she will lip-sync to it.'); } };
    a.addEventListener('error', missing);
    try { feat = await analyse(src); } catch (e) { feat = null; }
    if (audio !== a) return;                                  // stopped or replaced while decoding
    if (!feat) { missing(); return; }
    a.currentTime = 0; a.play().catch(missing);
  }
  if (CFG.talk) {
    wrap.setAttribute('role', 'button'); wrap.tabIndex = 0; wrap.setAttribute('aria-label', 'Hear her say hello'); wrap.style.cursor = 'pointer';
    wrap.addEventListener('click', () => (talking ? stopTalk() : talk()));
    wrap.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); talking ? stopTalk() : talk(); } });

  }

  window.Portrait = { cfg: CFG, mat, talk, blink: () => { nextBlink = 0; }, wink: () => { wink.done = false; wink.expanded = false; wink.next = 0; }, sparkle };   // console: Portrait.blink(), or tune Portrait.cfg.blink live
  resize();
  wrap.classList.add('gl-ready');   // hides the 2D fallback only once the first 3D frame exists
  wake();

  // cut the grey backdrop away: flood-fill inward from the picture's border over neutral, near-black pixels. The hair is warm brown, so the fill
  // stops at it; anything the fill never reaches (the whole subject, and any dark pocket inside it) stays solid
  function buildMatte(image) {
    const N = 1024, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data, bg = new Uint8Array(N * N), stack = [];
    const isBg = i => { const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2]; return r + gg + b < 150 && Math.abs(r - b) <= 5 && Math.abs(r - gg) <= 5; };
    const push = i => { if (!bg[i] && isBg(i)) { bg[i] = 1; stack.push(i); } };
    for (let k = 0; k < N; k++) { push(k); push((N - 1) * N + k); push(k * N); push(k * N + N - 1); }
    while (stack.length) { const i = stack.pop(), x = i % N; if (x > 0) push(i - 1); if (x < N - 1) push(i + 1); if (i >= N) push(i - N); if (i < N * (N - 1)) push(i + N); }
    const out = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) { const v = bg[i] ? 0 : 255; out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = v; out.data[i * 4 + 3] = 255; }
    g.putImageData(out, 0, 0);
    const m = document.createElement('canvas'); m.width = m.height = N;
    const h = m.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, N, N);
    h.filter = 'blur(1.4px)'; h.drawImage(c, 0, 0);          // a soft edge, so the hair does not look cut out with scissors
    return m;
  }
  function measureEyes(image) {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, 1024, 1024);
    const img = g.getImageData(0, 0, 1024, 1024), px = img.data;
    const L = (x, y) => { const i = (y * 1024 + x) * 4; return px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11; };
    const X0 = 295, Y0 = 530, W = 430, H = 140;
    const eyes = EYE_D.map(d => {
      const path = new Path2D(d), dark = new Uint8Array(W * H), inside = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!g.isPointInPath(path, X0 + x, Y0 + y)) continue;
        inside[y * W + x] = 1;
        if (L(X0 + x, Y0 + y) < 40) dark[y * W + x] = 1;                                   // pupil / iris: near black
      }
      // the iris = the largest connected dark blob (lash tips and liner slivers are small); its widest row gives centre and radius
      const seen = new Uint8Array(W * H); let best = [];
      for (let s = 0; s < W * H; s++) {
        if (!dark[s] || seen[s]) continue;
        const comp = [], stack = [s]; seen[s] = 1;
        while (stack.length) {
          const p = stack.pop(); comp.push(p);
          const x = p % W, y = (p / W) | 0;
          for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) if (q >= 0 && dark[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
        }
        if (comp.length > best.length) best = comp;
      }
      const rows = new Map();
      best.forEach(p => { const y = (p / W) | 0, x = p % W, r = rows.get(y) || [x, x]; r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); rows.set(y, r); });
      let wy = 0, wx0 = 0, wx1 = 0;
      rows.forEach(([a, b], y) => { if (b - a > wx1 - wx0) { wx0 = a; wx1 = b; wy = y; } });
      return { cx: X0 + (wx0 + wx1) / 2, cy: Y0 + wy, r: (wx1 - wx0) / 2, inside };
    });

    // a clean plate: paint the iris (and its dark fringe) out of each eye by diffusing the surrounding white inward, so the
    // white keeps its real brightness and shading wherever the iris moves away from
    eyes.forEach(e => {
      const unk = new Uint8Array(W * H), cur = new Float32Array(W * H * 3), nxt = new Float32Array(W * H * 3);
      let n = 0, sr = 0, sg = 0, sb = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = y * W + x; if (!e.inside[k]) continue;
        const gx = X0 + x, gy = Y0 + y, d = Math.hypot(gx - e.cx, gy - e.cy), i = (gy * 1024 + gx) * 4, l = L(gx, gy);
        if (d < e.r + 3 || (d < e.r + 22 && l < 110)) unk[k] = 1;
        else if (l > 190) { sr += px[i]; sg += px[i + 1]; sb += px[i + 2]; n++; }
        cur[k * 3] = px[i]; cur[k * 3 + 1] = px[i + 1]; cur[k * 3 + 2] = px[i + 2];
      }
      for (let k = 0; k < W * H; k++) if (unk[k]) { cur[k * 3] = sr / n; cur[k * 3 + 1] = sg / n; cur[k * 3 + 2] = sb / n; }
      nxt.set(cur);
      for (let it = 0; it < 160; it++) {
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
          const k = y * W + x; if (!unk[k]) continue;
          let a = 0, b = 0, cc = 0, m = 0;
          for (const q of [k - 1, k + 1, k - W, k + W]) if (e.inside[q]) { a += cur[q * 3]; b += cur[q * 3 + 1]; cc += cur[q * 3 + 2]; m++; }
          if (m) { nxt[k * 3] = a / m; nxt[k * 3 + 1] = b / m; nxt[k * 3 + 2] = cc / m; }
        }
        cur.set(nxt);
      }
      for (let k = 0; k < W * H; k++) if (unk[k]) { const gi = ((Y0 + ((k / W) | 0)) * 1024 + X0 + (k % W)) * 4; px[gi] = cur[k * 3]; px[gi + 1] = cur[k * 3 + 1]; px[gi + 2] = cur[k * 3 + 2]; }
    });
    g.putImageData(img, 0, 0);
    return { eyes, plate: c };
  }
  function buildEyeMask() {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
    const eyes = EYE_D.map(d => new Path2D(d));
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#f00'; eyes.forEach(p => g.fill(p));                                   // red: the eyeball (moves the iris)
    g.fillStyle = '#0f0'; g.strokeStyle = '#0f0'; g.lineWidth = 10; g.lineJoin = 'round';  // green: the same, grown ~8px so a closed lid also covers the rim of white
    eyes.forEach(p => { g.fill(p); g.stroke(p); });
    return c;
  }

  // ---- the relief: a head-shaped depth map laid over this portrait's layout (image pixels, 1024 x 1024)
  // separable box blur, three passes ~ a gaussian; the depth is a grey map so one channel is enough
  function smooth(g, S, r) {
    const img = g.getImageData(0, 0, S, S), d = img.data, a = new Float32Array(S * S), t = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) a[i] = d[i * 4];
    const pass = (src, dst, horizontal) => {
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          let sum = 0, n = 0;
          for (let o = -r; o <= r; o++) {
            const xx = horizontal ? x + o : x, yy = horizontal ? y : y + o;
            if (xx < 0 || yy < 0 || xx >= S || yy >= S) continue;
            sum += src[yy * S + xx]; n++;
          }
          dst[y * S + x] = sum / n;
        }
      }
    };
    const rr = Math.max(1, Math.round(r / 2));
    const sub = rr; r = sub;   // three passes at a third of the radius
    for (let i = 0; i < 3; i++) { pass(a, t, true); pass(t, a, false); }
    for (let i = 0; i < S * S; i++) { const v = a[i]; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
  }
  function buildDepth() {
    const S = 512, k = S / 1024, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'lighten';
    const blob = (x, y, rx, ry, a, b, hold = 0) => {      // soft ellipse: value a at the centre, b at the rim
      g.save(); g.translate(x * k, y * k); g.scale(rx * k, ry * k);
      const f = v => { const n = Math.round(v * 255); return `rgb(${n},${n},${n})`; };
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, f(a)); if (hold) gr.addColorStop(hold, f(a + (b - a) * hold * .4)); gr.addColorStop(1, f(b));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 6.2832); g.fill(); g.restore();
    };
    // every shape falls off to the value of whatever it sits on, so no edge is a cliff (cliffs are what tear the picture)
    blob(480, 640, 380, 440, .38, .10);                    // the hair mass sits behind the face
    blob(240, 590, 62, 92, .52, .38); blob(785, 590, 62, 92, .52, .38);       // ears, melting into the hair
    blob(508, 585, 240, 295, 1, .42, .30);                 // the face: a dome whose rim meets the hair
    blob(512, 370, 275, 125, .70, .42);                    // hair parting / crown
    blob(385, 480, 95, 28, .95, .70); blob(640, 480, 95, 28, .95, .70);       // brow ridges
    blob(510, 668, 55, 62, 1.0, .72);                      // nose
    blob(505, 752, 88, 36, .98, .74);                      // lips
    blob(360, 670, 90, 78, .92, .72); blob(660, 670, 90, 78, .92, .72);       // cheeks
    g.globalCompositeOperation = 'source-over';
    smooth(g, S, CFG.blur);
    return c;
  }
}
