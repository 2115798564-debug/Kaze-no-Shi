import type { Color, MeshStandardMaterial, Uniform, Vector3, DataTexture } from 'three'

/** Shared by the GPU field and any pendulum or particle that needs a CPU sample. */
export function gust(x: number, z: number, t: number) {
  const wave = Math.sin(x * .13 + z * .077 - t * 1.48 + Math.sin(.1 * z))
  const pulse = .5 + .5 * Math.sin(x * .034 + z * .017 - t * .74)
  return .24 + .32 * wave + pulse ** 3 * .62
}

export type FieldUniforms = {
  kTime: Uniform<number>
  kNight: Uniform<number>
  kAnime: Uniform<number>
  kMist: Uniform<number>
  kRain: Uniform<number>
  kSnow: Uniform<number>
  kCover: Uniform<number>
  kRoof: Uniform<DataTexture>
  kSun: Uniform<Vector3>
  kFog: Uniform<Color>
}

const projection = /* glsl */ `
  mat4 kModel = modelMatrix;
  #ifdef USE_BATCHING
    kModel *= batchingMatrix;
  #endif
  #ifdef USE_INSTANCING
    kModel *= instanceMatrix;
  #endif
  kWorld = (kModel * vec4(transformed, 1.)).xyz;
  #ifdef KAZE_FLEX
    float wave = sin(dot(kWorld.xz, vec2(.13, .077)) - kTime * 1.48 + sin(.1 * kWorld.z));
    float pulse = .5 + .5 * sin(dot(kWorld.xz, vec2(.034, .017)) - kTime * .74);
    float gust = .24 + .32 * wave + pulse * pulse * pulse * .62;
    float tip = clamp(kFlex > 0. ? uv.y : 1. - uv.y, 0., 1.);
    float flutter = .12 * sin(kWorld.x * 3.1 + kWorld.y * 2.4 - kTime * 5.9);
    vec3 bend = abs(kFlex) * tip * tip * vec3(gust + flutter, -.15 * gust * gust, .34 * wave - flutter);
    // Resolve translations along the scaled local axes before Three computes its shadow coordinates.
    mat3 axes = mat3(kModel);
    vec3 lengths = vec3(dot(axes[0], axes[0]), dot(axes[1], axes[1]), dot(axes[2], axes[2]));
    transformed += (bend * axes) / max(lengths, vec3(.000001));
    kWorld += bend;
  #endif
  #include <project_vertex>
`

const surface = /* glsl */ `
  vec3 kView = normalize(cameraPosition - kWorld);
  vec3 kN = normalize(normal * mat3(viewMatrix));
  float kLambert = dot(kN, kSun);
  float kFront = max(0., dot(-kView, kSun));
  #ifdef KAZE_LEAF
    // Backlit leaf transmission and a softly wrapped diffuse lobe on the shade side.
    float through = pow(kFront, 4.) * (.36 + .64 * max(0., -kLambert));
    outgoingLight += diffuseColor.rgb * (through * 1.2 + .055) * vec3(1.22, 1.06, .72) * (1. - .92 * kNight)*(1.-.7*kRain);
  #endif
  #ifdef KAZE_FROST
    // Sub-pixel snow crystals. Directional visibility varies as the observer moves.
    vec3 cell = floor(kWorld * 76.);
    vec3 key = fract(cell * vec3(.1031, .1030, .0973));
    key += dot(key, key.yzx + 33.33);
    float seed = fract((key.x + key.y) * key.z);
    float crystal = smoothstep(.976, .999, seed) * pow(max(0., sin(seed * 311. + dot(kView, vec3(66., 19., 32.)))), 12.);
    outgoingLight += vec3(.86, .94, 1.) * crystal * max(.08, kLambert) * 5.
      * (1. - smoothstep(3., 14., length(cameraPosition - kWorld))) * (1. - .8 * kNight);
  #endif
  // World-space sunlight through passing cloud banks.
  vec2 drift=kWorld.xz+vec2(-.71,-.33)*kTime+kWorld.y*.32;
  float bank=sin(.075*drift.x+.061*drift.y)+.56*sin(.16*drift.x-.08*drift.y)+.27*sin(.31*drift.y);
  float cover=smoothstep(.17,1.24,bank)*(1.-kNight);
  outgoingLight*=mix(vec3(1.),vec3(.765,.828,.928),cover);
  #ifdef KAZE_RAIN_SURFACE
    if (kRain>.01 && kN.y>.6) {
      float edge=pow(1.-clamp(dot(kN,kView),0.,1.),3.);
      float film=wet*edge*smoothstep(.62,.94,kN.y);
      outgoingLight=mix(outgoingLight, kFog*(.53+.12*bank),film*.68);
      float dist=length(cameraPosition-kWorld);
      if(dist<13. && wet>.16) {
        vec2 grid=kWorld.xz*2.3;
        vec3 seed=fract(floor(grid).xyx*vec3(.1031,.1099,.0973));
        seed+=dot(seed,seed.yzx+33.33);
        vec3 h=fract((seed.xxy+seed.yzz)*seed.zyx);
        float lifetime=fract(kTime*1.41+h.z*13.);
        float r=length(fract(grid)-.28-.44*h.xy);
        float ring=exp(-abs(r-lifetime*.28)*97.)*(1.-lifetime);
        outgoingLight+=wet*(kFog+vec3(.11,.13,.16))*ring*.62*(1.-smoothstep(4.,13.,dist));
      }
    }
  #endif
  #ifdef KAZE_BEACH
    float tide=1.-smoothstep(.01,.38,kWorld.y+.053*sin(.92*kTime+kWorld.z*.7));
    outgoingLight=mix(outgoingLight,kFog*.69,tide*(.12+.39*pow(1.-max(0.,kN.y*kView.y),3.)));
  #endif
  if (kAnime > 0.) {
    // Quantize the *shadowed* irradiance. Texture detail, indirect light and metal specular stay intact.
    float direct = dot(reflectedLight.directDiffuse, vec3(.25,.62,.13));
    float albedo = dot(diffuseColor.rgb, vec3(.25,.62,.13));
    float energy = direct / max(.025, albedo);
    float bands = .34 * smoothstep(.035, .105, energy)
                + .38 * smoothstep(.32, .43, energy)
                + .40 * smoothstep(.69, .81, energy);
    vec3 paint = outgoingLight + diffuseColor.rgb * .68 * (bands - min(1.12, energy));
    float shade = 1. - smoothstep(.05, .42, energy);
    paint = max(vec3(0.), paint * mix(vec3(1.06,1.02,.97), vec3(.78,.88,1.13), shade));
    paint += vec3(.028,.043,.109) * shade * (.22 + diffuseColor.rgb) * (1. - .66 * kNight);
    float rim = pow(1. - max(0., dot(kN, kView)), 3.3) * smoothstep(-.25, .58, kLambert);
    vec3 rimHue = mix(vec3(1.3, .74, .42), vec3(.22,.55,.94), kNight);
    paint += rimHue * (.1 + kFront * .86) * rim;
    outgoingLight = mix(outgoingLight, paint, kAnime);
  }
  #include <opaque_fragment>
`

const aerial = /* glsl */ `
  #ifdef USE_FOG
    // Mean density along the sightline through an exponentially stratified atmosphere.
    float rise = clamp((kWorld.y - cameraPosition.y) * .048, -4., 4.);
    float profile = abs(rise) < .001 ? 1. : (1. - exp(-rise)) / rise;
    float density = clamp(profile * exp(-.048 * cameraPosition.y), .18, 1.6);
    float km = length(kWorld - cameraPosition);
    float opticalDepth = km * (.0013 + density * (.0029 + kMist * .023) + kMist * .004);
    float haze = 1. - exp(-opticalDepth * smoothstep(0., 31., km));
    vec3 air = kFog * (1. + pow(kFront, 6.) * (1. - kNight) * .36);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, air, haze);
  #endif
`

export function injectField(material: MeshStandardMaterial, uniforms: FieldUniforms) {
  const { wind, snow, leaf, wettable, beach, catchesSnow } = material.userData
  const flex = Number(wind) || 0
  const original = material.onBeforeCompile
  const cacheKey = material.customProgramCacheKey()
  const flags = [
    flex && '#define KAZE_FLEX',
    snow && '#define KAZE_FROST',
    leaf && '#define KAZE_LEAF',
    wettable && '#define KAZE_RAIN_SURFACE',
    !snow&&(catchesSnow||wettable||leaf||beach)&&'#define KAZE_SETTLE',
    beach && '#define KAZE_BEACH',
  ].filter(Boolean).join('\n')
  material.customProgramCacheKey = () => cacheKey + '\n' + flags + '\nkaze-field'
  material.onBeforeCompile = (shader, renderer) => {
    original.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms, { kFlex: { value: flex } })
    shader.vertexShader = flags + `
      uniform float kTime, kFlex;
      varying vec3 kWorld;
    ` + shader.vertexShader.replace('#include <project_vertex>', projection)
    shader.fragmentShader = flags + `
      uniform float kNight, kAnime, kMist, kTime, kRain, kCover;
      uniform highp sampler2D kRoof;
      uniform vec3 kSun, kFog;
      varying vec3 kWorld;
    ` + shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      float exposed=1.;
      if(kRain+kCover>.001 && max(abs(kWorld.x),abs(kWorld.z))<128.) {
        float top=texture2D(kRoof,.5+kWorld.xz/256.).r*63.75-8.;
        exposed=smoothstep(top-.18,top+.02,kWorld.y);
      }
      #ifdef KAZE_SETTLE
        if(kCover>.001 && exposed>.0) {
          #ifdef FLAT_SHADED
            float slope=normalize(cross(dFdx(kWorld),dFdy(kWorld))).y;
          #else
            float slope=normalize(vNormal * mat3(viewMatrix)).y;
          #endif
          float drift=.55+.19*sin(kWorld.x*1.86+kWorld.z*.7+sin(kWorld.z*3.07))+.13*cos(kWorld.z*4.2+kWorld.x*1.88)+.09*sin(kWorld.x*3.7+sin(kWorld.z*5.8));
          float frost=kCover*smoothstep(.36,.92,slope+drift*.16)*(.49+.5*drift)*exposed;
          #ifdef KAZE_LEAF
            frost*=.57;
          #endif
          #ifdef KAZE_BEACH
            frost*=smoothstep(.17,.64,kWorld.y);
          #endif
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.865,.975),frost);
          roughnessFactor=mix(roughnessFactor,.77,frost);
        }
      #endif
      #ifdef KAZE_RAIN_SURFACE
        float wet = exposed*kRain * (.64+.18*sin(kWorld.x*1.21)+.15*cos(kWorld.z*2.49+kWorld.x));
        roughnessFactor=mix(roughnessFactor,.102,wet);
        diffuseColor.rgb*=1.-wet*.21;
      #endif
      #ifdef KAZE_BEACH
        roughnessFactor=mix(.163,roughnessFactor,smoothstep(.0,.56,kWorld.y));
      #endif
    `).replace('#include <opaque_fragment>', surface)
      .replace('#include <fog_fragment>', aerial)
  }
  material.needsUpdate = true
}
