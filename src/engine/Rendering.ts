import {
  BoxGeometry, Color, DirectionalLight, FogExp2, HalfFloatType, HemisphereLight, MathUtils,
  Mesh, NoToneMapping, PCFSoftShadowMap, PMREMGenerator, Scene, SRGBColorSpace,
  Uniform, UnsignedByteType, Vector3, DataTexture, RedFormat,
  type MeshStandardMaterial, type PerspectiveCamera, type Texture,
  type WebGLRenderer, type WebGLRenderTarget,
} from 'three'
import {
  BlendFunction, BloomEffect, DepthOfFieldEffect, EffectComposer, EffectPass, RenderPass,
  SMAAEffect, SMAAPreset, SSAOEffect, ToneMappingEffect, ToneMappingMode,
} from 'postprocessing'
import { injectField, type FieldUniforms } from '../shaders/foliageWindShader'
import { PrintEffect, SurfaceNormals } from '../shaders/printShader'
import { makeSky } from '../shaders/skyShader'

const { clamp, lerp, smoothstep } = MathUtils
const noonHaze = new Color(.235, .68, 1.32)
const noonReflection = new Color(.012, .153, .413)
const sunsetHaze = new Color(.73, .45, .47)
const moonHaze = new Color(.036, .068, .158)
const cloudHaze = new Color(.58, .64, .71)
const daylight = new Color(1, .90, .72)
const twilight = new Color(1, .50, .24)
const moonlight = new Color(.39, .58, 1.)

/** A world owns one complete pipeline. Only the WebGL context survives a journey. */
export class Rendering {
  readonly sun = new Vector3(0, 1, 0)
  readonly skyColor = new Color()
  night = 0
  anime = false
  hour = 12
  azimuth = .45
  mist = 0
  grade = 0
  film(stock:number,exposure:number){
    this.print.stock.value=stock
    this.print.ev.value=exposure
  }
  hdr: Texture | null = null

  private readonly key = new DirectionalLight()
  private readonly fill = new HemisphereLight()
  private readonly fog = new FogExp2(0xffffff, .005)
  private readonly field: FieldUniforms = {
    kSnow: new Uniform(0), kCover:new Uniform(0), kRoof:new Uniform(new DataTexture(null,1024,1024,RedFormat)),
    kTime: new Uniform(0), kMist: new Uniform(0), kNight: new Uniform(0), kRain: new Uniform(0),
    kAnime: new Uniform(0), kSun: new Uniform(this.sun), kFog: new Uniform(this.fog.color),
  }
  private readonly sky = new Mesh(new BoxGeometry(2, 2, 2), makeSky(this.field))
  private readonly reflectionScene = new Scene()
  private readonly pmrem: PMREMGenerator | null
  private environment: WebGLRenderTarget | null = null
  private lastHdr: Texture | null = null
  private lastProbe = -Infinity
  private probeKey = ''
  private readonly composer: EffectComposer
  private readonly normals: SurfaceNormals
  private readonly ao: SSAOEffect
  private readonly aoPass: EffectPass
  private readonly lens: DepthOfFieldEffect
  private readonly lensPass: EffectPass
  private readonly bloom: BloomEffect
  private readonly aa: SMAAEffect
  private readonly aaPass: EffectPass
  private readonly print = new PrintEffect(this.field)
  private readonly projected = new Vector3()
  private readonly lastShadowPosition = new Vector3()
  private readonly maxBufferSide: number
  private lastShadowAt = -Infinity
  private readonly materials = new WeakSet<MeshStandardMaterial>()
  private quality = -1
  get detail(){ return this.quality }
  roofs(heights:Uint8Array){
    const map=this.field.kRoof.value
    map.image.data=heights;map.needsUpdate=true
  }
  precipitation(rain:number,snow:number,cover:number){
    this.field.kRain.value=rain
    this.field.kSnow.value=snow
    this.field.kCover.value=cover
  }
  private styleTarget = -1
  private styleOrigin = 0
  private styleStart = -1
  private previousFov = 0

  constructor(
    private readonly renderer: WebGLRenderer,
    private readonly scene: Scene,
    private readonly camera: PerspectiveCamera,
  ) {
    renderer.outputColorSpace = SRGBColorSpace
    renderer.toneMapping = NoToneMapping
    renderer.toneMappingExposure = 1.
    renderer.shadowMap.type = PCFSoftShadowMap
    renderer.shadowMap.enabled = true
    const gl = renderer.getContext()
    this.maxBufferSide = Math.min(renderer.capabilities.maxTextureSize, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
    const hdrBuffers = renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float')
    this.pmrem = hdrBuffers ? new PMREMGenerator(renderer) : null
    // The sky is drawn last among opaque objects, so hidden pixels skip the cloud march.
    this.sky.frustumCulled = false
    this.sky.renderOrder = 10000
    this.reflectionScene.add(this.sky.clone())
    this.key.castShadow = true
    const shadow = this.key.shadow
    Object.assign(shadow.camera, { left: -33, right: 33, top: 33, bottom: -33, near: 1, far: 170 })
    shadow.camera.updateProjectionMatrix()
    shadow.bias = -.00020
    shadow.normalBias = .026
    scene.fog = this.fog
    scene.add(this.sky, this.key, this.key.target, this.fill)
    this.composer = new EffectComposer(renderer, {
      frameBufferType: hdrBuffers ? HalfFloatType : UnsignedByteType,
    })
    this.normals = new SurfaceNormals(camera)
    this.ao = new SSAOEffect(camera, this.normals.target.texture, {
      samples: 17, rings: 5, worldDistanceThreshold: 32, worldDistanceFalloff: 22,
      worldProximityThreshold: .55, worldProximityFalloff: .85, resolutionScale: .5,
      radius: .075, intensity: 2.72, bias: .010, fade: .021, luminanceInfluence: .43,
      color: new Color(0x26243b), depthAwareUpsampling: true,
    })
    this.aoPass = new EffectPass(camera, this.ao)
    this.lens = new DepthOfFieldEffect(camera, { focusDistance: 6, focusRange: 9, resolutionScale: .5 })
    this.lensPass = new EffectPass(camera, this.lens)
    this.lensPass.enabled = false
    this.bloom = new BloomEffect({
      blendFunction: BlendFunction.ADD, luminanceThreshold: hdrBuffers ? 1.14 : .81,
      luminanceSmoothing: .26, mipmapBlur: true, radius: .76, levels: 6, intensity: .27,
    })
    this.aa = new SMAAEffect({ preset: SMAAPreset.HIGH })
    this.aaPass = new EffectPass(camera, this.aa)
    this.composer.addPass(new RenderPass(scene, camera))
    this.composer.addPass(this.normals)
    this.composer.addPass(this.aoPass)
    this.composer.addPass(this.lensPass)
    this.composer.addPass(new EffectPass(camera, this.bloom,
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })))
    this.composer.addPass(this.aaPass)
    this.composer.addPass(new EffectPass(camera, this.print))
  }

  apply(material: MeshStandardMaterial) {
    if (this.materials.has(material)) return
    this.materials.add(material)
    injectField(material, this.field)
  }

  resize(width: number, height: number, dpr: number, quality: number) {
    // A mobile viewport may briefly report zero on rotation. Keep every framebuffer valid.
    width = Math.max(2, width)
    height = Math.max(2, height)
    dpr = Math.min(dpr, this.maxBufferSide / Math.max(width, height))
    const next = clamp(Math.round(quality), 0, 3)
    if (this.quality !== next) {
      this.quality = next
      this.sky.material.uniforms.kSteps.value = [2, 4, 7, 10][next]
      this.aoPass.enabled = next > 0
      this.ao.ssaoMaterial.samples = [5, 8, 13, 21][next]
      this.bloom.mipmapBlurPass.levels = [3, 4, 5, 6][next]
      this.lens.resolution.scale = [.34,.42,.5,.5][next]
      this.aaPass.enabled = next > 0
      this.aa.applyPreset([SMAAPreset.LOW, SMAAPreset.MEDIUM, SMAAPreset.HIGH, SMAAPreset.ULTRA][next])
      this.key.castShadow = next > 0
      const size = [512,1024,1536,2048][next]
      const shadow = this.key.shadow
      shadow.autoUpdate = next > 1
      shadow.needsUpdate = next > 0
      this.lastShadowAt = -Infinity
      if (shadow.mapSize.x !== size) {
        shadow.map?.dispose()
        shadow.map = null
        shadow.mapSize.set(size, size)
        shadow.normalBias = .022 * 2048 / size
      }
      this.probeKey = ''
    }
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(width, height, false)
    this.composer.setSize(width, height, false)
  }

  dof(enabled: boolean, focus: number, aperture: number) {
    const amount = clamp(aperture, 0, 1)
    this.lensPass.enabled = enabled && amount > .005
    this.lens.cocMaterial.focusDistance = Math.max(.1, focus)
    this.lens.cocMaterial.focusRange = Math.max(.6, focus * lerp(2.5, .32, amount))
    this.lens.bokehScale = amount * 3.3
  }

  private style(time: number) {
    const target = this.anime ? 1 : 0
    if (this.styleTarget < 0) {
      this.field.kAnime.value = this.styleOrigin = this.styleTarget = target
    } else if (target !== this.styleTarget) {
      this.styleStart = time
      this.styleOrigin = this.field.kAnime.value
      this.styleTarget = target
    }
    const phase = clamp((time - this.styleStart) / .85, 0, 1)
    const blend = lerp(this.styleOrigin, target, smoothstep(phase, 0, 1))
    this.field.kAnime.value = blend
    this.print.wash.value = phase
    this.print.grade.value = this.grade
    this.normals.enabled = this.aoPass.enabled || blend > .005
    this.print.normals.value = this.normals.enabled ? this.normals.target.texture : null
    this.bloom.intensity = .21 + blend * .17 + .085 * this.night
  }

  private daylight(time: number) {
    const h = Math.sin((this.hour - 6) * Math.PI / 12) * .82 + .018
    const light = smoothstep(h, .025, .44)
    const dusk = smoothstep(h, -.31, .008)
    const disc = smoothstep(h, -.02, .016)
    const elevation = clamp(h + (1 - disc) * (.037 - h) + (1 - dusk) * .37, .018, .94)
    const radius = Math.sqrt(1 - elevation * elevation)
    this.sun.set(Math.sin(this.azimuth) * radius, elevation, -Math.cos(this.azimuth) * radius)
    this.night = 1 - .6 * smoothstep(h, -.25, .24) - .4 * smoothstep(h, -.10, .40)
    this.field.kNight.value = this.night
    this.field.kMist.value = this.mist
    this.field.kTime.value = time
    const sky = this.sky.material.uniforms
    const rain=this.field.kRain.value,snow=this.field.kSnow.value
    const overcast=Math.min(1,.93*rain+.26*snow)
    sky.kLight.value = light
    sky.kDusk.value = dusk
    sky.kSolar.value = disc
    this.fog.color.copy(moonHaze).lerp(sunsetHaze, dusk).lerp(noonHaze, light)
      .lerp(cloudHaze, .67 * this.mist * dusk)
    this.fog.color.lerp(cloudHaze,overcast*dusk*.63).multiplyScalar(1-.34*rain)
    // At midday the water reflects the blue zenith behind the pale horizon haze.
    this.skyColor.copy(this.fog.color).lerp(noonReflection, light * (1 - .77 * this.mist))
    this.fog.density = .005 + .015 * this.mist
    this.key.color.copy(moonlight).lerp(twilight, dusk).lerp(daylight, light)
    this.key.intensity = (.53 + 1.75 * smoothstep(h, -.19, .13) + .36 * light) * (1 - this.mist * .62)*(1-.69*overcast)
    this.fill.color.setRGB(.46 + .29 * dusk, .62 + .23 * dusk, 1.)
    this.fill.groundColor.setRGB(.22 + .36 * dusk, .25 + .17 * dusk, .39 + .025 * dusk)
    this.fill.intensity = .71 + .60 * dusk + .085 * light + .12*rain
    this.scene.environmentIntensity = .31 + .12 * light
    // Align the shadow camera to its texel pitch and keep it close to the walker.
    const step = 66 / this.key.shadow.mapSize.x
    const center = this.key.target.position.copy(this.camera.position)
    center.divideScalar(step).round().multiplyScalar(step)
    const position = this.key.position.copy(this.sun)
    position.y = Math.max(position.y, .22)
    position.setLength(83).add(center)
    // On Balanced, reuse the directional depth map between updates. Keep
    // photo focus, teleportation and abrupt camera changes immediately correct.
    if (this.quality === 1 && (time - this.lastShadowAt >= .10 ||
      this.lastShadowPosition.distanceToSquared(center) > .45 || this.lensPass.enabled)) {
      this.key.shadow.needsUpdate = true
      this.lastShadowPosition.copy(center)
      this.lastShadowAt = time
    }
    const projected = this.projected.copy(this.sun).multiplyScalar(50).add(this.camera.position).project(this.camera)
    const edge = Math.max(Math.abs(projected.x), Math.abs(projected.y))
    this.print.source.value.set(projected.x * .5 + .5, projected.y * .5 + .5)
    this.print.flare.value = projected.z >= 1 || this.quality === 0 ? 0 :
      (1 - smoothstep(edge, .76, 1)) * (.19 + .81 * disc) * (1 - .72 * this.mist)*(1-overcast)
  }

  private reflect(time: number) {
    if (!this.pmrem) return
    const probeKey = [Math.round(this.hour * 3), Math.round(this.mist * 3), this.azimuth,
      this.field.kAnime.value > .5,Math.round(this.field.kRain.value*2),Math.round(this.field.kSnow.value*2)].join('/')
    // A transition can span many clock hours. Throttle intermediate probes and
    // always bake the final hour, including slow-moving cloud and night changes.
    const interval = this.quality >= 2 ? 45 : 100
    const elapsed = time - this.lastProbe
    if (this.environment && this.lastHdr === this.hdr &&
      (this.hdr || elapsed < .62 || (probeKey === this.probeKey && elapsed < interval))) return
    const previous = this.environment
    if (this.hdr) {
      this.environment = this.pmrem.fromEquirectangular(this.hdr)
    } else {
      const steps = this.sky.material.uniforms.kSteps
      const value = steps.value
      steps.value = Math.min(4, value)
      this.environment = this.pmrem.fromScene(this.reflectionScene, 0, .1, 10,
        { size: this.quality > 1 ? 128 : 64 })
      steps.value = value
    }
    this.lastProbe = time
    this.probeKey = probeKey
    this.lastHdr = this.hdr
    this.scene.environment = this.environment.texture
    previous?.dispose()
  }

  render(dt: number, time: number) {
    this.camera.updateMatrixWorld()
    if (this.camera.fov !== this.previousFov) {
      this.previousFov = this.camera.fov
      this.composer.setMainCamera(this.camera)
    }
    this.daylight(time)
    this.style(time)
    this.reflect(time)
    this.composer.render(dt)
  }

  dispose() {
    this.scene.environment = null
    this.scene.fog = null
    this.scene.remove(this.sky, this.key, this.key.target, this.fill)
    this.reflectionScene.clear()
    // SSAO's small rotation lookup lives in a material uniform in postprocessing 6.38.
    // EffectComposer disposes the passes, but shader uniforms have separate ownership.
    this.ao.ssaoMaterial.uniforms.noiseTexture.value.dispose()
    this.composer.dispose()
    this.environment?.dispose()
    this.pmrem?.dispose()
    this.key.dispose()
    this.sky.material.uniforms.kNoise.value.dispose()
    this.field.kRoof.value.dispose()
    this.sky.material.dispose()
    this.sky.geometry.dispose()
    this.renderer.renderLists.dispose()
  }
}
