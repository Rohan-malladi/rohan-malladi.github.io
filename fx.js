// Surface textures, studio light, floor reflections, sparks, light beams, glow and motion blur for scene.js.
import * as T from 'three';
const {min,max,abs,exp,random}=Math,ss=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

// Neutral tones, but very bright highlights stay above 1 so the glow can find them (HDR)
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping( vec3 color ){float p=max(color.r,max(color.g,color.b));return NeutralToneMapping(color)*(1.+min(1.2,max(0.,p-4.)*.16));}');

// ---------- surface textures, made here so there is nothing to download ----------
const S=256,wrap=i=>(i+S)%S;
const blurred=(h,rx,ry)=>{for(const[r,dx,dy]of[[rx,1,0],[ry,0,1]]){if(!r)continue;const o=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){let a=0;for(let k=-r;k<=r;k++)a+=h[wrap(y+k*dy)*S+wrap(x+k*dx)];o[y*S+x]=a/(2*r+1)}h=o}return h};
const noise=()=>Float32Array.from({length:S*S},random),level=h=>{let a=1e9,b=-1e9;for(const v of h){a=min(a,v);b=max(b,v)}return h.map(v=>(v-a)/(b-a))};
const tex=(data,rep)=>{const t=new T.DataTexture(data,S,S);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.repeat.setScalar(rep);t.needsUpdate=true;return t};
const normals=(h,k,rep)=>{const d=new Uint8Array(S*S*4);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const nx=(h[y*S+wrap(x-1)]-h[y*S+wrap(x+1)])*k,ny=(h[wrap(y-1)*S+x]-h[wrap(y+1)*S+x])*k,l=Math.hypot(nx,ny,1);d.set([(nx/l*.5+.5)*255,(ny/l*.5+.5)*255,(1/l*.5+.5)*255,255],(y*S+x)*4)}return tex(d,rep)};
const grey=(h,a,b,rep)=>{const d=new Uint8Array(S*S*4);h.forEach((v,i)=>{const g=(a+(b-a)*v)*255;d.set([g,g,g,255],i*4)});return tex(d,rep)};
export const brushed=normals(level(blurred(noise(),24,0)),1.6,1.1),grain=normals(level(blurred(noise(),1,1)),1.5,2.2),ripple=normals(level(blurred(blurred(noise(),9,9),9,9)),9,1),smudge=grey(level(blurred(blurred(noise(),12,12),10,10)),.9,1,.45);

// ---------- image-based lighting: an HDR picture of a photo studio lights every surface ----------
export const studio=gl=>{const W=512,H=256,d=new Float32Array(W*H*4),v=(x,y,z)=>new T.Vector3(x,y,z),up=v(0,1,0);
 const boxes=[[2,9,-7,2,3,9,'#ffffff'],[1,9,7,1,2,12,'#fff3ec'],[9,2,0,8,1,7,'#ffffff'],[6,.6,1,-6,4,1.4,'#ffdcc4'],[3,5,4,3,-7,7,'#fff0e4'],[1.2,6,-4,1,-7,8,'#ffd9c0']].map(([w,h,x,y,z,p,c])=>{const n=v(x,y,z),L=n.length();n.divideScalar(L);const r=v().crossVectors(abs(n.y)>.95?v(0,0,1):up,n).normalize();return{w:w/2,h:h/2,L,n,r,u:v().crossVectors(n,r),c:new T.Color(c).multiplyScalar(p)}});
 const q=v();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const th=(1-(y+.5)/H)*Math.PI,ph=((x+.5)/W-.5)*2*Math.PI;q.set(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));
  const g=ss(-1,1,q.y);let r=.075+.17*g,gg=.052+.12*g,b=.044+.095*g;
  for(const k of boxes){const c=q.dot(k.n);if(c<.05)continue;const t=k.L/c,a=ss(k.w*1.12,k.w*.86,abs(q.dot(k.r)*t))*ss(k.h*1.12,k.h*.86,abs(q.dot(k.u)*t));r+=k.c.r*a;gg+=k.c.g*a;b+=k.c.b*a}
  d.set([r,gg,b,1],(y*W+x)*4)}
 const e=new T.DataTexture(d,W,H,T.RGBAFormat,T.FloatType);e.mapping=T.EquirectangularReflectionMapping;e.needsUpdate=true;const p=new T.PMREMGenerator(gl),out=p.fromEquirectangular(e).texture;p.dispose();e.dispose();return out};

// The main picture's alpha is a label, not transparency: 0 = app screen (keep sharp), 1 = device, 3 = background.
// They are in this order so that a smoothed edge, which averages two labels, still lands between its two neighbours.
export const mark={value:0};
const keep=m=>Object.assign(m,{blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
// ---------- everything drawn after the scene ----------
const quad=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3))),flat=new T.Scene(),fcam=new T.Camera();quad.frustumCulled=false;flat.add(quad);
const pass=(frag,uniforms,o={})=>new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 uv0;\n'+frag,...o});
const U=v=>({value:v});

export const makeFx=({gl,scene,cam,key,movers,hide,small})=>{
 const has=n=>gl.extensions.has(n),hdr=has('EXT_color_buffer_float')||has('EXT_color_buffer_half_float'),float=has('EXT_color_buffer_float');
 const rt=(o={})=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false,...o});
 const lit=t=>{t.isXRRenderTarget=true;t.texture.colorSpace=T.LinearSRGBColorSpace;return t};   // three.js then applies tone mapping per material, which keeps the app screens' colours exact
 const main=lit(rt({depthBuffer:true,samples:4})),   // 4 samples a pixel: smooth outlines on the devices
  mirror=lit(rt({depthBuffer:true})),speed=rt({depthBuffer:true}),beam=rt(),glows=[0,1,2,3].map(()=>rt());
 const draw=(m,t,add)=>{quad.material=m;gl.autoClear=!add;gl.setRenderTarget(t);gl.render(flat,fcam);gl.autoClear=true};
 const api={level:hdr?2:0,floor:0,floorY:-1.2,focus:new T.Vector3(),beams:1,glow:2.1,wind:0,pointer:new T.Vector3(99,0,0)};

 // ----- shadows -----
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.shadowMap.autoUpdate=false;key.castShadow=true;key.shadow.mapSize.setScalar(1024);Object.assign(key.shadow.camera,{left:-6.5,right:6.5,top:6.5,bottom:-6.5,near:1,far:24});key.shadow.bias=-.0006;key.shadow.normalBias=.025;key.shadow.radius=3;

 // ----- floor: a soft-edged mirror (planar reflection + alpha map + normal map) and the shadows that fall on it -----
 const ac=document.createElement('canvas');ac.width=ac.height=128;{const x=ac.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.6,'#eee');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,128)}
 const alpha=new T.CanvasTexture(ac),mcam=cam.clone(),tm=new T.Matrix4(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const glass=new T.Mesh(new T.PlaneGeometry(15,13),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tM:U(mirror.texture),tN:U(ripple),alphaMap:U(alpha),tm:U(tm),amt:U(0),lin:U(1)},
  vertexShader:'varying vec3 w;varying vec2 u0;void main(){u0=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform sampler2D tM,tN,alphaMap;uniform mat4 tm;uniform float amt;varying vec3 w;varying vec2 u0;
   void main(){vec4 q=tm*vec4(w,1.);vec3 n=texture2D(tN,w.xz*.16).xyz*2.-1.;vec2 u=q.xy/q.w+n.xy*.007;float r=.0015+.006*smoothstep(-1.,4.5,w.z);vec4 c=texture2D(tM,u)*.28;
   c+=(texture2D(tM,u+vec2(r,0.))+texture2D(tM,u-vec2(r,0.))+texture2D(tM,u+vec2(0.,r*1.6))+texture2D(tM,u-vec2(0.,r*1.6)))*.18;
   gl_FragColor=vec4(min(c.rgb/max(c.a,.02),vec3(1.)),c.a*texture2D(alphaMap,u0).g*min(1.,smoothstep(7.,1.5,w.z)*1.25)*amt);}`}));
 const shade=new T.Mesh(glass.geometry,new T.ShadowMaterial({color:'#4a120c',opacity:.2,depthWrite:false}));shade.receiveShadow=true;
 for(const m of[shade,glass]){m.rotation.x=-Math.PI/2;m.renderOrder=m==glass?2:1;m.visible=false;scene.add(m)}keep(glass.material);keep(shade.material);hide.forEach(o=>keep(o.material));hide=[...hide,glass,shade];

 // ----- sparks: their positions live on the graphics chip and are moved there every frame -----
 let sparks=null,seedT,simA,simB,sim;const PN=small?36:64;
 if(float&&hdr){const o={type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter};simA=rt(o);simB=rt(o);simA.setSize(PN,PN);simB.setSize(PN,PN);
  const s=new Float32Array(PN*PN*4);for(let i=0;i<PN*PN;i++)s.set([(random()+random()-1)*6,(random()-.5)*7,(random()-.5)*6,random()],i*4);seedT=new T.DataTexture(s,PN,PN,T.RGBAFormat,T.FloatType);seedT.needsUpdate=true;
  sim=pass(`uniform sampler2D tP,tS;uniform float dt,t,wind;uniform vec3 focus,ptr;
   void main(){vec4 p=texture2D(tP,uv0),s=texture2D(tS,uv0);vec3 q=p.xyz*.55;
    vec3 v=vec3(sin(q.z*1.3+t*.21)+cos(q.y*1.7-t*.13),sin(q.x*1.5+t*.17)+cos(q.z*1.1),sin(q.y*1.2-t*.19)+cos(q.x*1.6+t*.11))*.2;v.y+=.1+s.w*.12+wind*(.5+s.w);
    vec3 d=p.xyz-ptr;float r=dot(d.xy,d.xy);v.xy+=normalize(d.xy+1e-4)*exp(-r*2.2)*2.4;p.xyz+=v*dt;p.w+=dt*(.06+s.w*.09);
    if(p.w>1.||abs(p.y)>5.){p.w=fract(p.w);p.xyz=focus+vec3(fract(s.xyz*7.31+p.xyz*3.17+t)-.5)*vec3(7.,6.,5.)-vec3(0.,0.,1.6);}gl_FragColor=p;}`,{tP:U(null),tS:U(seedT),dt:U(0),t:U(0),wind:U(0),focus:U(api.focus),ptr:U(api.pointer)});
  draw(pass('uniform sampler2D tS;void main(){gl_FragColor=texture2D(tS,uv0);}',{tS:U(seedT)}),simA);
  const g=new T.BufferGeometry(),id=new Float32Array(PN*PN*3);for(let i=0;i<PN*PN;i++)id.set([(i%PN+.5)/PN,(~~(i/PN)+.5)/PN,random()],i*3);g.setAttribute('position',new T.BufferAttribute(id,3));
  sparks=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tP:U(null),px:U(1),amp:U(1),focus:U(api.focus)},
   vertexShader:'uniform sampler2D tP;uniform float px;uniform vec3 focus;varying float a,h;void main(){vec4 p=texture2D(tP,position.xy);vec4 v=viewMatrix*vec4(p.xyz,1.);gl_Position=projectionMatrix*v;h=step(.975,position.z);gl_PointSize=(mix(.012,.034,position.z*position.z)+h*.03)*px/-v.z;a=smoothstep(0.,.15,p.w)*smoothstep(1.,.7,p.w)*mix(.05,1.,smoothstep(3.3,1.9,abs(p.x-focus.x)))*smoothstep(-1.4,-2.2,p.z);}',
   fragmentShader:'uniform float amp;varying float a,h;void main(){float d=length(gl_PointCoord-.5)*2.,g=smoothstep(1.,.25,d);gl_FragColor=vec4(mix(vec3(.27,.028,.027),vec3(4.6,.62,.5),h),g*a*amp*mix(.55,.95,h));}'}));
  sparks.frustumCulled=false;keep(sparks.material);scene.add(sparks);hide.push(sparks)}

 // ----- how fast each device moves on screen, and how far away it is -----
 const ghosts=new T.Scene();for(const m of movers){m.g=new T.Mesh(new T.BoxGeometry(...m.box),new T.ShaderMaterial({side:2,toneMapped:false,uniforms:{was:U(new T.Matrix4()),k:U(0)},
  vertexShader:'uniform mat4 was;varying vec4 a,b;void main(){a=projectionMatrix*modelViewMatrix*vec4(position,1.);b=was*vec4(position,1.);gl_Position=a;}',
  fragmentShader:'uniform float k;varying vec4 a,b;void main(){vec2 v=(a.xy/a.w-b.xy/b.w)*.5*k;v*=min(1.,.045/max(1e-5,length(v)));gl_FragColor=vec4(v,1./a.w,1.);}'}));
  if(m.at)m.g.geometry.translate(...m.at);m.g.matrixAutoUpdate=false;m.g.frustumCulled=false;ghosts.add(m.g)}

 // ----- volumetric light: walks through the air in front of each pixel and asks the shadow map whether light reaches it -----
 const beams=pass(`#include <packing>
  uniform sampler2D tD;uniform mat4 ivp,sm;uniform vec3 eye,focus;uniform float t,amt;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  void main(){vec4 q=ivp*vec4(uv0*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-eye);float near=(eye.z-3.6)/-d.z,far=(eye.z+4.6)/-d.z;
   float st=max(0.,far-near)/16.,s=near+st*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),a=0.;
   for(int i=0;i<16;i++){vec3 p=eye+d*s;s+=st;vec4 l=sm*vec4(p,1.);vec3 f=(p-focus)*vec3(.42,.36,.3);float open=l.z<unpackRGBAToDepth(texture2D(tD,l.xy))+.004?1.:0.;
    a+=open*smoothstep(.42,.62,n2(vec2(dot(p.xy,vec2(.845,.535))*1.25+7.,p.z*.12+t*.07)))*exp(-dot(f,f));}
   gl_FragColor=vec4(a/16.*st*6.2*amt);}`,{tD:U(null),ivp:U(new T.Matrix4()),sm:U(key.shadow.matrix),eye:U(new T.Vector3()),focus:U(api.focus),t:U(0),amt:U(1)});

 // ----- HDR bloom: only light brighter than white glows -----
 const px=U(new T.Vector2()),src=U(null);
 const bright=pass('uniform sampler2D tS;uniform vec2 px;vec3 f(vec2 o){vec3 c=min(texture2D(tS,uv0+o*px).rgb,vec3(6.));float m=max(c.r,max(c.g,c.b));return c*max(0.,m-1.02)/max(m,1e-4);}void main(){gl_FragColor=vec4((f(vec2(-1))+f(vec2(1,-1))+f(vec2(-1,1))+f(vec2(1)))*.25,1.);}',{tS:U(main.texture),px});
 const down=pass('uniform sampler2D tS;uniform vec2 px;void main(){gl_FragColor=(texture2D(tS,uv0+vec2(-1)*px)+texture2D(tS,uv0+vec2(1,-1)*px)+texture2D(tS,uv0+vec2(-1,1)*px)+texture2D(tS,uv0+px))*.25;}',{tS:src,px});
 const upw=pass('uniform sampler2D tS;uniform vec2 px;void main(){vec4 c=texture2D(tS,uv0)*4.;for(int i=0;i<4;i++){vec2 a=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1),b=i==0?vec2(1):i==1?vec2(-1):i==2?vec2(1,-1):vec2(-1,1);c+=texture2D(tS,uv0+a*px)*2.+texture2D(tS,uv0+b*px);}gl_FragColor=vec4(c.rgb/16.,1.);}',{tS:src,px},{blending:T.AdditiveBlending,transparent:true});

 // ----- final picture: motion blur, beams and glow. On a white page light cannot get brighter, so the glow tints instead -----
 const last=pass(`uniform sampler2D tS,tB,tV,tG;uniform vec2 px;uniform float glow,soft;
  vec2 far(vec2 a,vec2 b){return dot(b,b)>dot(a,a)?b:a;}
  float lum(vec3 c){return sqrt(dot(min(c,vec3(1.)),vec3(.299,.587,.114)));}
  // smooths the edges of the devices. The app screens carry alpha 0, so their text is never softened
  vec3 smoothed(){vec4 o=texture2D(tS,uv0);if(soft<.5||o.a<.5)return o.rgb;vec3 nw=texture2D(tS,uv0+vec2(-1,-1)*px).rgb,ne=texture2D(tS,uv0+vec2(1,-1)*px).rgb,sw=texture2D(tS,uv0+vec2(-1,1)*px).rgb,se=texture2D(tS,uv0+px).rgb;
   float a=lum(nw),b=lum(ne),c=lum(sw),d=lum(se),m=lum(o.rgb),lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));if(hi-lo<max(.03,hi*.09))return o.rgb;
   vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=max((a+b+c+d)*.03,.008);g=clamp(g/(min(abs(g.x),abs(g.y))+k),vec2(-8.),vec2(8.))*px;
   vec3 A=.5*(texture2D(tS,uv0-g/6.).rgb+texture2D(tS,uv0+g/6.).rgb),B=A*.5+.25*(texture2D(tS,uv0-g*.5).rgb+texture2D(tS,uv0+g*.5).rgb);float l=lum(B);return l<lo||l>hi?A:B;}
  void main(){vec2 r=px*7.,v=texture2D(tG,uv0).rg;v=far(v,texture2D(tG,uv0+r).rg);v=far(v,texture2D(tG,uv0-r).rg);v=far(v,texture2D(tG,uv0+vec2(r.x,-r.y)).rg);v=far(v,texture2D(tG,uv0+vec2(-r.x,r.y)).rg);
   vec3 c=vec3(0.);float len=length(v/px);if(len>2.5){v*=1.-2.5/len;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;for(int i=0;i<10;i++)c+=min(texture2D(tS,uv0+v*((float(i)+.5+j)/10.-.5)).rgb,vec3(1.6));c/=10.;}else c=smoothed();
   c=min(c,vec3(1.));float s=0.;for(int i=0;i<4;i++){float a=texture2D(tS,uv0+px*vec2(i<2?-.5:.5,i==0||i==2?-.5:.5)).a;s+=a<1.?mix(.012,.03,max(a,0.)):mix(.03,1.,min(1.,(a-1.)*.5));}
   c+=(vec3(1.,.93,.84)-c)*clamp(texture2D(tV,uv0).r,0.,.8)*s*.25;
   vec3 b=texture2D(tB,uv0).rgb;float k=max(b.r,max(b.g,b.b));if(k>1e-4){float sat=1.-min(b.r,min(b.g,b.b))/k;c=mix(c,b/k*mix(1.,.6,sat),1.-exp(-k*glow));}
   c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));
   gl_FragColor=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.);}`,{tS:U(main.texture),tB:U(glows[0].texture),tV:U(beam.texture),tG:U(speed.texture),px:U(new T.Vector2()),glow:U(1),soft:U(0)});
 // for slower machines: the lighter smoothing done in the final picture
 api.fine=true;api.coarse=()=>{api.fine=false;main.samples=0;main.dispose();last.uniforms.soft.value=1};

 const vp=new T.Matrix4(),mvp=new T.Matrix4(),clear=new T.Color(),none=new T.Color(0);
 api.size=()=>{const w=gl.domElement.width,h=gl.domElement.height,s=(t,k)=>t.setSize(max(1,~~(w/k)),max(1,~~(h/k)));s(main,1);s(mirror,2.4);s(speed,4);s(beam,4);glows.forEach((t,i)=>s(t,4<<i));last.uniforms.px.value.set(1/w,1/h)};
 api.render=(dt,time)=>{
  cam.updateMatrixWorld();scene.updateMatrixWorld();gl.shadowMap.needsUpdate=true;const post=api.level>0,rich=api.level>1;
  if(sparks){sparks.visible=post;if(post&&dt){const u=sim.uniforms;u.tP.value=simA.texture;u.dt.value=dt;u.t.value=time;u.wind.value=api.wind;draw(sim,simB);[simA,simB]=[simB,simA]}sparks.material.uniforms.tP.value=simA.texture;sparks.material.uniforms.px.value=gl.domElement.height*1.75;sparks.material.uniforms.amp.value=api.sparks??1}
  const f=api.floor>.01;shade.visible=f;shade.position.y=glass.position.y=api.floorY;shade.position.x=glass.position.x=api.focus.x;glass.position.y+=.002;shade.material.opacity=.24*api.floor;glass.visible=false;
  if(f&&rich){const y=api.floorY,was=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);mcam.copy(cam,false);mcam.up.set(0,-1,0);mcam.position.set(cam.position.x,2*y-cam.position.y,cam.position.z);mcam.lookAt(0,2*y,0);mcam.updateMatrixWorld();
   gl.getClearColor(clear);gl.setClearColor(clear,0);mark.value=1;gl.setRenderTarget(mirror);gl.render(scene,mcam);mark.value=0;gl.setClearColor(clear,1);hide.forEach((o,i)=>o.visible=was[i]);
   tm.copy(bias).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);glass.visible=true;glass.material.uniforms.amt.value=api.floor}
  if(!post){mark.value=1;gl.setRenderTarget(null);gl.render(scene,cam);return}
  mark.value=0;gl.getClearColor(clear);gl.setClearColor(none.copy(clear).multiplyScalar(1/3),3);gl.setRenderTarget(main);gl.render(scene,cam);gl.setClearColor(clear,1);
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  for(const m of movers){m.g.matrix.copy(m.o.matrixWorld);m.g.visible=m.o.visible;mvp.multiplyMatrices(vp,m.o.matrixWorld);const u=m.g.material.uniforms;u.k.value=dt&&m.was?min(2,1/60/dt)*1.15:0;u.was.value.copy(m.was||mvp);(m.was??=new T.Matrix4()).copy(mvp)}
  gl.getClearColor(clear);gl.setClearColor(none.set(0),0);gl.setRenderTarget(speed);gl.render(ghosts,cam);
  if(rich&&api.beams>.01&&key.shadow.map){const u=beams.uniforms;u.tD.value=key.shadow.map.texture;u.ivp.value.copy(vp).invert();u.eye.value.copy(cam.position);u.t.value=time;u.amt.value=api.beams*(small?.6:1);draw(beams,beam)}else{gl.setRenderTarget(beam);gl.clear()}
  px.value.set(1/main.width,1/main.height);draw(bright,glows[0]);for(let i=1;i<4;i++){src.value=glows[i-1].texture;px.value.set(1/glows[i-1].width,1/glows[i-1].height);draw(down,glows[i])}
  for(let i=3;i>0;i--){src.value=glows[i].texture;px.value.set(1/glows[i].width,1/glows[i].height);draw(upw,glows[i-1],true)}
  last.uniforms.glow.value=api.glow;draw(last,null);gl.setClearColor(clear,1)};
 return api};
