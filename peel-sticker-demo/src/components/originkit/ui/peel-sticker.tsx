/* eslint-disable */
// Delivered by Originkit · stack: nextjs · styling: tailwind
"use client";

const RenderTarget = {
  current: () => "preview",
  hasRestrictions: () => false,
  canvas: "canvas",
  export: "export",
  preview: "preview",
  thumbnail: "thumbnail",
};

"use client"

// Delivered by Originkit · stack: framer
// Paste into a Framer code component. Property controls included.
import * as React from "react"
import { useEffect, useRef } from "react"
/** The frame the composition is laid out for. */
const REF_ASPECT = 1200 / 800

const DEFAULT_PLACEMENT = { x: 0, y: 0, angle: 0, tilt: 0 }

/** Tuning values. Stripped at publish; the tuned values are baked in here. */
const ADVANCED_DEFAULTS = {
    hover: 50,
    grain: 0,
    vignette: 0,
    markColor: "#000000",
    borderColor: "#FFFFFF",
    backColor: "#D6D6D9",
    backTextColor: "#9A9A9D",
    backTextSize: 13,
    backTextAngle: -30,
    shadowColor: "#000000",
    shadowBlur: 24,
    shadowOffset: 8,
    shadowOpacity: 30,
    liftBlur: 48,
    liftOffset: 18,
    liftScale: 2,
    settleMs: 180,
    creaseWidth: 18,
    creaseLight: 75,
    creaseShade: 30,
    flapShadowBlur: 18,
    flapShadowOpacity: 40,
    rimWidth: 4,
    shineReach: 170,
    shineBands: 2,
    sheen: 8,
    peelMs: 1000,
    holdMs: 250,
    restMs: 1300,
    peelDepth: 80,
    dragFollow: 35,
    captionColor: "#7A7A7E",
    captionSize: 13,
}

// ── moved controls (builder) ──
/**
 * Controls moved in the builder: into Advanced, out of it, or into groups of
 * their own. The code reads each one where it was first written, so the props
 * are put back in that shape before anything reads them.
 */
const MOVED_CONTROLS: { into: Record<string, string>; out: Record<string, string> } = {"into":{},"out":{"hover":"advanced"}}
const GROUP_FALLBACKS: Record<string, Record<string, unknown>> = { advanced: ADVANCED_DEFAULTS }
function withMovedControls<T extends object>(props: T): T {
    const from = props as Record<string, unknown>
    const out: Record<string, unknown> = { ...from }
    for (const [k, g] of Object.entries(MOVED_CONTROLS.into)) {
        out[k] = (from[g] as Record<string, unknown> | undefined)?.[k] ?? GROUP_FALLBACKS[g]?.[k]
    }
    for (const [k, g] of Object.entries(MOVED_CONTROLS.out)) {
        if (out[k] !== undefined) out[g] = { ...(out[g] as object | undefined), [k]: out[k] }
    }
    return out as T
}
// ── /moved controls ──

/* ---- Sound ---------------------------------------------------------------
 * Tiny synthesized cues, no files and no network. Silent unless the `sound`
 * prop is on, and only ever played from a real user action (pointer or key),
 * never from autoplay, timers or demo cursors. One shared AudioContext lives
 * on window so many components do not each open their own. */
type Cue = "tick" | "click" | "pop" | "on" | "off" | "whoosh" | "drop" | "success" | "error" | "type"
const cueAt: Record<string, number> = {}

function playCue(cue: Cue, volume = 0.5, minGap = 45, pitch = 1) {
    if (typeof window === "undefined" || volume <= 0) return
    const stamp = Date.now()
    if (stamp - (cueAt[cue] || 0) < minGap) return
    cueAt[cue] = stamp
    try {
        const w = window as unknown as {
            AudioContext?: typeof AudioContext
            webkitAudioContext?: typeof AudioContext
            __okAudio?: AudioContext
        }
        const AC = w.AudioContext || w.webkitAudioContext
        if (!AC) return
        const ctx: AudioContext = (w.__okAudio = w.__okAudio || new AC())
        if (ctx.state === "suspended") ctx.resume()
        const t0 = ctx.currentTime
        const out = ctx.createGain()
        out.gain.value = Math.min(1, volume) * 0.4
        out.connect(ctx.destination)
        const tone = (type: OscillatorType, f0: number, f1: number, dur: number, gain = 1, delay = 0) => {
            const o = ctx.createOscillator()
            const g = ctx.createGain()
            const s = t0 + delay
            o.type = type
            o.frequency.setValueAtTime(f0 * pitch, s)
            o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * pitch), s + dur)
            g.gain.setValueAtTime(0.0001, s)
            g.gain.exponentialRampToValueAtTime(gain, s + 0.006)
            g.gain.exponentialRampToValueAtTime(0.0001, s + dur)
            o.connect(g)
            g.connect(out)
            o.start(s)
            o.stop(s + dur + 0.02)
        }
        const noise = (dur: number, f0: number, f1: number, gain = 1, delay = 0) => {
            const n = Math.max(1, Math.floor(ctx.sampleRate * dur))
            const buf = ctx.createBuffer(1, n, ctx.sampleRate)
            const d = buf.getChannelData(0)
            for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
            const src = ctx.createBufferSource()
            const f = ctx.createBiquadFilter()
            const g = ctx.createGain()
            const s = t0 + delay
            src.buffer = buf
            f.type = "bandpass"
            f.Q.value = 0.9
            f.frequency.setValueAtTime(f0 * pitch, s)
            f.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * pitch), s + dur)
            g.gain.setValueAtTime(0.0001, s)
            g.gain.exponentialRampToValueAtTime(gain, s + 0.01)
            g.gain.exponentialRampToValueAtTime(0.0001, s + dur)
            src.connect(f)
            f.connect(g)
            g.connect(out)
            src.start(s)
        }
        if (cue === "tick") tone("triangle", 2300, 1900, 0.035, 0.55)
        else if (cue === "click") {
            noise(0.025, 3200, 2400, 0.7)
            tone("sine", 190, 120, 0.04, 0.5)
        } else if (cue === "pop") tone("sine", 540, 190, 0.12, 0.9)
        else if (cue === "on") {
            tone("sine", 520, 520, 0.09, 0.6)
            tone("sine", 780, 780, 0.12, 0.6, 0.07)
        } else if (cue === "off") {
            tone("sine", 650, 650, 0.09, 0.5)
            tone("sine", 420, 420, 0.12, 0.5, 0.07)
        } else if (cue === "whoosh") noise(0.24, 500, 2600, 0.8)
        else if (cue === "drop") {
            tone("sine", 170, 55, 0.16, 0.95)
            noise(0.05, 900, 400, 0.4)
        } else if (cue === "success") {
            tone("triangle", 523, 523, 0.11, 0.55)
            tone("triangle", 659, 659, 0.11, 0.55, 0.075)
            tone("triangle", 784, 784, 0.18, 0.6, 0.15)
        } else if (cue === "error") {
            tone("square", 160, 120, 0.13, 0.35)
            tone("square", 150, 110, 0.15, 0.35, 0.16)
        } else if (cue === "type") {
            noise(0.014, 3800, 3000, 0.55)
            tone("square", 1500 + Math.random() * 300, 1100, 0.02, 0.18)
        }
    } catch {
        /* audio blocked or unsupported: stay silent */
    }
}
/* ---- end Sound ---------------------------------------------------------- */


const DEFAULT_IMAGE = {"src":"/blocks/dolphin-sticker.png","alt":""}

const X_PATH =
    "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
const X_BOX = { x: 1.254, y: 2.25, w: 21.556, h: 19.5 }

// Demo peels: drag direction (deg, y down) and share of the sticker's extent
const DEMO_STEPS = [
    { a: 33, d: 1 },
    { a: 78, d: 0.62 },
    { a: 215, d: 0.8 },
    { a: 300, d: 0.55 },
]

const RAINBOW = ["#FF4D5E", "#FFB830", "#F4F06A", "#5CF0E6", "#5B8CFF", "#C86BFF"]

// ── helpers ──

function srcOf(v: PeelStickerProps["image"]): string {
    if (!v) return ""
    if (typeof v === "string") return v
    return typeof v.src === "string" ? v.src : ""
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

function bezier(x1: number, y1: number, x2: number, y2: number) {
    const b = (t: number, a: number, c: number) =>
        3 * a * t * (1 - t) * (1 - t) + 3 * c * t * t * (1 - t) + t * t * t
    return (x: number) => {
        if (x <= 0) return 0
        if (x >= 1) return 1
        let lo = 0
        let hi = 1
        let t = x
        for (let i = 0; i < 24; i++) {
            t = (lo + hi) / 2
            if (b(t, x1, x2) < x) lo = t
            else hi = t
        }
        return b(t, y1, y2)
    }
}
const peelEase = bezier(0.65, 0, 0.35, 1)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3)

function parseRGB(c: string): [number, number, number] {
    if (typeof c !== "string") return [0, 0, 0]
    const s = c.trim()
    if (s[0] === "#") {
        let h = s.slice(1)
        if (h.length === 3 || h.length === 4)
            h = h
                .slice(0, 3)
                .split("")
                .map((ch) => ch + ch)
                .join("")
        const n = parseInt(h.slice(0, 6), 16)
        if (isNaN(n)) return [0, 0, 0]
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    const m = s.match(/[\d.]+/g)
    if (m && m.length >= 3) return [+m[0], +m[1], +m[2]]
    return [0, 0, 0]
}
function rgba(c: string, a: number) {
    const [r, g, b] = parseRGB(c)
    return `rgba(${r},${g},${b},${clamp01(a)})`
}

function makeCanvas(w: number, h: number) {
    const c = document.createElement("canvas")
    c.width = Math.max(1, Math.ceil(w))
    c.height = Math.max(1, Math.ceil(h))
    return c
}
function ctx2d(c: HTMLCanvasElement, read = false) {
    return c.getContext("2d", read ? { willReadFrequently: true } : undefined) as CanvasRenderingContext2D
}

function tinted(src: HTMLCanvasElement, color: string) {
    const c = makeCanvas(src.width, src.height)
    const g = ctx2d(c)
    g.drawImage(src, 0, 0)
    g.globalCompositeOperation = "source-in"
    g.fillStyle = color
    g.fillRect(0, 0, c.width, c.height)
    return c
}

/**
 * Distance from every grid point to the line where `f` crosses zero, negative where f is. Each point
 * keeps the sub-texel crossing nearest to it and hands it on over two sweeps, so the distances never
 * inherit the staircase of the pixels they were measured from.
 */
function signedDistance(f: Float32Array, gw: number, gh: number, seeds?: { sx?: Float32Array; sy?: Float32Array }) {
    const n = gw * gh
    const sx = new Float32Array(n)
    const sy = new Float32Array(n)
    const d2 = new Float32Array(n).fill(Infinity)
    const seed = (i: number, ix: number, iy: number, x: number, y: number) => {
        const d = (x - ix) * (x - ix) + (y - iy) * (y - iy)
        if (d < d2[i]) {
            d2[i] = d
            sx[i] = x
            sy[i] = y
        }
    }
    for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
            const i = y * gw + x
            const a = f[i]
            if (x + 1 < gw && a <= 0 !== f[i + 1] <= 0) {
                const c = x + a / (a - f[i + 1])
                seed(i, x, y, c, y)
                seed(i + 1, x + 1, y, c, y)
            }
            if (y + 1 < gh && a <= 0 !== f[i + gw] <= 0) {
                const c = y + a / (a - f[i + gw])
                seed(i, x, y, x, c)
                seed(i + gw, x, y + 1, x, c)
            }
        }
    }
    const take = (i: number, x: number, y: number, j: number) => {
        if (d2[j] < Infinity) seed(i, x, y, sx[j], sy[j])
    }
    // Each row is swept both ways: one direction alone leaves whole wedges holding a crossing that
    // is not the nearest, which shows as a bumpy outline along edges running with the grid.
    for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
            const i = y * gw + x
            if (y > 0) {
                if (x > 0) take(i, x, y, i - gw - 1)
                take(i, x, y, i - gw)
                if (x + 1 < gw) take(i, x, y, i - gw + 1)
            }
            if (x > 0) take(i, x, y, i - 1)
        }
        for (let x = gw - 2; x >= 0; x--) take(y * gw + x, x, y, y * gw + x + 1)
    }
    for (let y = gh - 1; y >= 0; y--) {
        for (let x = gw - 1; x >= 0; x--) {
            const i = y * gw + x
            if (y + 1 < gh) {
                if (x + 1 < gw) take(i, x, y, i + gw + 1)
                take(i, x, y, i + gw)
                if (x > 0) take(i, x, y, i + gw - 1)
            }
            if (x + 1 < gw) take(i, x, y, i + 1)
        }
        for (let x = 1; x < gw; x++) take(y * gw + x, x, y, y * gw + x - 1)
    }
    for (let i = 0; i < n; i++) d2[i] = f[i] > 0 ? Math.sqrt(d2[i]) : -Math.sqrt(d2[i])
    // The crossing each point is nearest to, in grid texels, for callers that need its direction.
    if (seeds) {
        seeds.sx = sx
        seeds.sy = sy
    }
    return d2
}

/** Longest side of the grid the die line is solved on. A distance field stays smooth when upsampled, so this holds a Border drag at speed without showing in the outline. */
const FIELD_MAX = 760
/** Inside corners of the die line turn on this share of Border. A cutter cannot pivot on a point, and a plain offset leaves a pinched notch wherever two curves of the artwork meet. */
const DIE_FILLET = 0.6

/** The least alpha that counts as artwork: any at all, so nothing of the picture can land outside the white. */
const ART_ALPHA = 0.5 / 255
/** Texels past a hard edge left to it: wider than an antialiased edge's ramp at grid scale. */
const EDGE_RAMP = 3

/**
 * The die line round the artwork: everything within `B` of it, closed by DIE_FILLET so inside corners
 * round off. Returns the white body and the band `rimW` inside its edge, both with a one-pixel ramp.
 * Throws on a tainted picture, whose alpha cannot be read.
 *
 * `corner` is how round the margin turns at the artwork's outer corners, 0…B. At B (the default) the
 * margin is a plain offset, round by exactly Border. Below it, in the four corner zones beyond the
 * artwork's bounds, the margin is grown by a rounded square instead of a disc: a square corner of the
 * artwork then gets a corner of that radius, and everywhere else (every side, any diagonal edge of a
 * cut-out) the margin stays exactly Border wide.
 */
function dieCut(art: HTMLCanvasElement, s: number, B: number, rimW: number, color: string, corner = B) {
    const r = B * DIE_FILLET
    const m = r + 2 // room for the closing to run past the bake box
    const g = Math.min(s, FIELD_MAX / (Math.max(art.width, art.height) / s + 2 * m))
    const gw = Math.ceil((art.width / s + 2 * m) * g)
    const gh = Math.ceil((art.height / s + 2 * m) * g)
    const grid = makeCanvas(gw, gh)
    const gg = ctx2d(grid, true)
    gg.imageSmoothingQuality = "high"
    gg.drawImage(art, m * g, m * g, (art.width / s) * g, (art.height / s) * g)
    const a = gg.getImageData(0, 0, gw, gh).data
    const f = new Float32Array(gw * gh)
    // Two readings of the artwork. Half alpha fixes a hard edge to a fraction of a texel, but it leaves
    // out whatever fades, like a reflection trailing away below a figure, which would then hang out
    // past the white. A reading of any alpha at all holds that, but along a hard edge it would run
    // down the foot of the antialiasing ramp, where the crossing snaps from texel to texel. So the
    // second reading sees only what lies beyond the first and its ramp, and the outline is their union.
    for (let i = 0; i < f.length; i++) f[i] = 0.5 - a[i * 4 + 3] / 255
    const se: { sx?: Float32Array; sy?: Float32Array } = {}
    const edge = signedDistance(f, gw, gh, se)
    for (let i = 0; i < f.length; i++) f[i] = ART_ALPHA - (edge[i] < EDGE_RAMP ? 0 : a[i * 4 + 3] / 255)
    const sf: { sx?: Float32Array; sy?: Float32Array } = {}
    const faint = signedDistance(f, gw, gh, sf)
    // Grown by B + r. In the corner zones the growth is a rounded square of half-size B + r and corner
    // radius corner + r, measured on the offset to the nearest point of the artwork (a rounded-box
    // distance); at corner = B that is the disc of radius B + r, exactly the plain offset.
    const a0 = (B + r) * g
    const c0 = (Math.min(B, Math.max(0, corner)) + r) * g
    const k = a0 - c0
    let bx0 = gw, bx1 = -1, by0 = gh, by1 = -1
    if (k > 1e-6) {
        for (let i = 0; i < f.length; i++) {
            if (Math.min(edge[i], faint[i]) > 0) continue
            const x = i % gw, y = (i / gw) | 0
            if (x < bx0) bx0 = x
            if (x > bx1) bx1 = x
            if (y < by0) by0 = y
            if (y > by1) by1 = y
        }
    }
    for (let i = 0; i < f.length; i++) {
        const fromEdge = edge[i] <= faint[i]
        const dist = fromEdge ? edge[i] : faint[i]
        const S = fromEdge ? se : sf
        const x = i % gw, y = (i / gw) | 0
        const inZone = (x < bx0 || x > bx1) && (y < by0 || y > by1)
        if (k <= 1e-6 || dist <= 0 || !inZone || !S.sx || !S.sy) {
            f[i] = dist - a0
            continue
        }
        const qx = Math.abs(x - S.sx[i]) - k
        const qy = Math.abs(y - S.sy[i]) - k
        f[i] = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - c0
    }
    const die = signedDistance(f, gw, gh)
    // The closing's way back in: the outline sits r inside the grown line, which keeps outer corners
    // at `corner` and turns inside ones on r.
    const out = die
    for (let i = 0; i < out.length; i++) out[i] += r * g

    const W = art.width
    const H = art.height
    const sil = new ImageData(W, H)
    const band = new ImageData(W, H)
    const [cr, cg, cb] = parseRGB(color)
    const px = s / g // field texels to bake pixels
    for (let y = 0, o = 0; y < H; y++) {
        const v = Math.min(gh - 1.001, Math.max(0, ((y + 0.5) / s + m) * g - 0.5))
        const v0 = v | 0
        const fy = v - v0
        for (let x = 0; x < W; x++, o += 4) {
            const u = Math.min(gw - 1.001, Math.max(0, ((x + 0.5) / s + m) * g - 0.5))
            const u0 = u | 0
            const fx = u - u0
            const i = v0 * gw + u0
            const top = out[i] + (out[i + 1] - out[i]) * fx
            const bot = out[i + gw] + (out[i + gw + 1] - out[i + gw]) * fx
            const d = top + (bot - top) * fy // negative inside the die line
            const body = clamp01(0.5 - d * px)
            const core = clamp01(0.5 - (d + rimW * g) * px)
            sil.data[o] = band.data[o] = cr
            sil.data[o + 1] = band.data[o + 1] = cg
            sil.data[o + 2] = band.data[o + 2] = cb
            sil.data[o + 3] = body * 255
            band.data[o + 3] = (body - core) * 255
        }
    }
    const silC = makeCanvas(W, H)
    ctx2d(silC).putImageData(sil, 0, 0)
    const rimC = makeCanvas(W, H)
    ctx2d(rimC).putImageData(band, 0, 0)
    return { sil: silC, rim: rimC }
}

// Minkowski dilation by stamping in small steps: rounded outer corners. Only for a picture without
// CORS, whose alpha cannot be read for the die line above.
function dilate(src: HTMLCanvasElement, r: number) {
    let cur = src
    let done = 0
    while (done < r - 0.01) {
        const d = Math.min(5, r - done)
        const nx = makeCanvas(src.width, src.height)
        const g = ctx2d(nx)
        g.drawImage(cur, 0, 0)
        for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2
            g.drawImage(cur, Math.cos(a) * d, Math.sin(a) * d)
        }
        cur = nx
        done += d
    }
    return cur
}

function shadowOf(sil: HTMLCanvasElement, blur: number, color: string, pad: number) {
    const c = makeCanvas(sil.width + pad * 2, sil.height + pad * 2)
    const g = ctx2d(c)
    const shift = c.width + 200
    g.shadowColor = color
    g.shadowBlur = blur
    g.shadowOffsetX = shift
    g.drawImage(sil, pad - shift, pad)
    return c
}

function drawArt(g: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, w: number, h: number, mark: string) {
    if (img) {
        g.drawImage(img, x, y, w, h)
        return
    }
    g.save()
    g.translate(x, y)
    g.scale(w / X_BOX.w, h / X_BOX.h)
    g.translate(-X_BOX.x, -X_BOX.y)
    g.fillStyle = mark
    g.fill(new Path2D(X_PATH), "evenodd")
    g.restore()
}

type Baked = {
    w: number
    h: number
    s: number
    /** Clear margin round the box in every bake, in layout units, so no edge is cut flat where it touches the box. */
    e: number
    pad: number
    front: HTMLCanvasElement
    back: HTMLCanvasElement
    sil: HTMLCanvasElement
    rim: HTMLCanvasElement
    shadowRest: HTMLCanvasElement
    shadowLift: HTMLCanvasElement
    edges: Float32Array
    mask: Uint8Array | null
    mw: number
    mh: number
    cx: number
    cy: number
}

/** The long edge of the artwork in layout units; Border and the shadows are measured against it. */
const DESIGN = 560
/** Most pixels any canvas draws; a magnified frame stops gaining sharpness here. */
const MAX_PIXELS = 4.2e6
/** How much smaller than the bake the sheen is worked: it has no detail to lose. */
const SHEEN_SHRINK = 3
/** Tilt's perspective distance, in frame heights: long enough that a lean reads as a turn, not a wedge. */
const LEAN_DEPTH = 2.5

function bake(img: HTMLImageElement | null, aspect: number, size: number, B: number, dpr: number, text: string, adv: typeof ADVANCED_DEFAULTS, innerR = 0, outerR = B): Baked {
    const artW = aspect >= 1 ? size : size * aspect
    const artH = aspect >= 1 ? size / aspect : size
    const w = artW + 2 * B
    const h = artH + 2 * B
    let s = dpr
    if (Math.max(w, h) * s > 2600) s = 2600 / Math.max(w, h)
    const clear = 3 // px: the outline's ramp and curves must not meet the canvas edge
    const e = clear / s
    const W = Math.ceil(w * s) + 2 * clear
    const H = Math.ceil(h * s) + 2 * clear

    // Inner Radius rounds the picture itself; Outer Radius the margin's outer corners, on its own.
    // Up to Border, the die line is cut round the unrounded picture with a corner of Outer Radius.
    // Past it, round a copy rounded by Outer − Border, grown by a plain Border offset. Either way the
    // outer corner is exactly Outer Radius, whatever Inner Radius is.
    const maxR = Math.min(artW, artH) / 2
    const Ri = Math.min(maxR, Math.max(0, innerR))
    const Ro = Math.max(0, outerR)
    const Rd = Math.min(maxR, Math.max(0, Ro - B))
    const paintArt = (r: number) => {
        const c = makeCanvas(W, H)
        const g = ctx2d(c)
        if (r > 0) {
            g.beginPath()
            g.roundRect(clear + B * s, clear + B * s, artW * s, artH * s, r * s)
            g.clip()
        }
        drawArt(g, img, clear + B * s, clear + B * s, artW * s, artH * s, adv.markColor)
        return c
    }
    const art = paintArt(Ri)
    const dieArt = Rd === Ri ? art : paintArt(Rd)

    const rimW = Math.min(B, Math.max(0, adv.rimWidth))
    let cut: { sil: HTMLCanvasElement; rim: HTMLCanvasElement } | null = null
    if (B > 0) {
        try {
            cut = dieCut(dieArt, s, B, rimW, adv.borderColor, Math.min(Ro, B))
        } catch (err) {
            cut = null // tainted (picture without CORS): stamp the border instead
        }
    }
    let sil: HTMLCanvasElement
    let rim: HTMLCanvasElement
    if (cut) {
        sil = cut.sil
        rim = cut.rim
    } else {
        // With no margin at all, this leaves the artwork as its own outline.
        const inner = dilate(art, (B - rimW) * s)
        sil = tinted(dilate(inner, rimW * s), adv.borderColor)
        rim = makeCanvas(W, H)
        const rg = ctx2d(rim)
        rg.drawImage(sil, 0, 0)
        rg.globalCompositeOperation = "destination-out"
        rg.drawImage(tinted(inner, "#000"), 0, 0)
    }

    const front = makeCanvas(W, H)
    const fg = ctx2d(front)
    fg.drawImage(sil, 0, 0)
    // Cut with the die line, so a very round Outer Radius trims the picture's corner rather than
    // letting it hang past the white. Elsewhere the picture lies wholly inside the white.
    if (cut) fg.globalCompositeOperation = "source-atop"
    fg.drawImage(art, 0, 0)

    const back = makeCanvas(W, H)
    const bg = ctx2d(back)
    bg.drawImage(sil, 0, 0)
    bg.globalCompositeOperation = "source-in"
    bg.fillStyle = adv.backColor
    bg.fillRect(0, 0, W, H)
    bg.globalCompositeOperation = "source-atop"
    const lg = bg.createLinearGradient(0, 0, W, H)
    lg.addColorStop(0, "rgba(255,255,255,0.22)")
    lg.addColorStop(0.5, "rgba(255,255,255,0)")
    lg.addColorStop(1, "rgba(0,0,0,0.08)")
    bg.fillStyle = lg
    bg.fillRect(0, 0, W, H)
    if (text && text.trim()) {
        const fs = Math.max(4, adv.backTextSize * s)
        bg.save()
        bg.translate(W / 2, H / 2)
        bg.rotate((adv.backTextAngle * Math.PI) / 180)
        bg.scale(-1, 1) // printed to be read through the flip
        bg.font = `500 ${fs}px Inter, "Helvetica Neue", Arial, sans-serif`
        bg.fillStyle = adv.backTextColor
        bg.textBaseline = "middle"
        const tw = bg.measureText(text).width + fs * 1.8
        const rowH = fs * 2.4
        const R = Math.hypot(W, H) / 2 + tw
        let row = 0
        for (let y = -R; y <= R; y += rowH, row++) {
            for (let x = -R + (row % 2) * tw * 0.5; x <= R; x += tw) bg.fillText(text, x, y)
        }
        bg.restore()
    }

    const pad = Math.ceil((Math.max(adv.shadowBlur, adv.liftBlur) * 1.5 + Math.max(adv.shadowOffset, adv.liftOffset) + 6) * s)
    const shadowRest = shadowOf(sil, Math.max(0, adv.shadowBlur) * s, adv.shadowColor, pad)
    const shadowLift = shadowOf(sil, Math.max(0, adv.liftBlur) * s, adv.shadowColor, pad)

    // Alpha map for edges, grabbing and centroid
    const q = Math.min(1, 200 / Math.max(w, h))
    const mw = Math.max(4, Math.round(w * q))
    const mh = Math.max(4, Math.round(h * q))
    let mask: Uint8Array | null = null
    try {
        const sm = makeCanvas(mw, mh)
        const sg = ctx2d(sm, true)
        sg.drawImage(sil, clear, clear, W - 2 * clear, H - 2 * clear, 0, 0, mw, mh)
        const d = sg.getImageData(0, 0, mw, mh).data
        mask = new Uint8Array(mw * mh)
        for (let i = 0; i < mw * mh; i++) mask[i] = d[i * 4 + 3] > 110 ? 1 : 0
    } catch (e) {
        mask = null // tainted (picture without CORS): fall back to the box
    }
    const pts: number[] = []
    let sx = 0
    let sy = 0
    let cnt = 0
    if (mask) {
        for (let y = 0; y < mh; y++) {
            for (let x = 0; x < mw; x++) {
                if (!mask[y * mw + x]) continue
                cnt++
                sx += x
                sy += y
                const edge =
                    x === 0 || y === 0 || x === mw - 1 || y === mh - 1 ||
                    !mask[y * mw + x - 1] || !mask[y * mw + x + 1] ||
                    !mask[(y - 1) * mw + x] || !mask[(y + 1) * mw + x]
                if (edge) pts.push(((x + 0.5) / mw) * w, ((y + 0.5) / mh) * h)
            }
        }
    }
    if (pts.length === 0) {
        mask = null
        const st = 6
        for (let x = 0; x <= w; x += st) pts.push(x, 0, x, h)
        for (let y = st; y < h; y += st) pts.push(0, y, w, y)
    }
    return {
        w, h, s, e, pad, front, back, sil, rim, shadowRest, shadowLift,
        edges: new Float32Array(pts), mask, mw, mh,
        cx: cnt ? ((sx / cnt + 0.5) / mw) * w : w / 2,
        cy: cnt ? ((sy / cnt + 0.5) / mh) * h : h / 2,
    }
}

function nearestEdge(b: Baked, x: number, y: number) {
    const e = b.edges
    let best = Infinity
    let bx = 0
    let by = 0
    for (let i = 0; i < e.length; i += 2) {
        const dx = e[i] - x
        const dy = e[i + 1] - y
        const d = dx * dx + dy * dy
        if (d < best) {
            best = d
            bx = e[i]
            by = e[i + 1]
        }
    }
    return { x: bx, y: by, d: Math.sqrt(best) }
}

function extreme(b: Baked, ux: number, uy: number) {
    const e = b.edges
    let mn = Infinity
    let mx = -Infinity
    let px = 0
    let py = 0
    for (let i = 0; i < e.length; i += 2) {
        const d = e[i] * ux + e[i + 1] * uy
        if (d < mn) {
            mn = d
            px = e[i]
            py = e[i + 1]
        }
        if (d > mx) mx = d
    }
    return { x: px, y: py, range: Math.max(1, mx - mn) }
}

/**
 * How far a fold across (nx, ny) can travel. A fold at f, measured along n, throws an outline point
 * sitting at a to a + 2(f - a), so the point reaches a wall at f = a + half its gap to the wall over
 * the speed n gives it; the smallest of those keeps the whole flap inside the box. The grab point
 * alone does not do that: a mirrored sticker lands far past the hand, and the frame's edge used to
 * slice off what went over. `m` is the sticker's local → frame map, [a, b, c, d, e, f].
 * Writes the outline's near edge (where a fold starts) and the furthest fold to `out`.
 */
function foldRange(b: Baked, nx: number, ny: number, m: number[], x0: number, y0: number, x1: number, y1: number, out: Float64Array) {
    const e = b.edges
    const dx = m[0] * nx + m[2] * ny
    const dy = m[1] * nx + m[3] * ny
    let low = Infinity
    // A sticker framed tighter than the walls, or placed past them, keeps its own bounds as the walls.
    for (let i = 0; i < e.length; i += 2) {
        const sx = m[0] * e[i] + m[2] * e[i + 1] + m[4]
        const sy = m[1] * e[i] + m[3] * e[i + 1] + m[5]
        if (sx < x0) x0 = sx
        if (sx > x1) x1 = sx
        if (sy < y0) y0 = sy
        if (sy > y1) y1 = sy
        const a = e[i] * nx + e[i + 1] * ny
        if (a < low) low = a
    }
    const wx = dx < 0 ? x0 : x1
    const wy = dy < 0 ? y0 : y1
    let most = Infinity
    for (let i = 0; i < e.length; i += 2) {
        const a = e[i] * nx + e[i + 1] * ny
        const sx = m[0] * e[i] + m[2] * e[i + 1] + m[4]
        const sy = m[1] * e[i] + m[3] * e[i + 1] + m[5]
        if (dx !== 0) most = Math.min(most, a + (wx - sx) / (2 * dx))
        if (dy !== 0) most = Math.min(most, a + (wy - sy) / (2 * dy))
    }
    out[0] = low
    out[1] = most
}

function insideAt(b: Baked, x: number, y: number) {
    if (x < 0 || y < 0 || x > b.w || y > b.h) return false
    if (!b.mask) return true
    const ix = Math.min(b.mw - 1, Math.floor((x / b.w) * b.mw))
    const iy = Math.min(b.mh - 1, Math.floor((y / b.h) * b.mh))
    return b.mask[iy * b.mw + ix] === 1
}

type Pic = { img: HTMLImageElement; state: "loading" | "ok" | "fail" }
const PICS = new Map<string, Pic>()
function picture(src: string): Pic {
    let p = PICS.get(src)
    if (p) return p
    // Ask for CORS first so an uploaded (cross-origin) picture leaves the canvas readable and the
    // alpha map traces its outline. A host without CORS fails that load, so retry once without it:
    // the picture still shows, just with the box fallback.
    const entry = { state: "loading" } as Pic
    const load = (cors: boolean) => {
        const img = new Image()
        img.decoding = "async"
        if (cors) img.crossOrigin = "anonymous"
        img.onload = () => (entry.state = "ok")
        img.onerror = () => (cors ? load(false) : (entry.state = "fail"))
        img.src = src
        entry.img = img
    }
    load(true)
    PICS.set(src, entry)
    return entry
}

function makeNoise() {
    const c = makeCanvas(128, 128)
    const g = ctx2d(c)
    const d = g.createImageData(128, 128)
    for (let i = 0; i < d.data.length; i += 4) {
        const v = Math.random() * 255
        d.data[i] = v
        d.data[i + 1] = v
        d.data[i + 2] = v
        d.data[i + 3] = 255
    }
    g.putImageData(d, 0, 0)
    return c
}

function clipHalf(g: CanvasRenderingContext2D, mx: number, my: number, nx: number, ny: number) {
    const px = -ny
    const py = nx
    const L = 10000
    g.beginPath()
    g.moveTo(mx + px * L, my + py * L)
    g.lineTo(mx - px * L, my - py * L)
    g.lineTo(mx - px * L + nx * L, my - py * L + ny * L)
    g.lineTo(mx + px * L + nx * L, my + py * L + ny * L)
    g.closePath()
    g.clip()
}

export interface PeelStickerProps {
    /** PNG or SVG with a transparent background. Empty draws the built-in X mark. */
    image?: string | { src?: string; alt?: string } | null
    background?: string
    backText?: string
    caption?: string
    size?: number
    border?: number
    /** Corner radius of the picture itself, px against a 560px-wide artwork. */
    innerRadius?: number
    /** Corner radius of the white margin's outer edge, px against a 560px-wide artwork. */
    outerRadius?: number
    shine?: number
    placement?: Partial<typeof DEFAULT_PLACEMENT>
    hover?: number
    autoPeel?: boolean
    speed?: number
    damping?: number
    sound?: boolean
    soundVolume?: number
    advanced?: Partial<typeof ADVANCED_DEFAULTS>
    style?: React.CSSProperties
}

/**
 * Peel Sticker — any PNG or SVG turned into a die-cut vinyl sticker.
 * Drag an edge to peel it back over a rolled crease (the printed liner shows
 * on the flap), let go and it springs flat. The pointer sweeps a holographic
 * fringe along the white border. With no pointer it peels itself from a
 * different edge every cycle.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */
export default function PeelSticker(rawProps: PeelStickerProps) {
    const props = withMovedControls(rawProps)
    const {
        background = "#000000",
        image = DEFAULT_IMAGE,
        size = 100,
        border = 24,
        innerRadius = 0,
        outerRadius = 24,
        shine = 60,
        speed = 67,
        damping = 50,
        autoPeel = true,
        backText = "blocks",
        caption = "Drag an edge to peel · move over it for the shine",
        sound = false,
        soundVolume = 0.5,
        style,
    } = props
    const adv0 = { ...ADVANCED_DEFAULTS, ...props.advanced }

    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const live = {
        src: srcOf(image), size, border, innerRadius, outerRadius, shine, speed, damping, autoPeel, backText,
        hasCaption: !!caption, sound, soundVolume, advanced: props.advanced, placement: props.placement,
    }
    const liveRef = useRef(live)
    liveRef.current = live
    const wakeRef = useRef<() => void>(() => {})
    useEffect(() => wakeRef.current())

    useEffect(() => {
        const root = rootRef.current
        const cvs = canvasRef.current
        if (!root || !cvs) return
        const ctx = cvs.getContext("2d")
        if (!ctx) return
        const flap = document.createElement("canvas")
        const fctx = ctx2d(flap)
        // What is still stuck down while peeling, so its shadow can be blurred past the fold.
        const held = document.createElement("canvas")
        const hctx = ctx2d(held)
        const fx = document.createElement("canvas")
        const xctx = ctx2d(fx)
        const sheen = document.createElement("canvas")
        const sctx = ctx2d(sheen)
        const noise = makeNoise()
        let grainPat: CanvasPattern | null = null
        const isStatic = RenderTarget.current() === RenderTarget.thumbnail
        const reduced =
            typeof window !== "undefined" && !!window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches

        const st = {
            b: null as Baked | null, key: "", picKey: "", liftStart: 0, last: 0,
            // Pointer as last reported, and as a 0–1 share of the frame once measured.
            cx: 0, cy: 0, u: 0, v: 0, ptrDirty: false,
            lx: 0, ly: 0, over: false, overAmt: 0, drag: false,
            pressX: 0, pressY: 0, off0X: 0, off0Y: 0,
            gx: 0, gy: 0, offX: 0, offY: 0, vx: 0, vy: 0,
            // Sticker local → frame map, the point it turns and leans about, and the lean itself.
            m: [1, 0, 0, 1, 0, 0], pivotX: 0, pivotY: 0, lean: 0, depth: 1, leanCss: "",
            shineAmt: 0, shx: 0, shy: 0, va: -2.3, sheenT: -1, sheenKey: "",
            demo: { phase: "rest", t: ADVANCED_DEFAULTS.restMs - 400, idx: -1, dx: 1, dy: 0, len: 0 },
        }

        let W = 0
        let H = 0
        let dpr = 1
        const resize = () => {
            W = root.offsetWidth
            H = root.offsetHeight
            // A frame shrunk by a parent transform keeps its layout-size buffer; a magnified one
            // may grow to stay sharp. Quarter steps, so zooming does not re-bake on every tick.
            const r = root.getBoundingClientRect()
            const shown = W > 0 ? Math.round(Math.min(2, Math.max(1, r.width / W)) * 4) / 4 : 1
            dpr = Math.min(2, (window.devicePixelRatio || 1) * shown, Math.max(1, Math.sqrt(MAX_PIXELS / Math.max(1, W * H))))
            const cw = Math.max(1, Math.round(W * dpr))
            const ch = Math.max(1, Math.round(H * dpr))
            if (cvs.width !== cw || cvs.height !== ch) {
                cvs.width = cw
                cvs.height = ch
                flap.width = cw
                flap.height = ch
                held.width = cw
                held.height = ch
                // Setting a size resets the context, and leaves the visible canvas empty until the
                // next draw, so draw now rather than let a blank frame reach the screen.
                ctx.imageSmoothingQuality = fctx.imageSmoothingQuality = hctx.imageSmoothingQuality = "high"
                if (st.b) draw(performance.now())
            }
            wake()
        }

        // Pointer position through the single frame → sticker path: tilt, then turn, scale and offset.
        const measurePointer = () => {
            const r = root.getBoundingClientRect()
            st.u = (st.cx - r.left) / (r.width || 1)
            st.v = (st.cy - r.top) / (r.height || 1)
            st.ptrDirty = false
            const X = st.u * W - st.pivotX
            const Y = st.v * H - st.pivotY
            const c = Math.cos(st.lean)
            const sn = Math.sin(st.lean)
            const P = st.depth
            const y = (Y * P) / (c * P + Y * sn)
            const x = (X * (P - y * sn)) / P
            const m = st.m
            const fx = x + st.pivotX - m[4]
            const fy = y + st.pivotY - m[5]
            const det = m[0] * m[3] - m[1] * m[2] || 1
            st.lx = (m[3] * fx - m[2] * fy) / det
            st.ly = (m[0] * fy - m[1] * fx) / det
        }

        const onMove = (e: PointerEvent) => {
            if (e.clientX === st.cx && e.clientY === st.cy && st.over) return // Chrome repeats these after layout
            st.cx = e.clientX
            st.cy = e.clientY
            st.ptrDirty = true
            st.over = true
            wake()
        }
        const onScroll = () => {
            if (st.over) st.ptrDirty = true
        }
        const onLeave = () => {
            if (!st.drag) st.over = false
            wake()
        }
        const onDown = (e: PointerEvent) => {
            st.cx = e.clientX
            st.cy = e.clientY
            st.over = true
            wake()
            const b = st.b
            if (!b) return
            measurePointer()
            const lx = st.lx
            const ly = st.ly
            const L = Math.hypot(st.offX, st.offY)
            const nearTip = L > 2 && Math.hypot(lx - (st.gx + st.offX), ly - (st.gy + st.offY)) < 60
            const near = nearestEdge(b, lx, ly)
            if (!nearTip && !insideAt(b, lx, ly) && near.d > 40) return
            if (!nearTip && L < 3) {
                st.gx = near.x
                st.gy = near.y
            }
            st.drag = true
            st.pressX = lx
            st.pressY = ly
            st.off0X = st.offX
            st.off0Y = st.offY
            root.style.cursor = "grabbing"
            const lv = liveRef.current
            if (lv.sound) playCue("tick", lv.soundVolume, 80)
            try {
                root.setPointerCapture(e.pointerId)
            } catch (err) {}
            e.preventDefault()
        }
        const onUp = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") st.over = false // a lifted finger is not hovering
            wake()
            if (!st.drag) return
            st.drag = false
            root.style.cursor = "grab"
            const lv = liveRef.current
            if (lv.sound && Math.hypot(st.offX, st.offY) > 8) playCue("pop", lv.soundVolume, 120)
        }
        root.addEventListener("pointermove", onMove)
        root.addEventListener("pointerenter", onMove)
        root.addEventListener("pointerleave", onLeave)
        root.addEventListener("pointerdown", onDown)
        window.addEventListener("pointerup", onUp)
        window.addEventListener("pointercancel", onUp)
        window.addEventListener("scroll", onScroll, { capture: true, passive: true })

        const range = new Float64Array(2)
        let raf = 0
        // Off-screen stickers stop drawing until they scroll back in.
        let visible = true
        const wake = () => {
            if (raf || !visible) return
            st.last = 0
            lastTick = 0
            raf = requestAnimationFrame(frame)
        }
        wakeRef.current = wake

        // Draw on whole vsyncs: 60 fps on any panel, with no beat against a 120 or 165 Hz refresh.
        const gaps = new Float32Array(9).fill(1000 / 60)
        const sorted = new Float32Array(9)
        let gapAt = 0
        let lastTick = 0
        let every = 1
        let ticks = 0
        const frame = (now: number) => {
            raf = 0
            if (!visible) return
            if (lastTick) {
                gaps[gapAt++ % 9] = Math.min(now - lastTick, 100)
                sorted.set(gaps)
                sorted.sort()
                const x = 16.7 / sorted[4]
                if (x < every - 0.1 || x >= every + 1.1) every = Math.max(1, Math.floor(x + 0.1))
            }
            lastTick = now
            if (++ticks % every) {
                raf = requestAnimationFrame(frame)
                return
            }
            if (draw(now)) raf = requestAnimationFrame(frame)
        }

        /** Draws one frame. Returns whether anything is still moving, so the loop can rest once it is not. */
        const draw = (now: number) => {
            const dt = st.last ? Math.max(0, Math.min((now - st.last) / 1000, 0.05)) : 0
            st.last = now
            if (W < 2 || H < 2) return false
            const p = liveRef.current
            const adv = { ...ADVANCED_DEFAULTS, ...p.advanced }
            const place = { ...DEFAULT_PLACEMENT, ...p.placement }

            // ── picture + bake ──
            const pic = p.src ? picture(p.src) : null
            const img = pic && pic.state === "ok" ? pic.img : null
            const picKey = img ? p.src : "builtin"
            if (picKey !== st.picKey) {
                st.picKey = picKey
                st.liftStart = now
            }
            // The artwork is laid out at a fixed design size and scaled to the frame; Size is the share
            // of the room it takes. It is baked at the scale it shows at (in half steps), so it stays sharp.
            const aspect0 = img
                ? img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1
                : X_BOX.w / X_BOX.h
            const B0 = Math.max(0, p.border)
            const w0 = (aspect0 >= 1 ? DESIGN : DESIGN * aspect0) + 2 * B0
            const h0 = (aspect0 >= 1 ? DESIGN / aspect0 : DESIGN) + 2 * B0
            const cap0 = p.hasCaption ? adv.captionSize + 26 : 0
            const share = Math.min(100, Math.max(20, Number.isFinite(p.size) ? p.size : 100)) / 100
            const fit0 = Math.min((W * 0.92) / w0, ((H - cap0) * 0.9) / h0) * share
            const q = Math.max(0.5, Math.ceil(fit0 * 2) / 2)
            const key = [
                picKey, q, p.border, p.innerRadius, p.outerRadius, p.backText, dpr, adv.markColor, adv.borderColor,
                adv.backColor, adv.backTextColor, adv.backTextSize, adv.backTextAngle,
                adv.shadowColor, adv.shadowBlur, adv.shadowOffset, adv.liftBlur, adv.liftOffset, adv.rimWidth,
            ].join("|")
            if (key !== st.key) {
                st.key = key
                const aspect = img
                    ? img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1
                    : X_BOX.w / X_BOX.h
                const prev = st.b
                const next = bake(img, aspect, DESIGN, B0, dpr * q, p.backText, adv, p.innerRadius, p.outerRadius)
                st.b = next
                fx.width = next.front.width
                fx.height = next.front.height
                if (!prev || prev.w !== next.w || prev.h !== next.h) {
                    st.offX = st.offY = st.vx = st.vy = 0
                    st.gx = next.cx
                    st.gy = next.cy
                    if (prev) {
                        st.demo.phase = "rest"
                        st.demo.t = 0
                    }
                }
            }
            const b = st.b
            if (!b) return false
            // Every bake carries the same clear margin, so all of them go down through this one call.
            const put = (g: CanvasRenderingContext2D, c: HTMLCanvasElement) =>
                g.drawImage(c, -b.e, -b.e, c.width / b.s, c.height / b.s)

            // ── layout ──
            const lift = adv.settleMs > 0 ? 1 - easeOutCubic((now - st.liftStart) / adv.settleMs) : 0
            const capSpace = p.hasCaption ? adv.captionSize + 26 : 0
            const fit = Math.min((W * 0.92) / b.w, ((H - capSpace) * 0.9) / b.h) * share
            const k = fit * (1 + (adv.liftScale / 100) * lift)
            // Placement: turn about the sticker's own centre, then offset, so a sticker moved into a
            // corner spins in place. Everything drawn or hit-tested goes through this one map.
            const turn = (place.angle * Math.PI) / 180
            const cos = Math.cos(turn)
            const sin = Math.sin(turn)
            const pivotX = W / 2 + (place.x / 100) * W
            const pivotY = (H - capSpace) / 2 + (place.y / 100) * H
            const m = st.m
            m[0] = k * cos
            m[1] = k * sin
            m[2] = -k * sin
            m[3] = k * cos
            m[4] = pivotX - m[0] * (b.w / 2) - m[2] * (b.h / 2)
            m[5] = pivotY - m[1] * (b.w / 2) - m[3] * (b.h / 2)
            const toSticker = (g: CanvasRenderingContext2D) =>
                g.setTransform(dpr * m[0], dpr * m[1], dpr * m[2], dpr * m[3], dpr * m[4], dpr * m[5])
            // Tilt leans the whole drawn layer: Canvas 2D has no perspective of its own, and the
            // Background on the root stays put behind it.
            st.pivotX = pivotX
            st.pivotY = pivotY
            st.lean = (place.tilt * Math.PI) / 180
            st.depth = LEAN_DEPTH * Math.min(H, W / REF_ASPECT)
            const leanCss = place.tilt
                ? `${pivotX}px ${pivotY}px|perspective(${st.depth}px) rotateX(${place.tilt}deg)`
                : ""
            if (leanCss !== st.leanCss) {
                st.leanCss = leanCss
                const [origin, lean] = leanCss.split("|")
                cvs.style.transformOrigin = origin
                cvs.style.transform = lean || ""
            }
            if (st.ptrDirty) measurePointer()
            const plx = st.lx
            const ply = st.ly

            // ── fold target ──
            const hk = Math.max(0, adv.hover) / 50
            st.overAmt += ((st.over ? 1 : 0) - st.overAmt) * (1 - Math.exp(-dt / 0.07))
            const sp = Math.max(0, p.speed) / 50
            const releaseW = 4 + Math.max(0, p.damping) * 0.16
            const hoverActive = st.over && hk > 0 && !st.drag
            const demo = st.demo
            const L0 = Math.hypot(st.offX, st.offY)
            let tx = 0
            let ty = 0
            let omega = releaseW
            const frozen = isStatic || reduced

            if (frozen) {
                const u = Math.SQRT1_2
                const ex = extreme(b, u, u)
                st.gx = ex.x
                st.gy = ex.y
                st.offX = u * ex.range * 0.12
                st.offY = u * ex.range * 0.12
                st.vx = st.vy = 0
            } else if (st.drag) {
                tx = st.off0X + plx - st.pressX
                ty = st.off0Y + ply - st.pressY
                omega = Math.max(4, adv.dragFollow)
                demo.phase = "rest"
                demo.t = 0
            } else if (hoverActive) {
                // pointer over: the sticker lies flat (shine only) so an edge can be grabbed
                demo.phase = "rest"
                demo.t = 0
            } else if (p.autoPeel && sp > 0) {
                demo.t += dt * 1000 * sp
                if (demo.phase === "rest" && demo.t >= adv.restMs && L0 < 1.5) {
                    demo.idx = (demo.idx + 1) % DEMO_STEPS.length
                    const step = DEMO_STEPS[demo.idx]
                    const a = (step.a * Math.PI) / 180
                    demo.dx = Math.cos(a)
                    demo.dy = Math.sin(a)
                    const ex = extreme(b, demo.dx, demo.dy)
                    st.gx = ex.x
                    st.gy = ex.y
                    demo.len = ex.range * step.d * (adv.peelDepth / 100)
                    demo.phase = "peel"
                    demo.t = 0
                }
                if (demo.phase === "peel") {
                    const u = adv.peelMs > 0 ? clamp01(demo.t / adv.peelMs) : 1
                    const e = peelEase(u)
                    tx = demo.dx * demo.len * e
                    ty = demo.dy * demo.len * e
                    omega = 30
                    if (u >= 1) {
                        demo.phase = "hold"
                        demo.t = 0
                    }
                } else if (demo.phase === "hold") {
                    tx = demo.dx * demo.len
                    ty = demo.dy * demo.len
                    omega = 30
                    if (demo.t >= adv.holdMs) {
                        demo.phase = "release"
                        demo.t = 0
                    }
                } else if (demo.phase === "release") {
                    if (L0 < 1 && Math.hypot(st.vx, st.vy) < 20) {
                        demo.phase = "rest"
                        demo.t = 0
                    }
                }
            }

            if (!frozen) {
                let rem = dt
                while (rem > 1e-6) {
                    const h = Math.min(rem, 1 / 240)
                    const ax = omega * omega * (tx - st.offX) - 2 * omega * st.vx
                    const ay = omega * omega * (ty - st.offY) - 2 * omega * st.vy
                    st.vx += ax * h
                    st.vy += ay * h
                    st.offX += st.vx * h
                    st.offY += st.vy * h
                    rem -= h
                }
            }

            // Every source of pull ends here, the hand and the auto peel alike. The fold is the line
            // half way from the grabbed point to the hand, as paper folds, but that alone flips
            // everything behind the grab at once the moment a pull runs along an edge. So it starts
            // at the edge the pull comes from and runs ahead until it meets that line, after which
            // the flap's tip sits under the hand. A pull that would carry the flap out of the frame
            // stops here, with its shadow still inside.
            const pull = Math.hypot(st.offX, st.offY)
            const nx = pull > 1e-3 ? st.offX / pull : 1
            const ny = pull > 1e-3 ? st.offY / pull : 0
            let L = 0
            let fold = 0
            if (pull > 1e-3) {
                const gap = (Math.max(0, adv.flapShadowBlur) + 10) * fit
                foldRange(b, nx, ny, m, gap, gap, W - gap, H - gap, range)
                const room = Math.max(0, range[1] - range[0])
                const lead = st.gx * nx + st.gy * ny - range[0]
                const most = Math.max(room, 2 * (room - lead))
                L = Math.min(pull, most)
                fold = range[0] + Math.min(L, lead + L / 2)
                if (pull > most) {
                    st.offX = nx * most
                    st.offY = ny * most
                    const out = st.vx * nx + st.vy * ny
                    if (out > 0) {
                        st.vx -= out * nx
                        st.vy -= out * ny
                    }
                }
            }

            // ── shine target ──
            let shT = 0
            let spx = st.shx
            let spy = st.shy
            if (!frozen && st.over && hk > 0) {
                shT = Math.min(1.5, hk)
                spx = plx
                spy = ply
            } else if (!frozen && p.autoPeel && sp > 0 && demo.phase === "rest") {
                st.va += dt * sp * 1.4
                shT = 0.8
                spx = b.cx + Math.cos(st.va) * b.w * 0.55
                spy = b.cy + Math.sin(st.va) * b.h * 0.55
            }
            st.shineAmt += (shT - st.shineAmt) * (1 - Math.exp(-dt / 0.08))
            const pe = 1 - Math.exp(-dt / 0.05)
            st.shx += (spx - st.shx) * pe
            st.shy += (spy - st.shy) * pe

            // ── draw ──
            const cw = cvs.width
            const ch = cvs.height
            ctx.setTransform(1, 0, 0, 1, 0, 0)
            ctx.globalAlpha = 1
            ctx.globalCompositeOperation = "source-over"
            ctx.shadowColor = "rgba(0,0,0,0)"
            ctx.clearRect(0, 0, cw, ch)

            const active = L > 0.25
            const toFold = fold - st.gx * nx - st.gy * ny
            const mx = st.gx + nx * toFold
            const my = st.gy + ny * toFold

            const shOp = adv.shadowOpacity / 100
            if (active) {
                // Peeling: the baked shadow would be cut along the fold with the sticker, so cast a fresh
                // one from the part still stuck down. The shape is drawn off-canvas; only its shadow lands.
                hctx.setTransform(1, 0, 0, 1, 0, 0)
                hctx.clearRect(0, 0, held.width, held.height)
                toSticker(hctx)
                hctx.save()
                clipHalf(hctx, mx, my, nx, ny)
                put(hctx, b.sil)
                hctx.restore()
                const far = cw + ch
                const cast = (blur: number, off: number, alpha: number) => {
                    if (alpha <= 0) return
                    ctx.save()
                    ctx.setTransform(1, 0, 0, 1, 0, 0)
                    ctx.shadowColor = rgba(adv.shadowColor, alpha)
                    ctx.shadowBlur = Math.max(0, blur) * dpr * k
                    ctx.shadowOffsetX = far + off * 0.3 * dpr * k
                    ctx.shadowOffsetY = off * dpr * k
                    ctx.drawImage(held, -far, 0)
                    ctx.restore()
                }
                cast(adv.shadowBlur, adv.shadowOffset, shOp * (1 - lift))
                if (lift > 0) cast(adv.liftBlur, adv.liftOffset, shOp * lift * 1.1)
            }
            ctx.save()
            toSticker(ctx)
            if (active) clipHalf(ctx, mx, my, nx, ny)
            else {
                // The light stays where it is when the sticker turns, so its shadow falls the same way.
                const padC = b.pad / b.s
                const shadow = (c: HTMLCanvasElement, off: number) => {
                    const sx = off * 0.3
                    ctx.drawImage(
                        c,
                        -b.e - padC + cos * sx + sin * off,
                        -b.e - padC - sin * sx + cos * off,
                        c.width / b.s,
                        c.height / b.s,
                    )
                }
                ctx.globalAlpha = clamp01(shOp * (1 - lift))
                shadow(b.shadowRest, adv.shadowOffset)
                if (lift > 0) {
                    ctx.globalAlpha = clamp01(shOp * lift * 1.1)
                    shadow(b.shadowLift, adv.liftOffset)
                }
            }
            ctx.globalAlpha = 1
            put(ctx, b.front)

            // sheen band across the vinyl: a soft, faint light, so a third of the bake's pixels show the
            // same picture, and it is only redrawn when the band has moved
            const S = b.s
            if (adv.sheen > 0) {
                const t = 0.42 + ((st.shx / b.w) - 0.5) * 0.35 * clamp01(st.shineAmt)
                const sw = Math.ceil(fx.width / SHEEN_SHRINK)
                const sh = Math.ceil(fx.height / SHEEN_SHRINK)
                const sheenKey = `${st.key}|${adv.sheen}`
                if (sheen.width !== sw || sheen.height !== sh) {
                    sheen.width = sw
                    sheen.height = sh
                    st.sheenKey = ""
                }
                if (Math.abs(t - st.sheenT) > 0.0005 || sheenKey !== st.sheenKey) {
                    st.sheenT = t
                    st.sheenKey = sheenKey
                    sctx.globalCompositeOperation = "source-over"
                    sctx.clearRect(0, 0, sw, sh)
                    sctx.drawImage(b.sil, 0, 0, sw, sh)
                    sctx.globalCompositeOperation = "source-in"
                    const gr = sctx.createLinearGradient(sw, 0, 0, sh)
                    gr.addColorStop(clamp01(t - 0.14), "rgba(255,255,255,0)")
                    gr.addColorStop(clamp01(t), `rgba(255,255,255,${clamp01(adv.sheen / 100)})`)
                    gr.addColorStop(clamp01(t + 0.14), "rgba(255,255,255,0)")
                    sctx.fillStyle = gr
                    sctx.fillRect(0, 0, sw, sh)
                }
                ctx.drawImage(sheen, -b.e, -b.e, fx.width / S, fx.height / S)
            }

            // holographic fringe on the border near the pointer, worked only where it can show
            const shineA = (Math.max(0, p.shine) / 100) * st.shineAmt
            if (shineA > 0.01 && adv.rimWidth > 0) {
                const sx = (st.shx + b.e) * S
                const sy = (st.shy + b.e) * S
                const rr = Math.max(1, adv.shineReach * S)
                const bx = Math.max(0, Math.floor(sx - rr))
                const by = Math.max(0, Math.floor(sy - rr))
                const bw = Math.min(fx.width, Math.ceil(sx + rr)) - bx
                const bh = Math.min(fx.height, Math.ceil(sy + rr)) - by
                if (bw > 0 && bh > 0) {
                    xctx.save()
                    xctx.setTransform(1, 0, 0, 1, 0, 0)
                    xctx.beginPath()
                    xctx.rect(bx, by, bw, bh)
                    xctx.clip()
                    xctx.globalCompositeOperation = "source-over"
                    xctx.clearRect(bx, by, bw, bh)
                    xctx.drawImage(b.rim, bx, by, bw, bh, bx, by, bw, bh)
                    xctx.globalCompositeOperation = "source-in"
                    const bands = Math.max(1, Math.round(adv.shineBands))
                    const grad =
                        typeof xctx.createConicGradient === "function"
                            ? xctx.createConicGradient(now * 0.0004, sx, sy)
                            : xctx.createLinearGradient(0, 0, fx.width, fx.height)
                    const n = RAINBOW.length * bands
                    for (let i = 0; i <= n; i++) grad.addColorStop(i / n, RAINBOW[i % RAINBOW.length])
                    xctx.fillStyle = grad
                    xctx.fillRect(bx, by, bw, bh)
                    xctx.globalCompositeOperation = "destination-in"
                    const rad = xctx.createRadialGradient(sx, sy, 0, sx, sy, rr)
                    rad.addColorStop(0, "rgba(0,0,0,1)")
                    rad.addColorStop(0.5, "rgba(0,0,0,0.6)")
                    rad.addColorStop(1, "rgba(0,0,0,0)")
                    xctx.fillStyle = rad
                    xctx.fillRect(bx, by, bw, bh)
                    xctx.restore()
                    ctx.globalAlpha = clamp01(shineA)
                    ctx.drawImage(fx, bx, by, bw, bh, bx / S - b.e, by / S - b.e, bw / S, bh / S)
                    ctx.globalAlpha = 1
                }
            }
            ctx.restore()

            // the peeled flap: liner side, mirrored across the fold line
            if (active) {
                fctx.setTransform(1, 0, 0, 1, 0, 0)
                fctx.globalCompositeOperation = "source-over"
                fctx.clearRect(0, 0, flap.width, flap.height)
                toSticker(fctx)
                fctx.save()
                // A device pixel past the fold: the sticker and the flap each ramp out along that
                // line, and two half-covered edges meeting there let the page show through as a hairline.
                const lap = 1 / (dpr * k)
                clipHalf(fctx, mx - nx * lap, my - ny * lap, nx, ny)
                fctx.transform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * fold * nx, 2 * fold * ny)
                put(fctx, b.back)
                fctx.restore()
                fctx.globalCompositeOperation = "source-atop"
                const cwid = Math.max(1, adv.creaseWidth)
                const cg = fctx.createLinearGradient(mx, my, mx + nx * cwid, my + ny * cwid)
                const light = clamp01(adv.creaseLight / 100)
                cg.addColorStop(0, `rgba(60,60,66,${clamp01(adv.creaseShade / 100)})`)
                cg.addColorStop(0.2, `rgba(255,255,255,${light})`)
                cg.addColorStop(0.6, `rgba(255,255,255,${light * 0.2})`)
                cg.addColorStop(1, "rgba(255,255,255,0)")
                fctx.fillStyle = cg
                fctx.fillRect(-1e4, -1e4, 2e4, 2e4)
                const reach = Math.max(cwid + 1, fold - range[0])
                const tg = fctx.createLinearGradient(mx, my, mx + nx * reach, my + ny * reach)
                tg.addColorStop(0, "rgba(0,0,0,0)")
                tg.addColorStop(1, "rgba(0,0,0,0.07)")
                fctx.fillStyle = tg
                fctx.fillRect(-1e4, -1e4, 2e4, 2e4)

                ctx.save()
                ctx.setTransform(1, 0, 0, 1, 0, 0)
                ctx.shadowColor = rgba(adv.shadowColor, adv.flapShadowOpacity / 100)
                ctx.shadowBlur = Math.max(0, adv.flapShadowBlur) * dpr * k
                ctx.shadowOffsetX = (m[0] * nx + m[2] * ny) * 3 * dpr
                ctx.shadowOffsetY = ((m[1] * nx + m[3] * ny) * 3 + 4 * k) * dpr
                ctx.drawImage(flap, 0, 0)
                ctx.restore()
            }

            // grain + vignette
            ctx.setTransform(1, 0, 0, 1, 0, 0)
            if (adv.grain > 0) {
                if (!grainPat) grainPat = ctx.createPattern(noise, "repeat")
                if (grainPat) {
                    ctx.save()
                    ctx.globalAlpha = clamp01(adv.grain / 100) * 0.18
                    ctx.translate(Math.floor(Math.random() * 128), Math.floor(Math.random() * 128))
                    ctx.fillStyle = grainPat
                    ctx.fillRect(-128, -128, cw + 256, ch + 256)
                    ctx.restore()
                }
            }
            if (adv.vignette > 0) {
                const vg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.hypot(cw, ch) / 2)
                vg.addColorStop(0, "rgba(0,0,0,0)")
                vg.addColorStop(1, `rgba(0,0,0,${clamp01(adv.vignette / 100) * 0.85})`)
                ctx.fillStyle = vg
                ctx.fillRect(0, 0, cw, ch)
            }

            // Rest once nothing is left to move: a settled sticker draws nothing until something wakes it.
            const peeling = !frozen && (st.drag || L > 0.02 || Math.hypot(st.vx, st.vy) > 0.5)
            const idling = !frozen && !!p.autoPeel && sp > 0 && !hoverActive
            const fading =
                Math.abs(st.shineAmt - shT) > 0.003 || Math.abs(st.overAmt - (st.over ? 1 : 0)) > 0.003 ||
                shineA > 0.01 // the fringe keeps turning while it shows
            if (!peeling && !frozen) st.offX = st.offY = st.vx = st.vy = 0
            return peeling || idling || fading || lift > 0 || adv.grain > 0 || pic?.state === "loading"
        }

        const io =
            typeof IntersectionObserver !== "undefined"
                ? new IntersectionObserver(([e]) => {
                      visible = e.isIntersecting
                      wake()
                  })
                : null
        io?.observe(root)
        const ro = new ResizeObserver(resize)
        ro.observe(root)
        resize()

        return () => {
            cancelAnimationFrame(raf)
            io?.disconnect()
            ro.disconnect()
            wakeRef.current = () => {}
            root.removeEventListener("pointermove", onMove)
            root.removeEventListener("pointerenter", onMove)
            root.removeEventListener("pointerleave", onLeave)
            root.removeEventListener("pointerdown", onDown)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onUp)
            window.removeEventListener("scroll", onScroll, { capture: true })
        }
    }, [])

    return (
        <div
            ref={rootRef}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                aspectRatio: "1200 / 800",
                ...style,
                overflow: "hidden",
                background,
                touchAction: "none",
                cursor: "grab",
            }}
        >
            {caption ? (
                <div
                    style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 16,
                        textAlign: "center",
                        whiteSpace: "nowrap",
                        font: `400 ${Math.max(6, adv0.captionSize)}px/1 Inter, "Helvetica Neue", Arial, sans-serif`,
                        color: adv0.captionColor,
                        pointerEvents: "none",
                    }}
                >
                    {caption}
                </div>
            ) : null}
            <canvas
                ref={canvasRef}
                style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    display: "block",
                }}
            />
        </div>
    )
}


