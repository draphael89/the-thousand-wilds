import { materialId, materialProps } from './vendor/material.js'
import { MAT } from './brush.js'

// Pixelcore's response table remains independent of the semantic material IDs.
const response = {
  grass: { transl: 0.14 },
  leaf: { transl: 0.4, gloss: 0.06 },
  bark: { receive: 0.86 },
  petal: { transl: 0.53 },
  gold: { gloss: 0.7 },
  glow: { receive: 0.5 },
  moss: { transl: 0.2 },
  stone: { gloss: 0.07 },
  road: { receive: 0.96 },
  water: { receive: 0.6, gloss: 0.6, reflect: 0.68 },
  foam: { transl: 0.5 },
  silk: { transl: 0.25 },
  coat: { transl: 0.44 },
  beast: {receive:.93},
  distance:{receive:0},
  crystal: { gloss: 0.7, reflect: 0.2 },
}
export const views = [
  'final',
  'albedo',
  'normal',
  'material',
  'depth',
  'occlusion',
  'emissive',
  'light',
  'ecology',
  'chunks',
]
const vs = `#version 300 es
void main(){
  vec2 p=vec2(float((gl_VertexID << 1)&2),float(gl_VertexID&2));
  gl_Position=vec4(p*2.-1.,0.,1.);
}`
const fs = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D paint, shape, ecology, contact;
uniform vec4 props[20], lamps[144];
uniform vec2 origin;
uniform vec2 arch, sanctum;
uniform int court;
uniform float release;
uniform float time, day;
uniform int mode, count;
out vec4 frag;
float grain(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float field(vec2 p) {
  vec2 f=fract(p), i=floor(p); f=f*f*(3.-2.*f);
  return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),
             mix(grain(i+vec2(0,1)),grain(i+vec2(1,1)),f.x),f.y);
}
vec3 shade(ivec2 q){
  vec2 w=vec2(q)+origin;
  vec4 a=texelFetch(paint,q,0);
  vec4 f=texelFetch(shape,q,0);
  vec4 env=texelFetch(ecology,q,0);
  vec4 z=texelFetch(contact,q,0);
  int id=int(a.a*255.+.5);
  vec4 m=props[id];
  vec2 n=(f.rg*255.-128.)/127.;
  vec3 N=normalize(vec3(n,sqrt(max(.04,1.-dot(n,n)))));
  float cave=env.g;
  float lift=z.g;
  float ao=f.b*(1.-z.r*.46);
  float t=floor(time*9.)/9.;
  vec2 air=vec2(w.x-w.y*.32,w.y);
  // The sun breaks over a clearing. The gap stays fixed to the architecture.
  vec2 shrine=mix(arch,sanctum,cave);
  vec2 rel=w-shrine;
  float beam=rel.x-rel.y*.54-38.;
  float opening=1.-smoothstep(44.,203.,length((rel-vec2(-32.,-14.))*vec2(.8,1.15)));
  float openSky=field(air/vec2(141.,130.));
  float cloud=.32*openSky+.35*field(air/vec2(43.,32.))+.18*field(w/vec2(10.,7.))+.15*field(air/vec2(107.,49.)+13.);
  float gap=smoothstep(.29,.67,cloud-env.r*.15+lift*.19+opening*.055);
  float sun=(.37+.70*gap)*(1.-z.r*.85);

  float backdrop=smoothstep(.38,.82,env.r)*.6+.31*(1.-gap);
  if(id==2 || id==7) sun*=1.-.16*backdrop;
  if(id==1) sun*=1.10;
  if(id==8 || id==5) sun=mix(sun,.78,opening*.44);
  if(id==10) sun=(.37+.6*gap)*(1.-z.r*.67);
  vec3 ray=normalize(vec3(-.48,-.69,.56));
  float lambert=max(0.,dot(N,ray));
  float diffuse=floor(lambert*6.+.5)/6.;
  vec3 sky=mix(vec3(.32,.37,.62),vec3(.475,.598,.81),day);
  sky=mix(sky,vec3(.51,.51,.82),cave);
  vec3 key=mix(vec3(.92,.33,.12),vec3(.86,.70,.36),day);
  key=mix(key,vec3(.13,.42,.61),cave);
  float luminance=mix(.56,1.,day);
  vec3 light=sky*(.82+.16*N.z)+key*sun*luminance*
       (m.x*diffuse+m.z*(1.-diffuse)*.67);
  light*=ao;
  float spec=step(.91,dot(N,normalize(ray+vec3(0,0,1))))*m.y*sun;
  vec3 glow=vec3(0);
  for(int i=0;i<144;i++) {
    if(i>=count)break;
    vec4 lamp=lamps[i];
    vec2 v=lamp.xy-w;
    float r=length(v)/lamp.z;
    if(r>=1.)continue;
    float k=(1.-r)*(1.-r);
    vec3 col=lamp.w>0.?vec3(1.,.51,.145):vec3(.21,.86,1.);
    float fall=k*abs(lamp.w);
    light+=col*fall*(.42+.86*max(0.,dot(N,normalize(vec3(v,12.)))))*m.x;
    glow+=col*k*k*.22;
  }
  if(mode==1)return a.rgb;
  if(mode==2)return N*.5+.5;
  if(mode==3)return .55+.41*cos(float(id)*vec3(1.3,2.6,4.));
  if(mode==4)return vec3(z.g,z.b,.25+z.g*.6);
  if(mode==5)return vec3(ao*(1.-z.r*.48));
  if(mode==6)return a.rgb*f.a;
  if(mode==7)return light*.68;
  if(mode==8)return vec3(env.b,env.a,env.g+.35*env.r);
  if(mode==9&&min(mod(w.x,192.),mod(w.y,192.))<1.)return vec3(1,.22,.04);
  vec3 base=a.rgb;
  if(id==10) {
    float ripple=field(vec2(w.x*.09+sin(w.y*.09+t)*.25,(w.y-t*8.)*.48));
    float wave=field(vec2(w.x*.05,(w.y-t*12.)*.18));
    float crest=smoothstep(.777,.834,ripple*.63+wave*.37);
    base=mix(base,vec3(.04,.29,.37),z.a*m.w);
    // Long horizons of reflected sky broken into small scales of moving glints.
    float mirror=field(vec2(.026*w.x+floor(ripple*4.)*.013,w.y*.019));
    float skyHit=smoothstep(.41,.68,mirror*.61+(.57*ripple+.43*wave)*.39);
    base=mix(base,vec3(.04,.16,.32),.27*(1.-skyHit)*(1.-cave));
    base+=vec3(.055,.135,.136)*floor(skyHit*4.)*.25;
    base+=vec3(.19,.27,.225)*step(.73,ripple)*(.32+.68*skyHit);
    base+=vec3(.73,.74,.62)*crest;
    light+=vec3(.045,.124,.135);
    spec*=.06;
  }
  if(id==11){
    float spray=field(vec2(w.x*.46,(w.y-t*43.)*.14));
    base=mix(base,vec3(.76,1.,.94),.66*step(.69,spray));
    light+=vec3(.065,.15,.16);
  }
  if(id==13)light=max(light,vec3(1.,.92,.98));
  vec3 c=base*light+spec*vec3(.41,.34,.22)+glow;
  c=mix(c,base*1.4,f.a);
  // Shift the hue through the value ramp. Let cool shadows group into large masses.
  float value=dot(c,vec3(.24,.64,.12));
  float dark=1.-smoothstep(.08,.59,value);
  if(id!=13 && id!=5 && id!=6 && id!=12){
    c=mix(c,vec3(.065,.088,.185),dark*.235);
    c+=vec3(.056,.009,-.018)*smoothstep(.38,.92,value)*day*(1.-cave);
    if(id==2 || id==1 || id==7){
      float surround=1.-smoothstep(85.,196.,length(rel));
      float cool=surround*smoothstep(-2.,40.,-rel.y);
      c*=1.-cool*.25;
      c=mix(c,vec3(.034,.145,.2),cool*.23);
    }
  }
  // Humid air and two broken groups of sunlight. A single oblique field also drives pollen.
  float streak=field(vec2(beam*.07,1.65));
  float veil=field(vec2(beam*.017,3.31));
  float shaft=smoothstep(.53,.82,veil*.67+streak*.33);
  float wash=(1.-smoothstep(0.,65.,abs(beam+34.))) * opening;
  float depth=smoothstep(4.,145.,-rel.y);
  float moisture=(.46+.54*env.a)*depth*(1.-smoothstep(115.,255.,abs(rel.x)));
  vec3 airlight=mix(vec3(.51,.81,.756),vec3(.213,.307,.68),cave);
  float atmosphere=moisture*.17;
  if(id==2 && a.g>a.r*1.35){
    c+=vec3(.053,.056,.014)*smoothstep(.12,.47,value)*(1.-cave)*day;
  }
  float slit=abs(beam+49.);
  float fissure=(1.-smoothstep(0.,27.,slit))*.09 + (1.-smoothstep(9.,12.,slit))*.038
     + (1.-smoothstep(0.,4.,abs(beam+72.)))*.110;
  float shafts=(.11*shaft+.053*wash)*(.27+.73*max(opening,moisture)) + fissure*opening*(1.-cave);
  c=mix(c,airlight,atmosphere*(.48+.52*day));
  c+=mix(vec3(1.,.88,.46),vec3(.23,.56,1.),cave)*shafts*(.32+.68*day);
  c+=vec3(.056,.027,.006)*opening*day*(1.-cave)*smoothstep(.52,.87,value);
  // Roll off the sunlit tops instead of blowing out an entire leaf mass.
  if(id==8 || id==9 || id==14) c*=1.-.13*smoothstep(.43,.94,value);
  if(id==10) c*=vec3(.84,1.015,.94);
  if(id==12) c=mix(c,base*vec3(1.18,.97,.96),.4*day);
  if(id==5) c=mix(c,base*vec3(1.2,1.03,.97),.35);
  float glint=length((rel+vec2(0.,83.))*vec2(.92,1.));
  c+=vec3(1.,.55,.15)*(.42+.12*sin(t*1.8))*exp(-glint*.122)*(1.-cave);
  if(id==13&&f.b<.6)c=base*vec3(.55,.58,.78)+vec3(.12,.07,.16);
  else if(id==13)c=base*mix(vec3(.92,.9,.98),vec3(1.09,1.04,1.),day);
  c=min(c,vec3(.78))+.22*(1.-exp(-max(c-.78,vec3(0))*4.5));
  if(id==17)c=mix(base*mix(vec3(.79,.81,.95),vec3(1.02,1.,1.),day),c,.26);
  if(id==17&&f.b<.6)c=base*vec3(.68,.76,.96)+vec3(.03,.02,.09);
  if(id==19)c=base;
  if(court==1&&id!=13&&id!=17&&id!=18){
    // The light well between the aged trees casts back across the lane.
    // Keep the centre a midtone to preserve the white of a charging mask.
    float path=w.x+w.y*.53;
    float across=path-198.;
    float lintel=(1.-smoothstep(32.,159.,w.y));
    float band=(1.-smoothstep(9.,16.,abs(across)))*.41+
      (1.-smoothstep(1.,4.,abs(across+21.)))*.27+
      (1.-smoothstep(1.,7.,abs(across-33.)))*.4;
    float shafts=(.62+.38*field(vec2(path*.15+t*.04,17.)))*band;
    float margin=(1.-smoothstep(0.,133.,abs(across)))*.13;
    float mote=field(w/vec2(21.,10.));
    c*=mix(vec3(1.),vec3(.83,.91,.94),smoothstep(48.,115.,w.y));
    c+=vec3(.96,.72,.26)*lintel*(shafts+margin)*(.72+.37*mote);
    if(id==19)c=mix(c,vec3(1.,.93,.67),lintel*(.28+band)*(1.-smoothstep(9.,71.,abs(across))));
    if(id==1||id==7)c+=vec3(.033,.048,.007)*step(.62,mote);
    c+=vec3(.084,.052,.007)*release*(.41+gap);
  }
  if(court==2&&id!=13&&id!=17&&id!=18){
    float behind=1.-smoothstep(72.,182.,w.y);
    float seat=behind*(1.-smoothstep(55.,134.,abs(w.x-239.)));
    if(id==19){
      float fog=.72*smoothstep(40.,102.,w.y);
      c=mix(c,vec3(.8,.68,.805),fog);
      c*=vec3(1.,.97,1.02);
    }else if(id==8||id==9){
      c=mix(c,base*.82,.32);
      c+=vec3(.112,.062,.008)*smoothstep(301.,439.,w.x);
      c+=vec3(.078,.025,.008)*smoothstep(115.,212.,abs(w.x-240.));
    }
    c=mix(c,vec3(.162,.144,.32),seat*.51);
  }
  if(court==3&&(id==8||id==5)){
    float shine=field(vec2(w.x*.057,w.y*.27-t*.45));
    float dust=field(vec2(w.x*.16+t*.14,w.y*.32));
    float high=step(.72,dust*.48+.52*shine);
    float pool=smoothstep(101.,173.,abs(w.x-239.));
    c=mix(c,base*vec3(.74,.82,1.08),.43);
    c+=vec3(.028,.094,.115)*pool*(.36+shine*.52);
    c+=vec3(.19,.38,.37)*high*(.15+.65*pool);
    c+=vec3(.026,.015,.041)*step(.69,shine);
  }
  if(court==4&&id!=13&&id!=17&&id!=18){
    float radial=length((w-vec2(239.,12.))*vec2(.81,1.));
    float ring=exp(-abs(radial-66.)*.026);
    float rise=max(0.,release);
    if(id==19){
      c+=vec3(.17,.085,.009)*ring;
      if(release<0.){
        c=c*vec3(.82,.61,.91)+vec3(.048,.008,.076);
        c+=vec3(.18,.052,.004)*ring;
      }
      c=mix(c,vec3(1.,.84,.56),rise*(1.-smoothstep(78.,195.,radial))*.74);
    }else{
      if(id==8||id==9)c=mix(c,base*vec3(1.08,.94,1.12),.41);
      c+=vec3(.17,.078,.014)*(1.-smoothstep(67.,174.,w.y));
      c*=vec3(.97,.94,1.);
      if(release<0.)c*=vec3(.88,.73,1.);
      c+=vec3(.15,.107,.046)*rise;
    }
  }
  if(id==18)c=base;
  if(z.a>.975 && id!=13&&id!=17&&id!=18)c=mix(c,vec3(.039,.061,.129),.685);
  return floor(c*43.+.5)/43.;
}
void main(){
  ivec2 q=ivec2(gl_FragCoord.xy);
  q.y=textureSize(paint,0).y-1-q.y;
  frag=vec4(shade(q),1.);
}`

export function illuminate(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true })
  if (!gl) throw Error('The Thousand Wilds requires WebGL 2. Enable hardware acceleration and reopen this page.')
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc = (name) => gl.getUniformLocation(program, name)
  const slots = ['paint', 'shape', 'ecology', 'contact']
  slots.forEach((name, i) => {
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, canvas.width, canvas.height)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.uniform1i(loc(name), i)
  })
  const table = new Float32Array(20 * 4)
  for (const [name, id] of Object.entries(MAT)) {
    const m = materialProps(materialId(response[name]))
    table.set([m.receive, m.gloss, m.transl, m.reflect], 4 * id)
  }
  gl.uniform4fv(loc('props'), table)
  const mode = loc('mode'),
    day = loc('day'),
    time = loc('time'),
    origin = loc('origin'),
    lamps = loc('lamps'),
    count = loc('count')
  const arch = loc('arch'),
    sanctum = loc('sanctum'), court=loc('court'), release=loc('release')
  return (layers, x, y, lights, opt, places) => {
    gl.uniform1i(court,places.court||0)
    gl.uniform1f(release,places.release||0)
    gl.uniform2f(arch, places.gate.x, places.gate.y)
    gl.uniform2f(sanctum, places.grotto.x, places.grotto.y)
    layers.forEach((buf, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, buf)
    })
    gl.uniform1i(mode, views.indexOf(opt.view))
    gl.uniform1f(day, opt.day)
    gl.uniform1f(time, opt.time)
    gl.uniform2f(origin, x, y)
    gl.uniform1i(count, Math.min(144, lights.length / 4))
    if (lights.length) gl.uniform4fv(lamps, lights.slice(0, 576))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
