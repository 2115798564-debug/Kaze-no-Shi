import {
  BackSide, Data3DTexture, LinearFilter, RedFormat, RepeatWrapping, ShaderMaterial, Uniform,
} from 'three'
import type { FieldUniforms } from './foliageWindShader'

// Trilinear interpolation in one repeating 256 KiB volume replaces eight lookups
// per noise octave. The seed stays put when the player revisits a landscape.
function noiseVolume() {
  const side = 64
  const data = new Uint8Array(side ** 3)
  let seed = 1348275
  for (let i = 0; i < data.length; ++i) {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    data[i] = seed & 255
  }
  const volume = new Data3DTexture(data, side, side, side)
  volume.format = RedFormat
  volume.minFilter = volume.magFilter = LinearFilter
  volume.wrapS = volume.wrapT = volume.wrapR = RepeatWrapping
  volume.needsUpdate = true
  return volume
}

const vertexShader = /* glsl */ `
varying vec3 skyRay;
void main() {
  skyRay = position;
  vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
  gl_Position = clip.xyww;
}`

const fragmentShader = /* glsl */ `
varying vec3 skyRay;
uniform highp sampler3D kNoise;
uniform vec3 kSun, kFog;
uniform float kTime, kAnime, kNight, kMist, kLight, kDusk, kSolar, kRain, kSnow;
uniform int kSteps;

float volume(vec3 p) {
  return textureLod(kNoise, p * .015625, 0.).r;
}
float field(vec3 p) {
  return volume(p) * .535 + volume(p * 2.09 + 11.7) * .268 +
         volume(p * 4.13 + 4.52) * .135 + volume(p * 9.35) * .062;
}
vec2 hash22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
vec3 stars(vec3 d) {
  vec2 coord = 183. * d.xz / (1. + d.y);
  vec2 id = floor(coord);
  vec2 key = hash22(id);
  float f = hash22(id + 7.3).x;
  float radius = length(fract(coord) - (.16 + key * .68));
  float sparkle = .83 + .17 * sin(kTime * (key.x + 1.) * 2.2 + key.y * 89.);
  vec3 tint = mix(vec3(.58,.74,1.), vec3(1.,.92,.76), key.y);
  return tint * sparkle * smoothstep(.962, 1., f) * (1. - smoothstep(.005, .19, radius)) * 2.7;
}

vec3 scattering(vec3 d, float mu) {
  float y = max(0., d.y);
  // Relative optical mass on a spherical atmosphere, normalized to the zenith path.
  float airMass = 1. / (y + .15 * pow(3.885 + degrees(asin(min(y,1.))), -1.253));
  float rayleigh = .059683 * (1. + mu * mu);
  float g = .81;
  float mie = .07958 * (1. - g*g) / pow(1. + g*g - 2. * g * mu, 1.5);
  vec3 transmittance = exp(-airMass * vec3(.052,.126,.283));
  vec3 ray = (1. - transmittance) * rayleigh * vec3(6., 13., 28.);
  vec3 day = ray * vec3(.14,.58,1.04) + vec3(.002,.027,.095) + mie * vec3(.15,.25,.35);
  day = mix(kFog, day, smoothstep(-.04, .195, y));
  float east = pow(max(0.,mu), 2.);
  vec3 warm = mix(vec3(1.12,.34,.17), vec3(2.96,1.29,.46), east);
  vec3 wine = mix(vec3(.30,.079,.29), vec3(.86,.15,.20), east);
  vec3 dusk = mix(warm, wine, smoothstep(.00,.198,y));
  dusk = mix(dusk, vec3(.084,.058,.238), smoothstep(.135,.45,y));
  dusk = mix(dusk, vec3(.017,.023,.103), smoothstep(.28,.89,y));
  dusk += vec3(.94,.40,.095) * mie * .48;
  float veil = field(d * vec3(14.,.91,13.) + vec3(7.,1.,-.017*kTime));
  float shower = smoothstep(.543,.712,veil)*smoothstep(.014,.058,y)*(1.-smoothstep(.08,.24,y));
  dusk = mix(dusk, vec3(.48,.28,.42), shower*.52);
  float bars = pow(smoothstep(.36,.76,volume(vec3(normalize(d-kSun+vec3(.0002))*8.+kTime*.004))),3.);
  dusk += vec3(.64,.28,.14)*bars*smoothstep(.78,.991,mu)*smoothstep(.01,.15,y)*.72;
  vec3 midnight = mix(kFog, vec3(.004,.009,.044), smoothstep(.0,.55,y));
  vec3 sky = mix(midnight, mix(dusk, day, kLight), kDusk);
  // The painted profile separates indigo, lavender and rose bands above the horizon.
  vec3 painted = sky * mix(vec3(1.20,.94,.95), vec3(.64,1.02,1.29), smoothstep(.04,.32,y));
  painted += vec3(.18,.049,.08) * exp(-abs(y - .131) * 44.) * (1. - kLight) * kDusk;
  return mix(sky, painted, kAnime);
}

// Anvil, convective cores and ragged flanks in a local angular frame. Unlike
// the low sheet, each tower has a finite volume that can shade its own base.
float cumulus(vec3 p) {
  float core = .169 - length((p - vec3(.012,.201,.013)) * vec3(.87,.83,1.1));
  core = max(core,.129 - length(p - vec3(-.083,.275,-.05)));
  core = max(core,.141 - length(p - vec3(.148,.186,.04)));
  core = max(core,.094 - length(p - vec3(.23,.104,-.039)));
  core = max(core,.106 - length(p - vec3(-.217,.14,.018)));
  core = max(core,.081 - length(p - vec3(-.272,.098,-.042)));
  core = max(core,.136 - length((p - vec3(.014,.063,0.)) * vec3(.33,1.9,1.)));
  float detail = field(p * 16. + vec3(18.,5.,8.) - vec3(kTime * .012,0.,0.));
  return min(p.y,core + .19 * (detail - .47));
}

vec3 clouds(vec3 sky, vec3 d, float mu) {
  float y = max(.02,d.y);
  vec3 drift = vec3(-.032 * kTime, .004 * kTime, -.013 * kTime);
  float forwardScatter = pow(max(0.,mu), 5.);
  // Upper layer of wind-stretched high ice clouds.
  vec3 threads = d * vec3(3.6, 3., 18.) / (y + .12) + drift * .8;
  float ice = smoothstep(.51,.73,field(threads)) * smoothstep(.012,.24,y);
  vec3 rim = mix(vec3(.16,.23,.48), mix(vec3(2.3,.79,.36),vec3(2.6,2.49,2.20),kLight),kDusk);
  sky = mix(sky, rim, ice * (.064 + .095 * forwardScatter));
  if (d.y < .008) return sky;
  // March a curved cloud shell front to back, including direct-light extinction.
  float slope = sqrt(y*y + .026);
  vec3 base = d * (2.2 / slope) + vec3(9., 11.4, 15.1) + drift;
  base.y += (volume(base*.77)-.5)*.42;
  vec3 stepRay = d * (1.25 / slope);
  float angle = (atan(d.x,-d.z) + .36 - .043 * sin(.026 * kTime)) * .63662;
  float flank = (fract(angle) - .5) * 1.5707963;
  float height = 1. + .21 * sin(floor(angle) * 1.5707963);
  vec3 towardSun = vec3(dot(kSun.xz,normalize(vec2(-d.z,d.x))), kSun.y, mu);
  bool highCloud = abs(flank) < .49 && d.y < .63 && kLight > .035;
  vec3 shade = mix(vec3(.017,.022,.066), mix(vec3(.155,.101,.216), vec3(.22,.36,.64), kLight),kDusk);
  float width = 1. / float(kSteps);
  float jitter = hash22(floor(gl_FragCoord.xy)).x * .018;
  vec3 light = vec3(0.);
  float visibility = 1.;
  for (int i=0; i<10; ++i) {
    if (i >= kSteps || visibility < .02) break;
    float level = (float(i) + .49 + jitter) * width;
    vec3 p = base + level * stepRay;
    float profile = .112 * pow(abs(level * 2. - .88), 2.);
    float n = field(p) - profile - .58 + kMist * .076 - .048 * kNight - .042 * kLight;
    n+=.04*(volume(14.*p)-.5);
    vec3 q = vec3(flank,(d.y - .052) / height, (level - .5) * .49);
    float stack = highCloud ? cumulus(q) - .14 * (1. - kLight) : -.2;
    bool tower = stack > n && stack > -.02;
    if (tower) n = stack * 2.3;
    if (n < -.026) continue;
    float density = smoothstep(-.026, .135, n);
    float lit = tower ? clamp(.39 + 7. * (stack - cumulus(q + towardSun * .082)), .0, 1.)
      : clamp(.44 + 4. * (n - (field(p + kSun * .37) - .583)), .0, 1.);
    float brushed = .66 * smoothstep(.25,.34,lit) + .34 * smoothstep(.68,.75,lit);
    lit = mix(lit, brushed, .54 * kAnime);
    float sunlit = tower ? (.045 + .84 * smoothstep(.07,.38,q.y)) : .095 + .84 * level;
    vec3 color = mix(shade, rim, sunlit * lit);
    color+=vec3(.76,.32,.14)*kDusk*(1.-kLight)*smoothstep(.29,.77,lit)*(1.-density)*.69;
    color += rim * (1. - density) * (.11 + 1.85 * forwardScatter) * (.85 + .52 * kAnime)
      * (tower ? smoothstep(.11,.38,q.y) : 1.);
    float alpha = 1. - exp(-density * width * 7.);
    light += visibility * color * alpha;
    visibility *= 1. - alpha;
  }
  float cloudAmount = smoothstep(.012,.11,y) * (1. - .42 * pow(max(mu,0.),140.));
  return mix(sky, light + sky * visibility, cloudAmount);
}

vec3 meteor(vec3 d) {
  float id=floor((kTime+4.)/14.);
  float phase=mod(kTime+4.,14.);
  if(phase>1.45||d.y<.08)return vec3(0.);
  vec2 salt=hash22(vec2(id,14.18));
  float angle=(salt.x-.5)*2.24;
  vec2 q=vec2(dot(d.xz,vec2(cos(angle),sin(angle))),d.y);
  float h=.52+.19*salt.y;
  vec2 delta=q-vec2(-.26+phase*.48,h-phase*.22);
  float crossD=abs(dot(delta,vec2(.417,.909)));
  float along=-dot(delta,vec2(.909,-.417));
  float streak=(1.-smoothstep(.0,.28,along))*smoothstep(-.003,0.,along)*exp(-crossD*465.);
  return vec3(.57,.89,1.7)*(streak+3.4*exp(-length(delta)*216.))*smoothstep(0.,.24,phase)*(1.-smoothstep(.77,1.41,phase));
}
void main() {
  vec3 d = normalize(skyRay);
  float mu = clamp(dot(d,kSun), -1., 1.);
  vec3 sky = scattering(d, mu);
  if (d.y > .03 && kNight > .22) {
    vec3 nebula = d * 8.1 + 3.;
    float dust = smoothstep(.4, .79, field(nebula));
    float lane=dot(d,normalize(vec3(.59,.76,.31)))+.085*(dust-.5);
    float band=exp(-9.*abs(lane));
    float cloudsA=smoothstep(.36,.68,field(nebula*3.6));
    float rift=1.-.79*exp(-44.*abs(lane+.034*cloudsA-.04*dust));
    vec3 galaxy=mix(vec3(.061,.143,.32),vec3(.34,.13,.261),cloudsA)*band*rift*(.26+dust*1.34);
    sky += (stars(d) + galaxy + stars(normalize(d+vec3(.24,.15,.094)))*band+meteor(d)) *
      smoothstep(.22,.91,kNight) * smoothstep(.03,.31,d.y);
  }
  float radius = length(d - kSun);
  float sunDisc = (1. - smoothstep(.012,.014,radius)) * kSolar;
  float moonDisc = (1. - smoothstep(.019,.021,radius)) * (1. - kDusk);
  sky += vec3(19.,14.5,8.) * sunDisc;
  sky += vec3(1.1,1.55,2.4) * moonDisc * (.68 + .42 * field(d * 140.));
  sky += vec3(.21,.35,.61) * exp(-radius * 16.) * (1. - kDusk);
  sky = clouds(sky,d,mu);
  // A thin, wind-sheared vapour trail crosses the summer sky.
  float planePos=mod(kTime*.0084+1.51,4.6)-2.;
  float trail=planePos-d.z;
  float dy=d.y-.435-.148*d.z-.01*sin(1.1*d.z+.013*kTime);
  float spread=.00125+.014*max(0.,trail);
  float contrail=exp(-abs(dy)/spread)*(1.-smoothstep(.0,.94,trail))*smoothstep(0.,.009,trail);
  sky+=vec3(1.,.93,.84)*contrail*kLight*.72*smoothstep(.35,.68,d.x);
  float overcast=min(1., kRain+(.28+.42*kLight)*kSnow);
  if(overcast>.001){
    vec3 p=d*2.8/(.14+max(.0,d.y))+vec3(-.056*kTime,14.,.013*kTime);
    float low=field(p)+.12*(field(4.3*p)-.5);
    float folds=smoothstep(.26,.76,low);
    vec3 lid=kFog*mix(vec3(.29,.37,.54),vec3(1.12,1.23,1.35),folds);
    lid=mix(kFog,lid,smoothstep(.0,.42,d.y));
    lid+=kFog*pow(max(mu,0.),7.)*(.73-.51*folds);
    sky=mix(sky,lid,overcast);
  }
  sky = mix(sky, kFog, (.25 + .58 * exp(-5. * max(0.,d.y))) * kMist);
  sky = mix(sky, kFog * .42, 1. - smoothstep(-.32,.0,d.y));
  gl_FragColor = vec4(sky,1.);
}`

export function makeSky(field: FieldUniforms) {
  return new ShaderMaterial({
    name: 'KazeSky',
    vertexShader, fragmentShader, side: BackSide, depthWrite: false,
    uniforms: {
      ...field, kNoise: new Uniform(noiseVolume()), kSteps: new Uniform(8),
      kLight: new Uniform(1), kDusk: new Uniform(1), kSolar: new Uniform(1),
    },
  })
}
