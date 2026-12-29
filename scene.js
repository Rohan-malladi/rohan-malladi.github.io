// The 3D stage behind the page. If anything here fails, the page still works and shows plain screenshots.
import * as T from 'three';
import {brushed,grain,smudge,studio,makeFx,mark} from './fx.js';
const QR='11111110111001001011101111111,10000010100000100100101000001,10111010011001111011001011101,10111010111011011101001011101,10111010000001111001001011101,10000010010001100111101000001,11111110101010101010101111111,00000000111010011101000000000,10110111000011101100001001011,11100001011001001111101110001,01110011000110101110110100110,00110000100111001010011010001,01100110000001110100100001100,01011000100011101000001000111,01110110110110100011101000111,00010001010010101001111110010,11001011101101010011100011010,01010101011011111000000101110,10011010000100011010101110100,00110001111000100110001110100,01101111011110111110111111100,00000000110110001110100011111,11111110101110000111101011010,10000010101111100000100011000,10111010011000010100111110111,10111010111100111001010111001,10111010110111100010100100101,10000010011010110010110101010,11111110100001100011111000010'.split(',');
const root=document.documentElement,canvas=document.getElementById('stage'),secs=[...document.querySelectorAll('.ch')],links=[...document.querySelectorAll('nav div a')];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,{PI,sin,cos,min,max,abs}=Math;
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),ease=(v,a=0,b=1)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;

const gl=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
gl.toneMapping=T.CustomToneMapping;gl.setClearColor('#e6b794');
const full=min(2,max(1.5,devicePixelRatio));let dpr=full;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,60);
scene.fog=new T.Fog('#e6b794',11,22);

// The metal and glass look real because of the studio picture they reflect.
scene.environment=studio(gl);
const key=new T.DirectionalLight('#fff0e2',1.5);key.position.set(-5.2,8.2,7.4);
const rim=new T.PointLight('#ff7a55',80,20,2),rim2=new T.PointLight('#ff7a55',50,20,2);scene.add(key,rim,rim2);

const rr=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,PI/2,PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,PI,1.5*PI);return s};
const slab=(w,h,d,r,b,mat)=>{const tiny=max(w,h)<.3,g=new T.ExtrudeGeometry(rr(w-2*b,h-2*b,max(.001,r-b)),{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:tiny?1:3,curveSegments:tiny?3:14});g.translate(0,0,-(d-2*b)/2);return new T.Mesh(g,mat)};
const sheet=(w,h,r,mat)=>{const g=new T.ShapeGeometry(rr(w,h,r),20),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return new T.Mesh(g,mat)};
const P=o=>new T.MeshPhysicalMaterial(o);
const metal=(color,roughness=.3)=>P({color,metalness:1,roughness,normalMap:brushed,normalScale:new T.Vector2(.05,.05),roughnessMap:smudge,clearcoat:.4,clearcoatRoughness:.12});
const own=(t,n)=>{const c=t.clone();c.repeat.setScalar(n);c.needsUpdate=true;return c};
const glassy=[],lit=tex=>new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false}),
 // the picture melts into the black frame over one pixel along an exact rounded rectangle, so its border is never jagged. b is width, height, corner
 sharp=(p,b)=>{p.uniforms.mark=mark;p.fragmentShader='uniform float mark;\n'+p.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
  {vec2 q=abs(vMapUv-.5)*vec2(${b[0].toFixed(4)},${b[1].toFixed(4)})-vec2(${(b[0]/2-b[2]).toFixed(4)},${(b[1]/2-b[2]).toFixed(4)});float d=length(max(q,0.))+min(max(q.x,q.y),0.)-${b[2].toFixed(4)},w=max(fwidth(d),1e-5),k=clamp(-d/w-.5,0.,1.);gl_FragColor=vec4(gl_FragColor.rgb*k,mix(1.,mark,k));}`)};   // see mark in fx.js
const glare=()=>{const m=new T.MeshPhysicalMaterial({color:'#000',roughness:.06,clearcoat:1,clearcoatRoughness:.03,envMap:scene.environment,envMapIntensity:.05,transparent:true,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,depthWrite:false,fog:false});glassy.push(m);return m};
const paint=(w,h,cpu=false)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=gl.capabilities.getMaxAnisotropy();return{c,x:c.getContext('2d',{willReadFrequently:cpu}),t,w,h}};
const load=n=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src='assets/'+n+'.webp'});

// ---------- phone ----------
// the phone's screens are loaded onto the graphics chip once and slid there; redrawing them every frame made scrolling stutter
const swipe={b:{value:null},s:{value:0}},phoneMat=lit(null);phoneMat.onBeforeCompile=p=>{p.uniforms.mapB=swipe.b;p.uniforms.swipe=swipe.s;p.fragmentShader='uniform sampler2D mapB;uniform float swipe;\n'+p.fragmentShader.replace('#include <map_fragment>','float sx=vMapUv.x+swipe;diffuseColor*=mix(texture2D(map,vec2(sx,vMapUv.y),-.5),texture2D(mapB,vec2(sx-1.,vMapUv.y),-.5),step(1.,sx));');sharp(p,[1.49,3.37,.19])};
const PW=1.62,PH=3.5,phone=new T.Group(),scr=paint(736,1622);phoneMat.map=swipe.b.value=scr.t;
{const body=slab(PW,PH,.17,.25,.035,metal('#a68f80',.26));
 const glass=sheet(PW-.045,PH-.045,.23,new T.MeshPhysicalMaterial({color:'#050406',roughness:.3,envMapIntensity:.15,specularIntensity:.3}));glass.position.z=.0865;
 const s=sheet(PW-.13,PH-.13,.19,phoneMat);s.position.z=.0885;const isle=sheet(.409,.114,.056,new T.MeshBasicMaterial({color:'#000',toneMapped:false,fog:false}));isle.position.set(0,1.572,.0893);phone.add(isle);const gs=sheet(PW-.13,PH-.13,.19,glare());gs.position.z=.0905;phone.add(gs);
 const back=sheet(PW-.05,PH-.05,.23,P({color:'#641a19',roughness:.46,metalness:.55,normalMap:own(grain,5),normalScale:new T.Vector2(.35,.35),clearcoat:1,clearcoatRoughness:.07}));back.rotation.y=PI;back.position.z=-.0868;
 phone.add(body,glass,s,back);
 const bump=slab(.78,.84,.06,.2,.02,new T.MeshPhysicalMaterial({color:'#4a1413',roughness:.25,metalness:.5,clearcoat:1}));bump.position.set(.34,1.22,-.105);phone.add(bump);
 for(const[x,y]of[[.17,1.41],[.17,1.03],[.52,1.22]]){const ring=new T.Mesh(new T.CylinderGeometry(.15,.155,.07,40),metal('#b59c8b',.2)),eye=new T.Mesh(new T.CylinderGeometry(.115,.115,.075,40),new T.MeshPhysicalMaterial({color:'#04050a',roughness:.03,clearcoat:1}));ring.rotation.x=eye.rotation.x=PI/2;ring.position.set(x,y,-.155);eye.position.set(x,y,-.158);phone.add(ring,eye)}
 const led=new T.Mesh(new T.CylinderGeometry(.045,.045,.02,24),new T.MeshStandardMaterial({color:'#000',emissive:'#ffe9d6',emissiveIntensity:9,toneMapped:false}));led.rotation.x=PI/2;led.position.set(.55,1.53,-.142);phone.add(led);
 for(const[y,h,x]of[[.55,.46,1],[.75,.26,-1],[.4,.26,-1]]){const k=slab(.03,h,.06,.014,.006,metal('#a68f80',.3));k.position.set(x*(PW/2+.004),y,0);phone.add(k)}}
// two app screens that lift out of the phone
// each gets a slim dark frame with a smooth outline
const framed=p=>{p.fragmentShader=p.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
 {vec2 q=abs(vMapUv-.5)*vec2(1.36,2.82)-vec2(.53,1.26);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.15,w=max(fwidth(d),1e-5);gl_FragColor.rgb*=clamp(-(d+.034)/w,0.,1.);gl_FragColor.a*=clamp(-d/w,0.,1.);}`)};
const cards=[];for(let i=0;i<2;i++){const p=paint(736,1526),m=sheet(1.36,2.82,.15,new T.MeshBasicMaterial({map:p.t,transparent:true,toneMapped:false}));m.material.onBeforeCompile=framed;m.userData=p;phone.add(m);cards.push(m)}

// ---------- laptop ----------
const keyPx=(c,r)=>[((c-6.5)*.236/3.4+.5)*1360,((-.83+r*.234+.36)/1.22+.5)*488];
const wellGlow=()=>{const p=paint(1360,488),x=p.x;x.fillStyle='#000';x.fillRect(0,0,1360,488);for(let r=0;r<5;r++)for(let c=0;c<14;c++){const[a,b]=keyPx(c,r),g=x.createRadialGradient(a,b,20,a,b,72);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(a-72,b-72,144,144)}return p.t};
const letters=()=>{const p=paint(1360,488),x=p.x;x.fillStyle='#000';x.fillRect(0,0,1360,488);x.fillStyle='#fff';x.font='600 25px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';
 [['esc',...'1234567890-=','del'],['tab',...'QWERTYUIOP[]','\\'],['caps',...'ASDFGHJKL;\'','','ret'],['shift',...'ZXCVBNM,./','','','shift'],['fn','ctrl','alt','cmd','','','','','','cmd','alt','<','v','>']].forEach((row,r)=>row.forEach((k,c)=>{const[a,b]=keyPx(c,r);x.font=(k.length>1?'500 17':'600 27')+'px Arial,sans-serif';x.fillText(k,a,b)}));p.t.colorSpace='';return p.t};
const LW=3.9,LD=2.66,lap=new T.Group(),lid=new T.Group(),cscr=paint(1280,830,true),lapMat=lit(cscr.t);
// the laptop cross-fades between two pages, like the slideshow on the hospital's own site
const fade={b:{value:cscr.t},s:{value:0}};lapMat.onBeforeCompile=p=>{p.uniforms.mapC=fade.b;p.uniforms.fade=fade.s;p.fragmentShader='uniform sampler2D mapC;uniform float fade;\n'+p.fragmentShader.replace('#include <map_fragment>','diffuseColor*=mix(texture2D(map,vMapUv,-.5),texture2D(mapC,vMapUv,-.5),fade);');sharp(p,[3.7,3.7*830/1280,.07])};
{const alu=metal('#b8a698',.34),base=slab(LW,LD,.11,.16,.03,alu);base.rotation.x=-PI/2;lap.add(base);
 const well=sheet(LW-.5,1.22,.05,P({color:'#0b0b0d',roughness:.7,emissive:'#ff4a35',emissiveIntensity:3.2,emissiveMap:wellGlow(),toneMapped:false}));well.rotation.x=-PI/2;well.position.set(0,.0562,-.36);lap.add(well);
 const keys=new T.InstancedMesh(slab(.205,.165,.03,.03,.008,new T.MeshStandardMaterial({color:'#1b1b1f',roughness:.5})).geometry,P({color:'#1c1c20',roughness:.55,normalMap:own(grain,6),normalScale:new T.Vector2(.3,.3),clearcoat:.25,clearcoatRoughness:.4}),66),o=new T.Object3D();let n=0;
 for(let r=0;r<5;r++)for(let c=0;c<14;c++){if(r==4&&c>4&&c<9)continue;o.position.set((c-6.5)*.236,.07,-.83+r*.234);o.rotation.x=-PI/2;o.updateMatrix();keys.setMatrixAt(n++,o.matrix)}keys.count=n;lap.add(keys);
 const space=slab(.9,.165,.03,.03,.008,keys.material);space.rotation.x=-PI/2;space.position.set(0,.07,.106);lap.add(space);
 const abc=sheet(LW-.5,1.22,.05,new T.MeshStandardMaterial({color:'#000',emissive:'#ffd3b5',emissiveIntensity:2.2,alphaMap:letters(),transparent:true,depthWrite:false,toneMapped:false}));abc.rotation.x=-PI/2;abc.position.set(0,.0868,-.36);lap.add(abc);
 const pad=sheet(1.32,.82,.06,metal('#cdbcae',.42));pad.rotation.x=-PI/2;pad.position.set(0,.0565,.77);lap.add(pad);
 const shell=slab(LW,LD,.06,.16,.022,alu);shell.position.set(0,LD/2,0);
 const bez=sheet(LW-.05,LD-.05,.14,new T.MeshPhysicalMaterial({color:'#050406',roughness:.35,envMapIntensity:.12,specularIntensity:.3}));bez.position.set(0,LD/2,.0312);
 const s=sheet(LW-.2,(LW-.2)*830/1280,.07,lapMat);s.position.set(0,LD/2+.01,.0326);const gs=sheet(LW-.2,(LW-.2)*830/1280,.07,glare());gs.position.set(0,LD/2+.01,.0345);lid.add(gs);
 lid.add(shell,bez,s);lid.position.set(0,.075,-LD/2+.04);lap.add(lid)}

// ---------- QR label: every dark square is a block that flies into place ----------
const label=new T.Group(),N=QR.length,U=2.5/N,bits=[];
QR.forEach((r,y)=>[...r].forEach((b,x)=>{if(b=='1')bits.push([(x-N/2+.5)*U,(N/2-y-.5)*U,Math.random(),Math.random()*6.28,Math.random()])}));
const plate=slab(2.5+8*U,2.5+8*U,.12,.16,.03,P({color:'#fffdfa',roughness:.55,fog:false,emissive:'#fff3ea',emissiveIntensity:.42,normalMap:own(grain,1.4),normalScale:new T.Vector2(.18,.18),clearcoat:.8,clearcoatRoughness:.1}));
const cubes=new T.InstancedMesh(new T.BoxGeometry(U*1.01,U*1.01,.08),P({color:'#160303',roughness:.95,fog:false,envMapIntensity:.04,specularIntensity:.08,emissive:'#ff3524',emissiveIntensity:0}),bits.length);cubes.frustumCulled=false;label.add(plate,cubes);
const dummy=new T.Object3D();let lastQ=-1;
const build=q=>{if(abs(q-lastQ)<.0005)return;lastQ=q;bits.forEach(([x,y,a,b,c],i)=>{const t=ease(q,a*.45,a*.45+.45),f=1-t;dummy.position.set(x+cos(b)*f*4.5,y+sin(b)*f*3.2,.09+f*(2+c*3));dummy.rotation.set(f*b*2,f*b*3,0);dummy.scale.setScalar(ease(q,a*.3,a*.3+.18)||.0001);dummy.updateMatrix();cubes.setMatrixAt(i,dummy.matrix)});cubes.instanceMatrix.needsUpdate=true;cubes.material.emissiveIntensity=sin(PI*clamp(q*1.28))*4};

// ---------- atmosphere ----------
const soft=paint(64,64);{const g=soft.x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');soft.x.fillStyle=g;soft.x.fillRect(0,0,64,64)}
const EN=innerWidth<861?90:150,ep=new Float32Array(EN*3),es=new Float32Array(EN*3);
for(let i=0;i<EN;i++){ep.set([(Math.random()-.5)*15,Math.random()*10,Math.random()*-3-2.6],i*3);const big=Math.random()<.07;es.set([big?.3+Math.random()*.45:.025+Math.random()**3*.11,.12+Math.random()*.5,Math.random()*6.28],i*3)}
const eg=new T.BufferGeometry();eg.setAttribute('position',new T.BufferAttribute(ep,3));eg.setAttribute('s',new T.BufferAttribute(es,3));
const ember=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.NormalBlending,uniforms:{t:{value:0},px:{value:1},amp:{value:1},lin:{value:1}},
 vertexShader:`attribute vec3 s;uniform float t,px;varying float a;varying float big;void main(){vec3 p=position;p.y=mod(p.y+t*s.y,10.)-5.;p.x+=sin(t*.6*s.y+s.z)*.5;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=s.x*px/-v.z;big=step(.2,s.x);a=(.55+.45*sin(t*(1.5+s.y*4.)+s.z))*smoothstep(5.,3.4,abs(p.y));}`,
 fragmentShader:`uniform float amp,lin;varying float a,big;void main(){float d=length(gl_PointCoord-.5)*2.;float g=mix(pow(max(0.,1.-d),2.),smoothstep(1.,.2,d)*.16,big);vec3 c=mix(vec3(.70,.27,.23),vec3(.56,.17,.16),pow(max(0.,1.-d),2.)*(1.-big));gl_FragColor=vec4(mix(c,pow(c,vec3(2.2)),lin),clamp(g*a*amp*1.05,0.,1.));}`});
const dust=new T.Points(eg,ember);dust.frustumCulled=false;

const glow=new T.Mesh(new T.PlaneGeometry(13,9),new T.MeshBasicMaterial({map:soft.t,transparent:true,opacity:.5,depthWrite:false,toneMapped:false,fog:false}));glow.position.z=-5;
scene.add(phone,lap,label,dust,glow);
for(const g of[phone,lap,label])g.traverse(m=>{if(m.isMesh&&m.material.isMeshStandardMaterial&&!m.material.transparent)m.castShadow=m.receiveShadow=true});
const LB=[LW*1.03,LD*1.03,.1],fx=makeFx({gl,scene,cam,key,hide:[dust,glow],small:innerWidth<861,movers:[{o:phone,box:[PW*1.04,PH*1.03,.24]},{o:lap,box:[LW*1.03,.14,LD*1.03]},{o:lid,box:LB,at:[0,LD/2,0]},{o:label,box:[2.5+9*U,2.5+9*U,.24]}]});

// ---------- what the screens show ----------
let app={};
const shots={},shot=n=>{const p=paint(736,1622),{x,w,h}=p,top=h-1526,im=app[n];x.fillStyle=im.bar;x.fillRect(0,0,w,top+2);x.drawImage(im.im,0,top,w,1526);x.fillStyle=im.ink;x.font='600 34px Archivo,sans-serif';x.textAlign='center';x.fillText('9:41',120,65);gl.initTexture(p.t);return shots[n]=p.t};
const drawPhone=(a,b,t)=>{phoneMat.map=shots[a];swipe.b.value=shots[b];swipe.s.value=t};
const code=['def average(marks):','    total = 0','    for i in range(1, len(marks)):','        total += marks[i]','    return total / len(marks)','','print(average([80, 90, 100]))'],good='    for i in range(len(marks)):';
const drawCode=q=>{const{x,t}=cscr,w=1280,h=830,chars=code.join('\n').length,shown=~~(chars*clamp(q/.34)),bug=q>.42,fix=q>.7;
 x.fillStyle='#0d1014';x.fillRect(0,0,w,h);x.fillStyle='#171b21';x.fillRect(0,0,w,64);x.fillStyle='#aab3bd';x.font='500 25px Archivo,sans-serif';x.textAlign='left';x.fillText('average.py',36,41);
 let left=shown;x.font='30px Consolas,ui-monospace,monospace';
 code.forEach((l,i)=>{const y=130+i*56;if(i==2&&bug){x.fillStyle=fix?'#12402f':'#5a1720';x.fillRect(0,y-39,w,56)}x.fillStyle='#4f5963';x.fillText(i+1,36,y);const s=(i==2&&fix?good:l).slice(0,fix||bug?99:max(0,left));left-=l.length+1;x.fillStyle=/^(def|print|    return)/.test(l)?'#8ec7ff':'#e8edf2';x.fillText(s,100,y)});
 x.fillStyle='#171b21';x.fillRect(0,560,w,h-560);x.fillStyle=fix?'#6fe0ad':bug?'#ff8d88':'#7d8791';x.font='600 30px Archivo,sans-serif';
 x.fillText(fix?'Prints 90.0':bug?'Prints 63.33, expected 90':'Running…',36,626);x.fillStyle='#d5dbe1';x.font='28px Archivo,sans-serif';
 if(fix)x.fillText('Fixed. Every mark is counted now.',36,678);else if(bug){x.fillText('The loop starts at 1, so it skips the first mark.',36,678);x.fillText('Lists start at 0.',36,718)}t.needsUpdate=true};
let lapState='';const showLap=(mode,q)=>{const k=mode+(mode=='code'?~~(q*60):'');if(k==lapState)return;lapState=k;if(mode=='code'){lapMat.map=fade.b.value=cscr.t;fade.s.value=0;drawCode(q)}else hospShow(0)};
// the same six slides in the same order: 5 seconds each, with a 0.9 second fade
const pages=[],SLIDES=6,hosp={i:0,was:0,t:.9};
const addPage=im=>{const w=innerWidth<861?1280:1980,p=paint(w,Math.round(w*1425/2200));p.x.imageSmoothingQuality='high';p.x.drawImage(im,0,0,p.w,p.h);gl.initTexture(p.t);pages.push(p.t)};
const hospShow=dt=>{hosp.t+=dt;if(hosp.t>=5&&pages.length>1){hosp.was=hosp.i;hosp.i=(hosp.i+1)%pages.length;hosp.t=0}lapMat.map=pages[hosp.was];fade.b.value=pages[hosp.i];fade.s.value=ease(hosp.t,0,.9)};
let cur='home',nxt='',slide=0;const want=n=>{if(nxt||n==cur)return;if(calm){cur=n;drawPhone(cur,cur,0);return}nxt=n;slide=0};

// ---------- choreography: [x,y,z, turnX,turnY,turnZ, size] for each chapter, wide and tall screens ----------
const wide={
 phone:[[3.05,.42,1.4,.02,-.3,.04,.76],[2.05,.3,1,.03,-.3,.02,.9],[-10,1.5,-3,0,1.5,.3,1],[-10,-7,-4,0,3,0,1],[10,7,-4,0,-2,0,1],[11,-1,-6,0,-1,0,1],[12,-1,-7,0,-1,0,1]],
 lap:[[1.6,-.3,-.5,.18,-.26,0,.86],[11,-1.6,-4,.2,-1.2,0,.9],[-2.3,-.85,.3,.24,.42,0,.95],[-11,-3,-3,.2,1.4,0,.9],[-2.3,-.85,.4,.2,.3,0,.95],[-12,-2,-6,.2,1,0,.9],[-13,-2,-7,.2,1,0,.9]],
 label:[[11,-6,-6,0,2,0,.6],[11,-5,-6,.4,2,0,.6],[10,-4,-5,.4,1.6,0,.6],[2.15,.3,0,0,-.5,0,.88],[11,4,-4,-.4,-1.6,.3,.6],[8,5,-6,0,-2,0,.6],[8,5,-6,0,-2,0,.6]]};
// phones: each device sits in the empty space (.gap) of its section and scrolls with it, so it never meets the text
// section: [left/right of centre (share of the width), depth, turnX, turnY, turnZ, share of the space's height, share of the width]
const tall={phone:{0:[.27,.5,.02,-.4,.05,.86,1],1:[0,0,.03,-.3,.02,.96,1]},lap:{0:[-.1,0,.2,.28,0,.92,.7],2:[0,0,.2,.26,0,.96,.88],4:[0,0,.18,.2,0,.96,.88]},label:{3:[0,0,.02,-.32,0,.9,.8]}};
const real={phone:[1.75,3.65],lap:[4.5,3.3,1.3],label:[3.05,3.25]},dock={phone:{g:0,k:0,p:0},lap:{g:0,k:0,p:0},label:{g:3,k:0,p:0}};let gaps=[],best={i:0,v:0,y:0},codeT=0,codeHold=0;
const seat=(o,n,dt)=>{const H=canvas.clientHeight||innerHeight,zz=cam.position.z,ppw=H/(2*zz*Math.tan(PI*16/180)),d=dock[n];
 const see=Object.keys(tall[n]).map(i=>{const g=gaps[i];if(!g)return{i:+i,v:0,y:0,h:1};const y=g[0]-scrollY,v=clamp((min(y+g[1],innerHeight-66)-max(y,60))/g[1]);return{i:+i,v,y:y+g[1]/2,h:g[1],p:clamp((innerHeight*.86-y)/max(1,innerHeight*.86-72))}});
 const top=see.reduce((a,b)=>b.v>a.v?b:a),go=top.v>0&&top.i!=d.g;let m=see.find(e=>e.i==d.g);
 const to=go?0:ease(m.v,.04,.45);d.k=calm?1:mix(d.k,to,1-Math.exp(-dt*(go?22:11)));if(go&&(d.k<.04||calm)){d.g=top.i;m=top}
 d.p=m.p;const[x,z,rx,ry,rz,fh,fw]=tall[n][d.g],near=(zz-z)/zz,k=min(m.h*fh/real[n][1],innerWidth*fw/real[n][0])/ppw*near;
 o.position.set(x*innerWidth/ppw*near,(H/2-m.y)/ppw*near-(real[n][2]||0)*k,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(max(.001,k*d.k));o.visible=d.k>.01;if(m.v>best.v)best=m;return ppw};
const tones=['#a23a35','#9c3531','#a23a35','#a5403a','#9a3330','#d08a68','#c26b52'].map(c=>new T.Color(c));
const floors=[-1.16,-1.5,-1.4,-1.35,-1.4,-1.6,-1.6],floorOn=[.38,1,.7,1,.7,0,0],sparkOn=[1,1,1,1,1,.4,.3],beamOn=[1,1,1,1,1,.35,.55];
let pose=wide,tops=[],hs=[],goal=0,pos=0;
let sized='';const size=()=>{const w=innerWidth,h=canvas.clientHeight||innerHeight;if(sized!=w+'x'+h){sized=w+'x'+h;gl.setPixelRatio(dpr);gl.setSize(w,h,false);fx.size()}cam.aspect=w/h;pose=w<=860?tall:wide;
 // keep the same width of stage visible on narrower desktop windows
 cam.position.z=pose==wide?10.4*max(1,1.6/cam.aspect):10.4*max(1,.5/cam.aspect);scene.fog.near=cam.position.z+1.2;scene.fog.far=cam.position.z+12;cam.updateProjectionMatrix();tops=secs.map(s=>s.getBoundingClientRect().top+scrollY);hs=secs.map(s=>s.offsetHeight);gaps=secs.map(s=>{const g=s.querySelector('.gap');return g&&g.offsetHeight?[g.getBoundingClientRect().top+scrollY,g.offsetHeight]:null});read()};
const read=()=>{const y=scrollY,H=innerHeight;let i=0;while(i<6&&y>=tops[i+1]-1)i++;goal=i+clamp((y-tops[i])/max(1,hs[i]),0,.9999);if(y+H>=root.scrollHeight-2)goal=6.4;
 const at=goal>=6?6:y+H*.4>=tops[i+1]?i+1:i;links.forEach((a,k)=>{a.classList.toggle('now',k+1==at)})};
const place=(o,list,i,f)=>{const a=list[i],b=list[min(6,i+1)],v=a.map((n,k)=>mix(n,b[k],f));o.position.set(v[0],v[1],v[2]+sin(f*PI)*-.8);o.rotation.set(v[3],v[4],v[5]);o.scale.setScalar(v[6])};

let mx=0,my=0,cx=0,cy=0,spin=0,sv=0,drag=0,px=0,intro=calm?1:0,time=0,last=0,slow=0,frames=0;
addEventListener('pointermove',e=>{if(e.pointerType!='mouse')return;mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;if(drag){sv=(e.clientX-px)*.012;spin+=sv;px=e.clientX}},{passive:true});
addEventListener('pointerdown',e=>{if(e.pointerType=='mouse'&&e.button==0&&!e.target.closest('a,button,p,h1,h2,h3,li,b')){drag=1;px=e.clientX;e.preventDefault()}});
for(const n of['pointerup','pointercancel','blur'])addEventListener(n,()=>drag=0);
addEventListener('scroll',()=>{read();if(calm)draw(0)},{passive:true});addEventListener('resize',()=>{size();if(calm)draw(0)});

function draw(dt){
 pos=calm?goal:mix(pos,goal,1-Math.exp(-dt*6));cx=mix(cx,mx,1-Math.exp(-dt*5));cy=mix(cy,my,1-Math.exp(-dt*5));
 const i=min(6,~~pos),q=pos-i,left=i==5?(1-q)*hs[5]/innerHeight:0,f=i==5?ease(left,1.8,1.05):ease(q,.66,1),on=n=>i==n?1-f:i==n-1?f:0,run=n=>i==n?clamp(q/.66):i>n?1:0;
 const T1=pose==tall,b=sin(time*.9)*(T1?.025:.05),c=sin(time*.7+1.5)*(T1?.02:.04),up=(1-ease(intro,.15,1))*(T1?.12:1);
 if(T1){best={i:0,v:0,y:0};seat(phone,'phone',dt);seat(lap,'lap',dt);seat(label,'label',dt)}else{place(phone,pose.phone,i,f);place(lap,pose.lap,i,f);place(label,pose.label,i,f);phone.visible=lap.visible=true}
 const pg=dock.phone,lg=dock.lap;
 phone.position.y+=b-(T1?0:up*3.4);lap.position.y+=c-up*.7;
 // the closing devices scroll up with the contact section, so they never sit behind its text
 if(left&&!T1){const d=left*2*cam.position.z*Math.tan(PI*16/180);phone.position.y-=d;lap.position.y-=d}
 phone.rotation.y+=up*(T1?pg.g?0:-20:-2.6);
 ember.uniforms.t.value=time;ember.uniforms.px.value=gl.domElement.height*1.75;ember.uniforms.amp.value=ease(intro,.3,1)*(i==5?.55:1);
 // hero to ZenWe: one full turn, showing the back; then the screens lift out
 const z=T1?0:run(1);if(!drag){spin+=sv;sv*=.93;spin=mix(spin,0,1-Math.exp(-dt*1.1))}
 phone.rotation.y+=(T1?(pg.g==1?ease(pg.p,.1,.85):1):i==0?f:1)*PI*2+z*.55+spin;
 const open=T1?(pg.g==1?ease(pg.p,.6,.98):0):i==1?ease(q,.22,.5)*(1-ease(q,.7,.92)):0;
 cards.forEach((m,k)=>{const t=open;m.visible=t>.002;m.material.opacity=clamp(t*2.2);const small=pose==tall?.72:1;m.position.set([-1.42,1.42][k]*t*small,[.14,-.14][k]*t,.1-.42*t);m.rotation.y=[.22,-.1][k]*t;m.scale.setScalar(mix(1,.86,t))});
 want(T1?(pg.g==0?['home','places','dish']:['menu','search','dish'])[~~(time/3.2)%3]:i==0&&q<.5?['home','places','dish'][~~(time/3.2)%3]:i==1?(z<.4?'menu':z<.75?'search':'dish'):'home');
 if(nxt){slide+=dt/.55;const s=clamp(slide);drawPhone(cur,nxt,1-(1-s)**3);if(s>=1){cur=nxt;nxt=''}}
 // laptop lid: opens in the intro, shuts on the way out, opens again for the hospital
 const lidOpen=T1?(lg.g==0?ease(intro,.1,.75):lg.g==2?ease(lg.p,.25,.85):1):i==0?ease(intro,.1,.75)*(1-f):i==1?0:i==2?ease(q,.02,.34):1;lid.rotation.x=mix(PI/2-.01,-.3,lidOpen);
 {const code=T1?lg.g==4:i==4||(i==3&&f>.02);if(T1){if(!code)codeT=codeHold=0;else if(lg.p>.7||codeT>.05){const hold=codeT>=.52&&codeT<.56&&root.dataset.stop=='5'&&(codeHold+=dt)<7;if(!hold)codeT=min(1,codeT+dt/(root.dataset.stop=='6'&&codeT<.62?2.2:9))}}showLap(code?'code':'hosp',T1?(calm?1:codeT):run(4));if(!code&&!calm&&intro>.75)hospShow(dt)}
 if(!T1)lap.rotation.y+=(i==2?(q-.3)*-.35:i==4?(q-.3)*-.3:0);
 build(T1?(calm?1:ease(dock.label.p,.3,.95)):i==3?ease(q,.0,.5):i<3?0:1);if(!T1)label.visible=i==3||(i==2&&f>0)||(i==4&&q<.05);if(i==3&&!T1)label.rotation.y+=ease(q,.1,.55)*.5*(1-f);
 // light follows the project; reflections sweep across the metal
 const tone=rim.color.copy(tones[i]).lerp(tones[min(6,i+1)],f);rim2.color.copy(tone);glow.material.color.copy(tone);
 const side=mix([2.4,2,-2,2,-2,0,.3][i],[2,-2,2,-2,0,.3,.3][i],f)*(pose==tall?.1:1);rim.position.set(side+3.2,1.6,-2.4);rim2.position.set(side-3,-1.4,-2);glow.position.x=side*1.35;{const H=canvas.clientHeight||innerHeight;glow.material.opacity=T1?.5*best.v:.92;glow.position.y=T1?(best.v?(H/2-best.y)/(H/(2*cam.position.z*Math.tan(PI*16/180))):glow.position.y):0}
 scene.environmentRotation.y=time*.09+pos*.9;for(const m of glassy)m.envMapRotation.y=scene.environmentRotation.y;const lum=(.6+.4*ease(intro,0,.7))*(i==5?1-.55*on(5):1);scene.environmentIntensity=.95*lum;key.intensity=1.5*lum;
 dust.rotation.y=sin(pos*.5)*.35;
 cam.position.x=cx*.45;cam.position.y=-cy*.28;cam.lookAt(0,0,0);
 const to=a=>mix(a[i],a[min(6,i+1)],f);fx.focus.set(side*1.1,glow.position.y,0);fx.floorY=to(floors);fx.floor=pose==tall?0:to(floorOn)*(1-.75*sin(f*PI))*ease(intro,.5,1);fx.beams=to(beamOn)*ease(intro,.2,1)*(T1?.6:1);fx.sparks=ease(intro,.3,1)*to(sparkOn);
 fx.wind=mix(fx.wind,clamp((goal-pos)*1.6,-1.6,1.6),.2);const hh=cam.position.z*Math.tan(PI*16/180);fx.pointer.set(cx*hh*cam.aspect,-cy*hh,0);ember.uniforms.lin.value=fx.level?1:0;fx.render(dt,time)}

const tick=now=>{const raw=(now-last)/1000||0,dt=min(.05,raw);last=now;time+=dt;intro=min(1,intro+dt/2.3);draw(dt);
 // on slower machines drop the resolution instead of the smoothness
 if(raw<.25&&++frames>40){slow=mix(slow,raw,.05);const cut=slow>.021&&dpr>1.25?1.25:slow>.034&&dpr>1&&!fx.fine?1:0;if(slow>.03&&fx.fine&&dpr<=1.25){fx.coarse();frames=0;slow=0}else if(cut){dpr=max(cut,dpr*.88);frames=0;slow=0;gl.setPixelRatio(dpr);gl.setSize(innerWidth,canvas.clientHeight,false);fx.size()}else if(slow>.034&&fx.level>0){fx.level--;frames=0;slow=0}}requestAnimationFrame(tick)};

const names=['home','places','menu','search','dish','local','ride'];
Promise.all([...names.map(n=>load('zenwe-'+n)),load('hospital-1'),document.fonts?.ready]).then(all=>{
 const s=document.createElement('canvas');s.width=s.height=1;const g=s.getContext('2d',{willReadFrequently:true});
 names.forEach((n,k)=>{g.drawImage(all[k],250,3,20,3,0,0,1,1);const[r,gg,b]=g.getImageData(0,0,1,1).data;app[n]={im:all[k],bar:`rgb(${r},${gg},${b})`,ink:r+gg+b>420?'#111':'#fff'}});addPage(all[7]);
 ['places','ride'].forEach((n,k)=>{const p=cards[k].userData;p.x.drawImage(app[n].im,0,0,736,1526);p.t.needsUpdate=true});
 ['home','places','menu','search','dish'].forEach(shot);drawPhone('home','home',0);root.classList.add('gl');
 if(location.hash)document.querySelector(location.hash)?.scrollIntoView({behavior:'instant'});
 size();pos=goal;new ResizeObserver(()=>size()).observe(document.querySelector('main'));
 if(calm)draw(0);else requestAnimationFrame(t=>{last=t;tick(t)});
 // the other slides arrive one at a time after the page is up, so the first view isn't held back
 if(!calm)(async()=>{for(let n=2;n<=SLIDES;n++){await new Promise(r=>setTimeout(r,450));try{addPage(await load('hospital-'+n))}catch{}}})()
}).catch(e=>{root.classList.remove('gl');console.error('3D stage off:',e)});
