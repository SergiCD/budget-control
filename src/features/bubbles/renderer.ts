import type { Body } from './physics'
import { DiscCache, type BubbleVisual } from './sprites'

export type Frame = {
  bodies: readonly Body[]
  visuals: ReadonlyMap<string, BubbleVisual>
  /** Skip the velocity stretch (reduced motion). */
  still: boolean
}

export interface BubbleRenderer {
  resize(width: number, height: number, dpr: number): void
  render(frame: Frame): void
  dispose(): void
}

const GROUND = '#e9eef2'
const GROUND_LIGHT = '#f2f5f8'
const GROUND_DEEP = '#dce3ea'

/** The page under the glass: the ground and every bubble's disc, in device pixels. */
class Scene {
  readonly canvas = document.createElement('canvas')
  private g = this.canvas.getContext('2d')!
  private ground = document.createElement('canvas')
  readonly discs = new DiscCache()
  dpr = 1

  resize(width: number, height: number, dpr: number) {
    this.dpr = dpr
    for (const c of [this.canvas, this.ground]) {
      c.width = Math.round(width * dpr)
      c.height = Math.round(height * dpr)
    }
    // A barely-there lift in the middle so the glass has a gradient to bend.
    const g = this.ground.getContext('2d')!
    const { width: w, height: h } = this.ground
    const wash = g.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.max(w, h) * 0.7)
    wash.addColorStop(0, GROUND_LIGHT)
    wash.addColorStop(0.6, GROUND)
    wash.addColorStop(1, GROUND_DEEP)
    g.fillStyle = wash
    g.fillRect(0, 0, w, h)
  }

  /** The ground on its own, for renderers that draw bubbles themselves. */
  get groundCanvas(): HTMLCanvasElement {
    return this.ground
  }

  paint({ bodies, visuals }: Frame) {
    const { g, dpr } = this
    g.drawImage(this.ground, 0, 0)
    // Blurred bubbles first, so a clear one passing over them refracts them.
    for (const b of bodies) {
      const v = visuals.get(b.id)
      // Bodies grow in from radius 0; below a pixel there is nothing to paint.
      if (!v || b.blur <= 0 || b.r * dpr < 1) continue
      const blob = this.discs.blob(v, b.r * dpr)
      g.globalAlpha = b.blur
      g.drawImage(blob, b.x * dpr - blob.width / 2, b.y * dpr - blob.height / 2)
    }
    for (const b of bodies) {
      const v = visuals.get(b.id)
      if (!v || b.blur >= 1 || b.r * dpr < 1) continue
      const disc = this.discs.get(v, b.r * dpr)
      g.globalAlpha = 1 - b.blur
      g.drawImage(disc, b.x * dpr - disc.width / 2, b.y * dpr - disc.height / 2)
    }
    g.globalAlpha = 1
    this.discs.prune(new Set(bodies.map((b) => b.id)))
  }
}

/* ── Liquid glass (WebGL) ─────────────────────────────────────────────────
 * Adapted from Bencho's Glass bubble (MIT, Lorenzo Cabra): the scene under the
 * glass is a texture, and every pixel asks a signed distance field how far it
 * is from the nearest bubble's edge. Near the rim it samples outward along the
 * normal, so the colour underneath curves into the edge; the middle only
 * magnifies. Extended here to many bubbles, each stretching along its velocity. */

const MAX_BUBBLES = 32

const VERT = `attribute vec2 pos; varying vec2 vUv;
void main(){ vUv = vec2(pos.x * .5 + .5, .5 - pos.y * .5); gl_Position = vec4(pos, 0., 1.); }`

const FRAG = `precision highp float;
uniform sampler2D tex;
uniform vec2 res;
uniform int count;
uniform vec4 bubbles[${MAX_BUBBLES}]; // x, y, radius, stretch — device px
uniform vec2 heading[${MAX_BUBBLES}]; // unit direction of travel
uniform float glass[${MAX_BUBBLES}];  // 1 = full lens, 0 = no glass at all (a blurred background bubble)
varying vec2 vUv;

vec4 read(vec2 p) { return texture2D(tex, clamp(p / res, 0., 1.)); }

// Distance to an ellipse-ish bubble: longer along its travel, thinner across, same volume.
float body(vec2 p, vec4 b, vec2 d) {
  vec2 q = p - b.xy;
  vec2 t = vec2(dot(q, d), dot(q, vec2(-d.y, d.x)));
  vec2 ax = b.z * vec2(1. + b.w, 1. - b.w * .5);
  return (length(t / ax) - 1.) * min(ax.x, ax.y);
}

void main() {
  vec2 p = vUv * res;
  float d = 1e5, shadow = 0., ng = 0.;
  vec4 nb = vec4(0.); vec2 nd = vec2(1., 0.);
  for (int i = 0; i < ${MAX_BUBBLES}; i++) {
    if (i >= count) break;
    if (glass[i] <= 0.) continue;
    float di = body(p, bubbles[i], heading[i]);
    if (di < d) { d = di; nb = bubbles[i]; nd = heading[i]; ng = glass[i]; }
    // Contact shadow: soft, a little below, wider for bigger bubbles.
    float ds = body(p - vec2(0., bubbles[i].z * .16), bubbles[i], heading[i]);
    shadow = max(shadow, (1. - smoothstep(-bubbles[i].z * .25, bubbles[i].z * .38, ds)) * .2 * glass[i]);
  }

  vec4 col = read(p);
  if (d > 0.) col.rgb *= 1. - shadow;
  if (d < 1.) {
    float e = 1.5;
    vec2 n = normalize(vec2(body(p + vec2(e, 0.), nb, nd) - body(p - vec2(e, 0.), nb, nd),
                            body(p + vec2(0., e), nb, nd) - body(p - vec2(0., e), nb, nd)) + 1e-5);
    // The bending band scales with the bubble, so a big one is still a lens and a small one is not all rim.
    float bevel = max(10., nb.z * .42);
    float t = clamp(-d / bevel, 0., 1.);
    float edge = pow(1. - t, 2.4);
    vec2 mag = nb.xy + (p - nb.xy) / 1.12;
    vec2 off = n * edge * bevel * .95;
    vec2 q = mag + off;
    vec4 mid = read(q);
    // Colour splits a hair at the very edge; kept small so neighbours don't paint rainbow arcs.
    vec4 g = vec4(read(q + off * .12).r, mid.g, read(q - off * .12).b, 1.);
    g.rgb = mix(g.rgb, vec3(1.), .04 + .16 * edge); // a breath of milk so it reads on a pale ground
    vec2 L = normalize(vec2(-.55, -.85));
    float rim = smoothstep(0., 1.8, -d) * (1. - smoothstep(1.8, 5., -d));
    float lit = max(dot(n, L), 0.), far = max(dot(n, -L), 0.);
    float spec = pow(max(0., 1. - length((p - nb.xy) / nb.z - vec2(-.38, -.42)) / .32), 2.) * .55;
    g.rgb += rim * (.2 + .8 * lit) + rim * far * .28 + edge * .05 + spec;
    col = mix(col, clamp(g, 0., 1.), (1. - smoothstep(-.6, .6, d)) * ng);
  }
  gl_FragColor = vec4(col.rgb, 1.);
}`

export class LensRenderer implements BubbleRenderer {
  private gl: WebGLRenderingContext
  private program: WebGLProgram
  private texture: WebGLTexture
  private scene = new Scene()
  private uniforms: Record<'res' | 'count' | 'bubbles' | 'heading' | 'glass', WebGLUniformLocation | null>
  private packed = {
    bubbles: new Float32Array(MAX_BUBBLES * 4),
    heading: new Float32Array(MAX_BUBBLES * 2),
    glass: new Float32Array(MAX_BUBBLES),
  }

  /** Throws if WebGL is unavailable or the shader fails, so the caller can fall back. */
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { antialias: true, premultipliedAlpha: false })
    if (!gl) throw new Error('WebGL unavailable')
    this.gl = gl
    this.program = link(gl, VERT, FRAG)
    gl.useProgram(this.program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const pos = gl.getAttribLocation(this.program, 'pos')
    gl.enableVertexAttribArray(pos)
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
    this.texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const u = (name: string) => gl.getUniformLocation(this.program, name)
    this.uniforms = {
      res: u('res'),
      count: u('count'),
      bubbles: u('bubbles'),
      heading: u('heading'),
      glass: u('glass'),
    }
  }

  resize(width: number, height: number, dpr: number) {
    this.canvas.width = Math.round(width * dpr)
    this.canvas.height = Math.round(height * dpr)
    this.scene.resize(width, height, dpr)
  }

  render(frame: Frame) {
    const { gl, scene, packed, uniforms } = this
    scene.paint(frame)
    gl.bindTexture(gl.TEXTURE_2D, this.texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene.canvas)

    const bodies = frame.bodies.slice(0, MAX_BUBBLES)
    bodies.forEach((b, i) => {
      const speed = Math.hypot(b.vx, b.vy)
      // A fast drag stretches the bubble along its path, capped so it never looks like a pill.
      const stretch = frame.still ? 0 : Math.min(0.16, speed * 0.014)
      packed.bubbles.set([b.x * scene.dpr, b.y * scene.dpr, b.r * scene.dpr, stretch], i * 4)
      packed.heading.set(speed > 0.01 ? [b.vx / speed, b.vy / speed] : [1, 0], i * 2)
      packed.glass[i] = 1 - b.blur
    })
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.uniform2f(uniforms.res, this.canvas.width, this.canvas.height)
    gl.uniform1i(uniforms.count, bodies.length)
    gl.uniform4fv(uniforms.bubbles, packed.bubbles)
    gl.uniform2fv(uniforms.heading, packed.heading)
    gl.uniform1fv(uniforms.glass, packed.glass)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

/** Canvas 2D fallback for devices without WebGL: the same discs under a flat glass ring. */
export class FlatRenderer implements BubbleRenderer {
  private g: CanvasRenderingContext2D
  private scene = new Scene()

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!
  }

  resize(width: number, height: number, dpr: number) {
    this.canvas.width = Math.round(width * dpr)
    this.canvas.height = Math.round(height * dpr)
    this.scene.resize(width, height, dpr)
  }

  render({ bodies, visuals }: Frame) {
    const { g, scene } = this
    const dpr = scene.dpr
    g.drawImage(scene.groundCanvas, 0, 0)
    for (const b of bodies) {
      const v = visuals.get(b.id)
      if (!v || b.r * dpr < 1) continue
      const [x, y, r] = [b.x * dpr, b.y * dpr, b.r * dpr]
      if (b.blur > 0) {
        const blob = scene.discs.blob(v, r)
        g.globalAlpha = b.blur
        g.drawImage(blob, x - blob.width / 2, y - blob.height / 2)
      }
      if (b.blur >= 1) continue
      g.globalAlpha = 1 - b.blur
      g.save()
      g.shadowColor = 'rgba(20,23,26,.18)'
      g.shadowBlur = r * 0.5
      g.shadowOffsetY = r * 0.16
      g.fillStyle = 'rgba(255,255,255,.85)'
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
      g.restore()
      const disc = scene.discs.get(v, r)
      g.drawImage(disc, x - disc.width / 2, y - disc.height / 2)
    }
    g.globalAlpha = 1
  }

  dispose() {}
}

function link(gl: WebGLRenderingContext, vert: string, frag: string): WebGLProgram {
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'Shader failed')
    return s
  }
  const p = gl.createProgram()!
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vert))
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'Link failed')
  return p
}
