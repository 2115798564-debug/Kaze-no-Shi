import { BlendFunction, Effect, EffectAttribute, Pass } from 'postprocessing'
import {
  NearestFilter, ShaderMaterial, Uniform, Vector2, WebGLRenderTarget,
  type PerspectiveCamera, type Texture, type WebGLRenderer,
} from 'three'
import type { FieldUniforms } from './foliageWindShader'

/**
 * Recover geometric normals from the actual, displaced surfaces visible in depth.
 * A draw with an override normal material loses alpha cutouts and wind displacement.
 * Picking the closer neighbour on each axis keeps Sobel and AO clean at silhouettes.
 */
export class SurfaceNormals extends Pass {
  readonly target = new WebGLRenderTarget(1, 1, {
    minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false,
  })
  private depth = new Uniform<Texture | null>(null)
  private texel = new Uniform(new Vector2())

  constructor(camera: PerspectiveCamera) {
    super('Visible surface normals')
    this.needsSwap = false
    this.needsDepthTexture = true
    this.fullscreenMaterial = new ShaderMaterial({
      name: 'ViewSpaceNormals',
      depthTest: false, depthWrite: false,
      uniforms: {
        kDepth: this.depth, kStep: this.texel, kInverse: new Uniform(camera.projectionMatrixInverse),
      },
      vertexShader: /* glsl */ `
        varying vec2 coord;
        void main() { coord = uv; gl_Position = vec4(position.xy,0.,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 coord;
        uniform highp sampler2D kDepth;
        uniform vec2 kStep;
        uniform mat4 kInverse;
        vec3 reconstruct(vec2 uv) {
          vec4 p = kInverse * vec4(vec3(uv, texture2D(kDepth, uv).r) * 2. - 1., 1.);
          return p.xyz / p.w;
        }
        void main() {
          vec2 dx = vec2(kStep.x,0.);
          vec2 dy = vec2(0.,kStep.y);
          vec3 p = reconstruct(coord);
          vec3 a = p - reconstruct(coord - dx);
          vec3 b = reconstruct(coord + dx) - p;
          vec3 c = p - reconstruct(coord - dy);
          vec3 d = reconstruct(coord + dy) - p;
          vec3 n = cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d);
          gl_FragColor = vec4(normalize(n) * .5 + .5, 1.);
        }`,
    })
  }
  setDepthTexture(texture: Texture) { this.depth.value = texture }
  setSize(w: number, h: number) {
    this.target.setSize(w, h)
    this.texel.value.set(1 / w, 1 / h)
  }
  render(renderer: WebGLRenderer) {
    renderer.setRenderTarget(this.target)
    renderer.render(this.scene, this.camera)
  }
}

const fragment = /* glsl */ `
uniform sampler2D kNormals;
uniform vec2 kSource;
uniform float kAnime, kNight, kGrade, kWash, kFlare, kClock;
uniform float kStock, kEV;
float grain(vec2 x) {
  return fract(52.982 * fract(dot(x, vec2(.06711056,.00583715))));
}
float paper(vec2 v) {
  vec2 p = floor(v);
  vec2 t = smoothstep(vec2(0.), vec2(1.), fract(v));
  return mix(mix(grain(p),grain(p + vec2(1,0)),t.x),mix(grain(p + vec2(0,1)),grain(p + vec2(1,1)),t.x),t.y);
}
vec4 contour(vec2 uv) {
  return vec4(texture2D(kNormals, uv).rgb, log2(max(.01, -getViewZ(readDepth(uv)))));
}
float stroke(vec2 coord, float z) {
  vec2 x = vec2(texelSize.x,0.);
  vec2 y = vec2(0.,texelSize.y);
  vec4 a = contour(coord - x + y);
  vec4 b = contour(coord + y);
  vec4 c = contour(coord + x + y);
  vec4 d = contour(coord - x);
  vec4 e = contour(coord + x);
  vec4 f = contour(coord - x - y);
  vec4 g = contour(coord - y);
  vec4 h = contour(coord + x - y);
  vec4 sx = a + d * 2. + f - c - e * 2. - h;
  vec4 sy = a + b * 2. + c - f - g * 2. - h;
  vec4 edges = sqrt(sx * sx + sy * sy);
  float outline = max(smoothstep(.62,2.2,length(edges.rgb)) * .55,smoothstep(.24,.86,edges.a));
  return outline * (1. - smoothstep(8.,85.,z));
}
float ghost(vec2 p, vec2 center, float scale, float spread) {
  vec2 delta = (p - center * scale) * vec2(aspect,1.);
  return 1. - smoothstep(.0, spread, length(delta));
}
vec3 shafts(vec2 p, float jitter) {
  vec2 delta = kSource - p;
  float rad = length(delta * vec2(aspect,1.));
  if (rad > .98) return vec3(0.);
  float transmit = 0.;
  for (int i=0; i<14; ++i) {
    float t = (float(i) + jitter) / 14.;
    vec2 uv = p + delta * (.97 * t);
    // No implicit mip derivatives in the screen-space ray loop on ANGLE/D3D.
    transmit += step(.999999, textureLod(depthBuffer, uv, 0.).r) / 14.;
  }
  vec3 sun = mix(vec3(1.,.58,.22), vec3(.49,.68,1.), kNight);
  vec3 glow = sun * (.62 + .66 * kAnime) * transmit * (.24 + .76 * (1. - transmit))
    * pow(max(0., 1. - rad), 3.);
  vec2 a = p - .5;
  vec2 b = kSource - .5;
  vec3 ghosts = vec3(.48,.84,1.) * ghost(a,b,-.43,.041)
              + vec3(.91,.43,.19) * ghost(a,b,-.86,.083)
              + vec3(.55,.41,1.) * ghost(a,b,.34,.021);
  glow += .024 * ghosts * step(.999999, readDepth(kSource));
  return glow * kFlare;
}
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec3 rgb = inputColor.rgb;
  float seed = grain(gl_FragCoord.xy + floor(19. * kClock));
  if (kAnime > .005) {
    float edge = smoothstep(.07,1.18,stroke(uv,-getViewZ(depth)));
    vec3 ink = mix(vec3(.053,.022,.012), vec3(.012,.016,.064), kNight);
    rgb = mix(rgb, min(rgb,ink), edge * kAnime * .55);
  }
  if (kFlare > .001) rgb += shafts(uv, seed);
  float luma = dot(rgb,vec3(.2126,.7152,.0722));
  if(abs(kEV)>.001) {
    vec3 gain=rgb*exp2(kEV);
    rgb=gain/(1.+rgb*(exp2(kEV)-1.)*.87);
  }
  if(kStock>.5){
    float hi=smoothstep(.08,.74,luma);
    vec3 lift=vec3(0.),light=vec3(1.);
    if(kStock<1.5){lift=vec3(.018,.029,.06);light=vec3(.975,1.067,1.15);}
    else if(kStock<2.5){lift=vec3(.024,.019,.015);light=vec3(1.22,1.023,.78);}
    else if(kStock<3.5){lift=vec3(.003,.027,.034);light=vec3(.895,1.12,1.077);}
    else{lift=vec3(.039,.013,.043);light=vec3(1.17,.972,1.04);}
    rgb=rgb*mix(vec3(.98),light,.49+.51*hi)+lift*(1.-hi);
  }
  rgb = mix(vec3(luma),rgb,.965 + .22 * kAnime + .23 * kGrade);
  rgb *= mix(vec3(1.,1.,1.),vec3(1.09, .99, .90), -kGrade);
  vec2 q = uv - .5;
  rgb *= 1. - (.39 - .16 * kAnime) * dot(q,q);
  rgb += (seed - .5) * (.003 + .010 * sqrt(max(.0,luma))) * (1. - .72 * kAnime);
  if (kWash > .0 && kWash < 1.) {
    // An irregular expanding front catches the light, then soaks into the new palette.
    vec2 p = q * vec2(aspect,1.);
    float fibre = .12 * paper(p * 14.) + .04 * paper(p * 68.);
    float r = (length(p) + fibre) / length(vec2(aspect,1.));
    float wash = (1. - smoothstep(.0,.135,abs(r - .86 * kWash + .1))) * sin(PI * kWash);
    rgb = mix(rgb, vec3(1.,.91,.74), wash * .46);
    rgb += vec3(.14,.14,.18) * pow(sin(PI * kWash),3.);
  }
  outputColor = vec4(max(vec3(.0),rgb), inputColor.a);
}`

export class PrintEffect extends Effect {
  readonly source = new Uniform(new Vector2())
  readonly flare = new Uniform(0)
  readonly grade = new Uniform(0)
  readonly stock = new Uniform(0)
  readonly ev = new Uniform(0)
  readonly wash = new Uniform(0)
  readonly normals = new Uniform<Texture | null>(null)

  constructor(field: FieldUniforms) {
    super('KazePrint', fragment, { blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.DEPTH })
    this.uniforms.set('kNormals', this.normals)
    this.uniforms.set('kSource', this.source)
    this.uniforms.set('kFlare', this.flare)
    this.uniforms.set('kWash', this.wash)
    this.uniforms.set('kGrade', this.grade)
    this.uniforms.set('kStock', this.stock)
    this.uniforms.set('kEV', this.ev)
    this.uniforms.set('kNight', field.kNight)
    this.uniforms.set('kAnime', field.kAnime)
    this.uniforms.set('kClock', field.kTime)
  }
}
