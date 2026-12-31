import * as T from 'three'
import type { World } from '../engine/World'
import { branch } from './grove'

const V = T.Vector3
const { sin, cos, PI, abs } = Math
const { clamp, smoothstep } = T.MathUtils
type Vertex = [number, number, number, number, number]

// Local +Z is the snout. Skin, fin rays, gill covers and eyes live in one draw.
function anatomy() {
  const positions: number[] = [], colors: number[] = [], parts: number[] = [], triangles: number[] = []
  const ivory = new T.Color(0xfff3da), tint = new T.Color()
  function patch(cols: number, rows: number, part: number, at: (u:number,v:number)=>Vertex) {
    const first = positions.length / 3
    for (let j=0; j<=rows; j++) for (let i=0; i<=cols; i++) {
      const [x,y,z,luminance,flex] = at(i/cols,j/rows)
      positions.push(x,y,z)
      colors.push(...tint.copy(ivory).multiplyScalar(luminance).toArray())
      parts.push(part,flex)
      if (i < cols && j < rows) {
        const a = first + j*(cols+1) + i, b = a + cols + 1
        triangles.push(a,a+1,b,b,a+1,b+1)
      }
    }
  }
  function detail(g: T.BufferGeometry, color: number) {
    const p = g.attributes.position, first = positions.length / 3
    tint.setHex(color)
    for(let i=0;i<p.count;i++) {
      positions.push(p.getX(i),p.getY(i),p.getZ(i))
      colors.push(tint.r,tint.g,tint.b)
      parts.push(0,0)
    }
    if (g.index) for (const i of g.index.array) triangles.push(first + i)
    else for (let i=0;i<p.count;i++) triangles.push(first+i)
    g.dispose()
  }
  // Longitudinal stations: distance, girth, height and spine lift. The
  // peduncle stays narrow even as it rises into the deeply forked tail.
  const stations = [
    [.452,.012,.009,-.024],[.442,.042,.024,-.020],[.414,.060,.047,-.009],
    [.375,.071,.063,.000],[.326,.081,.079,.008],[.287,.088,.091,.012],
    [.243,.097,.102,.016],[.188,.101,.110,.017],[.111,.099,.111,.015],
    [.026,.090,.100,.014],[-.062,.071,.081,.013],[-.126,.053,.065,.010],
    [-.196,.035,.046,.005],[-.255,.020,.034,.003],[-.305,.013,.035,.002],
    [-.321,.004,.023,.002],
  ]
  patch(24,stations.length-1,1,(u,v)=>{
    const [z,a,b,lift] = stations[Math.round(v*(stations.length-1))]
    const theta = u*2*PI
    return [a*sin(theta),lift + b*cos(theta),z,.9+.1*cos(theta),0]
  })
  const ray = (u:number,count:number)=>.82+.19*cos(2*PI*u*count)
  patch(24,5,.5,(u,v)=>{
    const lobe = u*2-1
    const length = .135+.13*abs(lobe)**1.4
    return [.005*sin(17*u)*v,.003 + lobe*(.027+.115*v),-.284-length*v,ray(u,12),0]
  })
  patch(18,4,.5,(u,v)=>{
    const lift = (1-u)*(.092+.035*sin(PI*u))+.019
    return [.004*sin(39*u)*v, lift+(.085-.048*u)*sin(PI*u)**.65*v, .131-.335*u-.065*v, ray(u,9),0]
  })
  patch(10,3,.5,(u,v)=>[0,-.047-.055*v*sin(u*PI),-.088-.089*u-.073*v,ray(u,5),0])
  for (const s of [-1,1]) {
    // Paired, cupped pectoral and pelvic fans, with separate flex weights.
    for (const [z,width,length,root] of [[.275,.126,.129,.070],[.018,.068,.08,.049]]) {
      patch(16,5,.5,(u,v)=>{
        const fan = .66+.34*sin(PI*u)
        const reach = (1-u*.35)*width*fan
        return [s*(root+v*reach),-.043-.033*v+.017*sin(v*PI),z-.086*u-v*length*(.4+.83*u),
          ray(u,8),v*s]
      })
    }
    detail(branch([new V(s*.048,-.026,.428),new V(s*.076,-.047,.431),
      new V(s*.083,-.064,.407)],.004,.0014,6,5),0xffbca0)
    detail(branch([new V(s*.044,.084,.322),new V(s*.088,.020,.291),
      new V(s*.080,-.026,.279)],.001,.0025,8,5),0xb38869)
    const spot = (x:number,y:number,z:number,r:number,color:number)=>{
      detail(new T.SphereGeometry(r,10,7).translate(s*x,y,z),color)
    }
    spot(.064,.027,.379,.016,0xe6a14d)
    spot(.070,.032,.383,.0127,0x131629)
    spot(.074,.040,.386,.0038,0xf5faff)
  }
  detail(new T.TorusGeometry(.018,.004,5,17).scale(1.23,.6,.94).translate(0,-.023,.449),0xffac8d)
  detail(new T.CircleGeometry(.018,16).scale(1.2,.62,1).translate(0,-.023,.451),0x843e40)
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('fishPart',new T.Float32BufferAttribute(parts,2))
  g.setIndex(triangles)
  g.computeVertexNormals()
  return g
}

// A travelling wave grows from the relatively stiff head to the caudal fin.
// Apply its analytic derivative to the normals, keeping the highlights attached.
function lacquer() {
  const m = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.39})
  const light = new T.Uniform(0)
  m.onBeforeCompile = shader=>{
    shader.uniforms.koiNight = light
    shader.vertexShader = /* glsl */ `
      attribute vec2 fishPart, fishState;
      varying vec3 rest;
      varying vec2 marking;
    ` + shader.vertexShader.replace('#include <beginnormal_vertex>', /* glsl */ `
      #include <beginnormal_vertex>
      rest = position;
      marking = vec2(fishPart.x, fishState.y);
      float t = fishState.x + 6.4 * position.z;
      float bend = max(.0,.327 - position.z);
      float slope = .162 * bend * (6.4 * bend * cos(t) - 2. * sin(t));
      objectNormal.z -= slope * objectNormal.x;
    `).replace('#include <begin_vertex>', /* glsl */ `
      #include <begin_vertex>
      transformed.x += .162 * bend * bend * sin(t);
      transformed.y += abs(fishPart.y) * .032 * sin(.65 * fishState.x + fishPart.y * .64);
      transformed.z += abs(fishPart.y) * .017 * cos(.65 * fishState.x);
    `)
    shader.fragmentShader = /* glsl */ `
      varying vec3 rest;
      varying vec2 marking;
      uniform float koiNight;
    ` + shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `
      #include <color_fragment>
      if (marking.x > .9) {
        float seed = marking.y;
        float scales = sin(rest.z * 245. + 1.55 * sin(rest.x * 295.)) * cos(rest.x * 157.);
        float glaze = sin(rest.z * 26. + seed) + .52 * cos(rest.x * 37. + 3. * seed)
          + .22 * sin(rest.z * 61. + rest.x * 51. + seed) + .14 * scales;
        float crown = 1. - smoothstep(.039,.071,length(vec2(rest.x,rest.z-.34)));
        float pattern = mix(smoothstep(.03,.39,glaze),crown,smoothstep(.22,.30,rest.z));
        pattern *= smoothstep(-.046,.017,rest.y);
        vec3 vermilion = vec3(1.14,.036+.035*sin(seed),.017);
        diffuseColor.rgb = mix(diffuseColor.rgb,vermilion,pattern) * (1. + scales*.054);
      }
    `).replace('#include <emissivemap_fragment>', /* glsl */ `
      #include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.,.84,.66) * (.038 + .39 * koiNight);
    `)
  }
  return {m,light}
}

export function koi(w: World, x: number, y: number, z: number, radius: number) {
  const count = clamp(Math.round(radius*1.3),3,8)
  const body = anatomy()
  const state = new T.InstancedBufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
  body.setAttribute('fishState',state)
  const {m,light} = lacquer()
  const school = new T.InstancedMesh(body,m,count)
  school.position.set(x,y,z)
  school.name = '紅白 · 錦鯉'
  school.receiveShadow = true
  school.instanceMatrix.setUsage(T.DynamicDrawUsage)
  school.boundingSphere = new T.Sphere(new V(),radius+1)
  w.scene.add(school)
  const path:T.Vector3[]=[]
  // Sample across the channel to align the longer axis with the river. The
  // centre bends slightly away from the piers, leaving clearance for lane changes.
  const r=radius*2.1
  const alongX = w.height(x-r,z)+w.height(x+r,z) < w.height(x,z-r)+w.height(x,z+r)
  const side = Math.sign(alongX ? x : z) || 1
  for(let i=0;i<10;i++) {
    const a=side*i*PI/5
    const u=radius*(.57*cos(a)+side*.145), v=radius*(.48*sin(a)+.082*sin(2*a))
    path.push(new V(alongX?u:v,-.26-w.rng()*.11,alongX?v:u))
  }
  const route = new T.CatmullRomCurve3(path,true,'centripetal')
  const length = route.getLength()
  const offset = w.rng()
  const fish = Array.from({length:count},(_,i)=>{
    const seed = w.rng()*PI*2
    const scale = Math.min(1,radius*.37)*(.62+w.rng()*.28)
    const lane = (i%2===0?1:-1)*(.037+w.rng()*.069)*radius
    state.setXY(i,seed,seed)
    return {seed,scale,lane,phase:seed,distance:(offset+i/count+w.rng()*.33/count)%1,lastRing:-6}
  })
  const pose = new T.Object3D(), p=new V(), ahead=new V(), behind=new V()
  let interest=0
  const move=(time:number,dt:number)=>{
    light.value=w.night
    const range=Math.hypot(w.player.x-x,w.player.z-z)
    school.visible=range<60
    if(!school.visible)return
    const nearby=1-smoothstep(range,radius,radius+3.5)
    const mood=nearby*(w.running?-1:w.crouch?1:.3)
    interest=T.MathUtils.damp(interest,mood,1.32,dt)
    for(let i=0;i<count;i++) {
      const f=fish[i]
      const speed=.355+.077*sin(time*.72+f.seed)-.093*interest
      f.distance=(f.distance+speed*dt/length)%1
      f.phase=(f.phase+dt*(2.82+speed*8.2))%(PI*4)
      route.getPointAt(f.distance,p)
      route.getPointAt((f.distance+.012)%1,ahead)
      route.getPointAt((f.distance+.988)%1,behind)
      const yaw=Math.atan2(ahead.x-behind.x,ahead.z-behind.z)
      const lane=f.lane+.037*sin(time*.7+f.seed)
      p.x+=lane*cos(yaw)
      p.z-=lane*sin(yaw)
      const depthLimit=w.height(x+p.x,z+p.z)-y+.16*f.scale
      p.y=Math.min(-.175*f.scale,Math.max(depthLimit,
        p.y+.058*sin(time*.95+f.seed)+.144*interest))
      pose.position.copy(p)
      pose.rotation.set(-.047*cos(time*.95+f.seed),yaw,.081*sin(f.phase*.5),'YXZ')
      pose.scale.setScalar(f.scale)
      pose.updateMatrix()
      school.setMatrixAt(i,pose.matrix)
      state.setX(i,f.phase)
      if(p.y>-.16&&time-f.lastRing>5+f.seed*.6) {
        w.ripple(x+p.x+.28*sin(yaw),z+p.z+.28*cos(yaw))
        f.lastRing=time
      }
    }
    state.needsUpdate=school.instanceMatrix.needsUpdate=true
  }
  move(0,0)
  w.tick(move)
}
