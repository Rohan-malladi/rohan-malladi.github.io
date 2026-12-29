// Rohan, the animated guide. He pulls each section into view and explains it out loud.
// His answers are written below. Speech in and out uses the browser's own voice features. If the 3D fails, his bar still works.
import * as T from 'three';
import clips from './voice-lines.js';
const $=s=>document.querySelector(s),root=document.documentElement;
const bar=$('#bot'),fig=$('#botfig'),line=$('#botline'),live=$('#botlive'),panel=$('#botask'),form=$('#botform'),field=$('#botq');
const bNext=$('#bnext'),bBack=$('#bback'),bPlay=$('#bplay'),bAsk=$('#bask'),bFree=$('#bfree');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
const {PI,sin,cos,min,max,abs}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),ease=(v,a=0,b=1)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;

// ---------- where he stops, and what he says there ----------
// at: how far into the section to stop
const hour=new Date().getHours(),hello=hour<5?'Hey there':hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
const stops=[
 {el:'#home',at:0,say:`${hello}, I'm Rohan! Scroll or press Next, and I'll show you what I've been building.`},
 {el:'#zenwe',at:.38,say:"Let's start with the big one! ZenWe is the campus delivery app I co-founded. We launched in December 2026, and we have 500+ users."},
 {el:'.reel',at:0,pad:58,say:"Want a peek inside the app? These are real screens, and I designed the UI/UX."},
 {el:'#hospital',at:.38,say:"Next up, a real hospital's website! I designed, built and launched it on my own. Patients use it to book their appointments."},
 {el:'#agrihope',at:.43,say:"Keep an eye on those blocks. They're building a QR code! Agri-Hope follows food from the farmer to the buyer."},
 {el:'#debugger',at:.3,say:"Uh oh, see that? The code runs, but the answer is wrong. Let's get my debugger to find the line and explain it."},
 {el:'#debugger',at:.45,say:"And it's fixed! Every mark is counted now, so the average is right. Pretty cool, right?"},
 {el:'#background',at:0,say:"Okay, a little more about me. Here's my research, my internship, my degree and my certifications."},
 {el:'.skh',at:0,pad:96,say:"And this is my toolkit! These are the languages and tools I build with."},
 {el:'#contact',at:0,say:"And that's me! Thanks for hanging out. I'm open to SDE roles, and I can join within 2 weeks. Come say hello!"},
 {el:'#foot',at:0,say:"That's everything! Send me a message, or press Start again for another look."}];
// [what the visitor asked, what he says (or a few versions to pick from), where he goes (null: stay here)]
const facts=[
 [/joke|funny|laugh/,["Okay, here's one. Why do programmers prefer dark mode? Because light attracts bugs!","Sure! There are 10 kinds of people. Those who know binary, and those who don't!"],null],
 [/how are you|how.?s it going|what.?s up|how do you do|wass?up/,["I'm doing great, thanks for asking! Want to see one of my projects?","All good here! I get to show off projects all day. What would you like to see?"],null],
 [/thank/,["Anytime! Ask me something else whenever you like.","Happy to help! There's plenty more to see."],null],
 [/\b(bye|goodbye|see you|see ya)\b/,"See you! It was great having you here. My email is right here if you want to talk.",9],
 [/are you (real|human|alive|an? ?(ai|bot|robot|human|person))|robot|chat ?bot/,"Ha, good question! I'm a cartoon guide. The real Rohan built the projects you see here. I answer from what's on this page.",null],
 [/salary|ctc|\blpa\b|expected pay|package|compensation/,"That's one for the real me! Send an email and we can talk it through.",9],
 [/why.*(hire|pick|choose|recruit)|why (should|would) (i|we)|^why you|strength/,"Because I finish what I start! I've put two products live, a campus delivery app and a hospital website. I'd love to do that with your team.",9],
 [/how many (users|orders|vendors|people|customers)|rating|downloads/,"ZenWe has 500+ users and 25 vendors so far. It's rated 4.9 on Google Play!",1],
 [/zenwe|delivery|startup|co-?found|vendor|rider/,"Good pick! ZenWe brings food, groceries and services to students. I co-founded it and designed the UI/UX. I also built the rider, partner and vendor apps.",1],
 [/hospital|appointment|doctor|patient|freelance/,"Oh, I built this one all by myself! It's the Sri Ram Hospitals website, made with React, Vite and Firebase. Patients can book, cancel or reschedule. The staff get their own dashboard too.",3],
 [/agri|farm|hackathon|sih|\bqr\b|blockchain/,"That was our Smart India Hackathon 2025 project! We placed 19th of 250 teams in the university round. Then we were selected for the national level!",4],
 [/debug|gemini|\bbugs?\b/,"You'll like this one! My AI Code Debugger runs code in four languages. It finds the bug, then explains it using the Gemini API.",5],
 [/research|traffic|paper|logistic/,"Here's my research side! I worked on traffic networks, using data from the Amaravati region. The result was a 17-hub layout, with annualized logistics costs down by 38.3%.",7],
 [/intern|edubot/,"I spent June and July 2025 as a summer intern at Edubot. I built an AI grocery store there, with voice interaction and AI agents!",7],
 [/study|studies|degree|college|university|cgpa|gpa|education|graduat/,"I'm doing my B.Tech in Computer Science at SRM University-AP. My CGPA is 7.9 up to the 6th semester. I expect to graduate in 2027!",7],
 [/certif|oracle|mongo/,"I've got two! I'm an Oracle Certified Professional for Java SE 17. I'm also a MongoDB Associate Developer.",7],
 [/skill|language|stack|tech|tool|react|python|java|know|good at/,"Here's my toolkit! I mostly build with React Native, React, Next.js and TypeScript. I use Python and Firebase a lot too.",8],
 [/contact|email|mail|hire|hiring|job|available|availab|when|linkedin|github|reach|role/,"Great, let's talk! I'm looking for SDE roles in mobile and AI-integrated development. I can join within 2 weeks. Email is the best way to reach me.",9],
 [/resume|cv\b/,"Sure thing! The download button is right here, under my name.",0],
 [/built|build|made|project|work/,"I've put two products live! One is ZenWe, a campus delivery app. The other is a hospital booking website. Let's start with ZenWe.",1],
 [/who|about|yourself|name/,"I'm Rohan, nice to meet you! I co-founded ZenWe, and I'm a final-year Computer Science student. Ask me about any of my projects.",0],
 [/hello|\bhi\b|\bhey\b|good (morning|afternoon|evening)|namaste/,["Hey, good to see you! Ask me about ZenWe, my skills or my research.","Hello hello! Want to hear about a project? Try asking about ZenWe."],null],
 [/cool|nice|awesome|great|amazing|love|wow|good/,["Thank you, that's kind! Want to see more? Press Next.","Glad you like it! There's more, just press Next."],null]];
const unsure=["Hmm, that one's not on this page, sorry! Try asking about ZenWe, my skills or my research.","You got me there! I only know what's on this page. Ask me about a project, or how to reach me."];
let lastPick='';const pickOne=a=>{if(typeof a=='string')return a;const o=a.filter(x=>x!=lastPick);return lastPick=o[~~(Math.random()*o.length)]};

let at=0,moving=null,free=calm,playing=0,playT=0,doneAt=0,lastWheel=0,typeT=0,said='',mood='wave',moodAt=performance.now();
const H=()=>innerHeight,maxY=()=>root.scrollHeight-H();
const topOf=q=>{const e=$(q);return e.getBoundingClientRect().top+scrollY};
const yOf=k=>{const s=stops[k],e=$(s.el);if(k==stops.length-1)return maxY();return clamp(topOf(s.el)+(root.classList.contains('gl')&&innerWidth>860?e.offsetHeight*s.at:0)-(s.pad||0),0,maxY())};
const roomy=()=>H()>=600;                       // very short windows keep normal scrolling so nothing is cut off
const guided=()=>!free&&!touch&&roomy();

// ---------- voice ----------
const synth=window.speechSynthesis,Rec=window.SpeechRecognition||window.webkitSpeechRecognition,bVoice=$('#bvoice'),bMic=$('#bmic');
let speaking=false,listening=false,muted=false,woke=false,after=null,utter=null;try{muted=localStorage.getItem('rohan-muted')=='1'}catch{}
// an Indian male voice first, then any Indian voice, then whatever English the device has
const voice=()=>{const v=synth.getVoices(),pick=(r,l=/./)=>v.find(x=>r.test(x.name)&&l.test(x.lang)),IN=/en[-_]IN/i;return pick(/prabhat/i,IN)||pick(/ravi|rishi/i,IN)||pick(/^(?!.*(heera|neerja|veena|isha|sangeeta|female)).*$/i,IN)||pick(/./,IN)||pick(/madhur|hemant/i,/^hi/i)||pick(/guy|andrew|ryan|david|mark|daniel|english male/i,/^en/i)||pick(/./,/^en/i)};
// his tone: young and bright, a step brighter for cheerful answers. 1 is the voice's normal pitch, 2 the highest, 0 the lowest.
// Windows' built-in voices ignore speeds under about 1.4, so they need their own numbers
const tone=(v,s)=>{const win=v&&v.localService&&/^Microsoft/.test(v.name),up=/!/.test(s);return{pitch:win?(up?1.8:1.6):(up?1.25:1.15),rate:win?1.4:1.06}};
const spoken=t=>t.replace(/ZenWe/g,'Zen We').replace(/UI\/UX/g,'U I and U X').replace(/\bSRM\b/g,'S R M').replace(/University-AP/g,'University A P').replace(/B\.Tech/g,'B Tech').replace(/CGPA/g,'C G P A').replace(/\bSDE\b/g,'S D E').replace(/\bQR\b/g,'Q R').replace(/500\+/g,'more than 500').replace(/Next\.js/g,'Next J S').replace(/Uh oh/g,'Uh-oh');
// the caption shows one sentence at a time and follows his voice. Without sound the caption moves at reading speed.
let rec=null,talking=false,quiet=0;
let words=false,wordAt=0,wordMs=200;const mouthNow=()=>{const p=(performance.now()-wordAt)/wordMs;return p<1?.3+.7*abs(sin(p*PI*max(1,Math.round(wordMs/170)))):.05};
// recorded lines (voice-lines.js) play instead of the browser's voice. w holds [letter, start in ms] for each word
const tape=new Audio(),QUIET='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';let clipT=0;const bad=new Set(),clipOf=t=>Object.hasOwn(clips,t)&&!bad.has(t)?clips[t]:null;
let run=0,running=false,idx=0,sentence='',capAt=0,gapT=0;
const parts=t=>t.replace(/([.!?])\s+/g,'$1\n').split('\n').reduce((a,s)=>{if(a.length&&a[a.length-1].length<16)a[a.length-1]+=' '+s;else a.push(s);return a},[]);
const quit=()=>{if(!rec)return;const r=rec;rec=null;listening=false;r.onend=r.onerror=r.onresult=null;try{r.abort()}catch{}};
const hush=()=>{run++;quit();running=false;after=null;utter=null;speaking=false;clearTimeout(gapT);clearInterval(clipT);if(!tape.paused)tape.pause();synth?.cancel()};
const caption=s=>{sentence=s;capAt=performance.now();clearInterval(typeT);if(calm){line.textContent=said;return}
 let n=0;line.textContent='';typeT=setInterval(()=>{n+=2;line.textContent=s.slice(0,n);if(n>=s.length)clearInterval(typeT)},22)};
const perform=(t,from=0)=>{const keep=after;hush();after=keep;const id=run,list=parts(t);running=true;idx=from;
 const done=()=>{if(id!=run)return;running=false;const f=after;after=null;if(f)f();else if(talking)gapT=setTimeout(listen,220)};
 const read=s=>1000+s.length*48,silent=i=>{if(id!=run)return;if(i>=list.length)return done();idx=i;caption(list[i]);gapT=setTimeout(()=>silent(i+1),read(list[i]))};
 if(muted||!woke||document.hidden)return silent(from);
 const clip=clipOf(t);if(clip){let n=0;const at0=list.map(s=>{const a=n;n+=s.length+1;return a}),w=clip.w,first=w.findIndex(x=>x[0]>=at0[from]),me=utter={},live=()=>id==run&&utter==me;let k=-1,went=false;
  const over=()=>{speaking=false;utter=null;clearInterval(clipT)},lost=()=>{if(!live()||went)return;went=true;over();bad.add(t);perform(t,idx)};   // missing file: use the browser's voice
  caption(list[from]);words=false;tape.onended=()=>{if(live()){over();done()}};tape.onerror=lost;tape.src='voice/'+clip.f;
  if(from&&first>0)tape.currentTime=w[first][1]/1000;
  tape.play().then(()=>{if(!live())return;speaking=true;clipT=setInterval(()=>{if(!live())return clearInterval(clipT);const ms=tape.currentTime*1000;let j=k;while(j+1<w.length&&w[j+1][1]<=ms)j++;if(j==k)return;k=j;
   words=true;wordAt=performance.now();wordMs=clamp((w[j+1]?.[1]??w[j][1]+300)-w[j][1],110,480);let i=at0.length-1;while(i>0&&at0[i]>w[j][0])i--;if(i!=idx&&i>=from){idx=i;caption(list[i])}},30)}).catch(lost);return}
 if(!synth)return silent(from);
 // one utterance for the whole answer: Windows voices take about two seconds to start, so starting again for each sentence drags
 const said1=list.slice(from).map(spoken),starts=[];said1.reduce((n,s)=>(starts.push(n),n+s.length+1),0);const text=said1.join(' ');
 const u=utter=new SpeechSynthesisUtterance(text),v=voice(),live=()=>id==run&&utter==u;if(v){u.voice=v;u.lang=v.lang}else u.lang='en-IN';Object.assign(u,tone(v,text));
 const to=i=>{if(from+i!=idx){idx=from+i;caption(list[idx])}},end=()=>{if(!live())return;speaking=false;utter=null;clearTimeout(gapT);done()};
 // voices that don't report words still move the captions, at speaking pace
 const pace=i=>{if(!live()||words||i>=said1.length)return;to(i);gapT=setTimeout(()=>pace(i+1),said1[i].length*68+250)};
 words=false;caption(list[from]);
 u.onstart=()=>{if(live()){speaking=true;gapT=setTimeout(()=>pace(1),said1[0].length*68+600)}};
 u.onboundary=e=>{if(!live()||e.name=='sentence')return;if(!words){words=true;clearTimeout(gapT)}wordAt=performance.now();wordMs=clamp((e.charLength||5)*62,130,430);
  let i=0;while(i<starts.length-1&&e.charIndex>=starts[i+1])i++;to(i);
  // it also adds a second of silence at the end; move on once the last word is out
  if(e.charLength&&e.charIndex+e.charLength>=text.length-1)gapT=setTimeout(()=>{if(live()){end();synth.cancel()}},wordMs*1.4+350)};
 u.onend=end;u.onerror=()=>{if(!live())return;speaking=false;utter=null;clearTimeout(gapT);silent(idx)};synth.speak(u)};
const voiceLabel=()=>{const l=muted?'Turn on Rohan\'s voice':'Mute Rohan\'s voice';bVoice.setAttribute('aria-label',l);bVoice.title=l;bVoice.classList.toggle('off',muted)};
// browsers only allow sound after the visitor clicks, taps or presses a key
const wake=e=>{if(woke)return;woke=true;tape.src=QUIET;tape.play().catch(()=>{});removeEventListener('pointerdown',wake,true);removeEventListener('keydown',wake,true);synth?.getVoices();if(!e.target.closest?.('button,a,input'))perform(said)};
if(synth||Object.keys(clips).length){addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);addEventListener('pagehide',()=>hush());document.addEventListener('visibilitychange',()=>{if(document.hidden){talking=false;hush();stopPlay();talkLabel()}});voiceLabel();
 bVoice.onclick=()=>{muted=!muted;try{localStorage.setItem('rohan-muted',muted?'1':'0')}catch{}voiceLabel();if(!muted)woke=true;if(running)perform(said,idx);else if(!muted)perform(said)}}else bVoice.hidden=true;

const say=t=>{if(t==said)return;said=t;live.textContent=t;perform(t)};
const label=()=>{root.dataset.stop=at;bBack.disabled=at==0;bNext.textContent=at==stops.length-1?'Start again':'Next';bPlay.textContent=playing?'Pause':'Play tour';bFree.textContent=free?'Let Rohan scroll':'Scroll freely';bFree.setAttribute('aria-pressed',free)};
const setMood=m=>{mood=m;moodAt=performance.now()};

const GROW=360,STROKE=720,REST=440,HOLD=.46;     // ms, and the part of each stroke where his palm is on the page
const REACH=.86,LOW=-.38,HANDX=.98,VIEW=2*Math.tan(14*PI/180)*5.95;   // how far his palm travels, where it starts, and how much the camera sees at that depth
// page progress in one stroke: it follows the palm while he holds it, then glides to a stop
const glide=(u,g)=>{if(u<HOLD)return g*(u/HOLD)**2;const s=(u-HOLD)/(1-HOLD),v=min(2.9,2*g*(1-HOLD)/(HOLD*(1-g)));return g+(1-g)*(v*s*(1-s)**2+s*s*(3-2*s))};
// sections lock in place for part of the scroll; pushing there would look like the page ignores him
const locks=()=>[...document.querySelectorAll('.pin')].filter(p=>getComputedStyle(p).position=='sticky').map(p=>{const s=p.parentElement,a=s.getBoundingClientRect().top+scrollY;return[a,a+s.offsetHeight-p.offsetHeight]}).filter(([a,b])=>b-a>4);
const go=(k,text)=>{k=clamp(k,0,stops.length-1);clearTimeout(playT);hush();const from=scrollY,to=yOf(k),dist=abs(to-from);
 at=k;label();
 let told=false;const tell=()=>{if(told)return;told=true;said='';say(text||stops[k].say)};
 const finish=()=>{moving=null;doneAt=performance.now();tell();{const c=!muted&&clipOf(stops[at+1]?.say);if(c)fetch('voice/'+c.f).catch(()=>{})}setMood(at==stops.length-1?'wave':'talk');
  if(playing){if(at==stops.length-1){playing=0;label()}else{const next=()=>{clearTimeout(playT);playT=setTimeout(()=>{if(playing)go(at+1)},900)};
   // wait for him to finish; the timer is only a safety net if the browser never reports the end
   after=next;playT=setTimeout(next,9000+said.length*140)}}};
 if(calm||dist<4){scrollTo(0,to);finish();return}
 // he drags the page in strokes, like a finger on a big touchscreen; long trips get more strokes
 // so the locked parts pass while he stands up and steps back, and every push moves the page
 const down=to>from,L=locks(),at0=L.find(([a,b])=>from>=a-3&&from<=b+3),at1=L.find(([a,b])=>to>=a-3&&to<=b+3),tap=!!at0&&at0==at1;   // same section: one press, no push
 const y1=tap?from:at0?at0[down?1:0]:from,y2=tap?to:at1?at1[down?0:1]:to,push=abs(y2-y1);
 // like a finger on a big touchscreen; long trips get more strokes
 const n=tap?1:clamp(Math.round(push/470),1,4),big=innerWidth<861?150:min(236,H()*.36);setMood('carry');
 moving={from,to,y1,y2,tap,t0:performance.now(),n,ms:GROW+n*STROKE+REST,big,grip:tap?.5:min(.5,REACH*big/VIEW/(push/n)),finish,tell,k,text:text||stops[k].say}};
const nearest=()=>{let b=0;for(let i=0;i<stops.length;i++)if(scrollY>=yOf(i)-H()*.45&&!(i&&at<i&&yOf(i)==yOf(i-1)))b=i;return b};
const stopPlay=()=>{if(playing){playing=0;after=null;clearTimeout(playT);label()}};
const step=d=>{d=Math.sign(d);const n=nearest();if(abs(yOf(at)-scrollY)>H()*.6)at=n;go(d>0&&at==stops.length-1?at:at+d)};

// ---------- controls ----------
addEventListener('wheel',e=>{if(!guided()||e.ctrlKey||e.target.closest?.('#botask'))return;const ta=e.target.closest?.('textarea');if(ta&&ta.scrollHeight>ta.clientHeight+2)return;e.preventDefault();const now=performance.now(),gap=now-lastWheel;lastWheel=now;
 if(moving||abs(e.deltaY)<4)return;if(gap>160||(now-doneAt>450&&abs(e.deltaY)>=80)){stopPlay();step(e.deltaY)}},{passive:false});
addEventListener('keydown',e=>{if(e.key=='Escape'&&!panel.hidden){ask(false);bAsk.focus();return}
 if(!guided()||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select'))return;const btn=e.target.closest?.('button,a');
 const d={ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1}[e.key]||(e.key==' '&&!btn?(e.shiftKey?-1:1):0);
 if(d){e.preventDefault();if(!moving){stopPlay();step(d)}}else if(e.key=='Home'||e.key=='End'){e.preventDefault();stopPlay();go(e.key=='Home'?0:stops.length-1)}});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||calm)return;const k=stops.findIndex(s=>s.el==a.getAttribute('href'));if(k<0)return;e.preventDefault();history.replaceState(null,'',a.getAttribute('href'));stopPlay();go(k)});
addEventListener('scroll',()=>{if(moving)return;const n=nearest();if(n!=at&&abs(yOf(at)-scrollY)>H()*.35){at=n;label();say(stops[at].say)}},{passive:true});
addEventListener('touchstart',e=>{if(moving&&!e.target.closest('#bot')){moving=null;setMood('idle')}stopPlay()},{passive:true});
for(const n of['pointerdown'])bar.addEventListener(n,e=>e.stopPropagation());
bNext.onclick=()=>{if(moving)return;stopPlay();at==stops.length-1?go(0):step(1)};
bBack.onclick=()=>{if(!moving){stopPlay();step(-1)}};
bPlay.onclick=()=>{if(playing)return stopPlay();playing=1;label();if(!moving)go(at==stops.length-1?0:at+1)};
bFree.onclick=()=>{free=!free;stopPlay();label();say(free?"Sure, you drive! I'll keep talking as you go.":"I've got it from here! Scroll once and I'll bring you the next part.")};
const ask=o=>{panel.hidden=!o;bAsk.setAttribute('aria-expanded',o);if(o&&!touch)field.focus()};
bAsk.onclick=()=>ask(panel.hidden);
// things he can do when asked, not just say
const general=facts.findIndex(f=>f[0].test('built'));
const orders=[
 [/\b(stop|enough|be quiet|shut up|end chat|that'?s all)\b/,()=>{talking=false;talkLabel();setMood('talk');said='';say("Okay, I'll stop there! Press Talk whenever you want me back.")}],
 [/\btour\b/,()=>{talking=false;talkLabel();if(!playing)bPlay.click()}],
 [/\b(top|beginning)\b|start (over|again)/,()=>go(0)],
 [/(scroll|go|move|page) up|go back|\bprevious\b|^back\b/,()=>step(-1)],
 [/(scroll|go|move|page) down|\bscroll\b|\bnext\b(?!\.? ?js)|move on|keep going|continue|go on|show (me )?more|^(yes|yeah|yep|sure|ok|okay|please)\b/,()=>step(1)],
 [/^(no|nope|nah|not now|not really)\b/,()=>{setMood('talk');said='';say("No problem! Ask me something else, or just look around.")}]];
const answer=q=>{const t=q.toLowerCase().replace(/\b(zen ?(we|wee|vee|v|way|be)|jen ?we|zenvy)\b/g,'zenwe').replace(/\bagree ?hope\b/g,'agri hope'),i=facts.findIndex(f=>f[0].test(t)),hit=facts[i],order=orders.find(o=>o[0].test(t));ask(false);field.value='';stopPlay();
 if(order&&(!hit||i>=general))return order[1]();
 const text=pickOne(hit?hit[1]:unsure);if(hit&&hit[2]!=null)go(hit[2],text);else{setMood('talk');said='';say(text)}};
form.onsubmit=e=>{e.preventDefault();if(field.value.trim())answer(field.value)};
// Talk: he listens, answers, then listens again until the visitor ends it. The microphone is only on while he shows "listening"
const bTalk=$('#btalk'),show=s=>{clearInterval(typeT);line.textContent=s};
const talkLabel=()=>{bTalk.textContent=talking?'End chat':'Talk';bTalk.classList.toggle('on',talking);bar.classList.toggle('chat',talking)};
const endTalk=s=>{talking=false;talkLabel();hush();said='';if(s){setMood('talk');say(s)}};
const listen=()=>{if(!talking||rec||moving||running||document.hidden)return;const r=rec=new Rec();let heard='',err='';r.lang='en-IN';r.interimResults=true;
 r.onstart=()=>{listening=true;show("I'm listening…")};
 r.onresult=e=>{heard=[...e.results].map(x=>x[0].transcript).join(' ').trim();if(heard)show('“'+heard+'”')};
 r.onerror=e=>err=e.error;
 r.onend=()=>{if(rec!=r)return;rec=null;listening=false;if(!talking)return;if(heard){quiet=0;answer(heard);return}
  if(err=='not-allowed'||err=='service-not-allowed'||err=='audio-capture')endTalk("Looks like I can't use the microphone here. No worries, press Ask and type to me!");
  else if(err&&err!='no-speech')endTalk("Hmm, listening isn't working in this browser. No worries, press Ask and type to me!");
  else if(++quiet>1)endTalk("I'll be right here! Press Talk when you want to chat.");
  else{said='';say("Sorry, I didn't catch that! Could you say it again?")}};
 try{r.start()}catch{rec=null;endTalk("Hmm, listening isn't working in this browser. No worries, press Ask and type to me!")}};
const startTalk=()=>{ask(false);stopPlay();woke=true;talking=true;quiet=0;talkLabel();if(moving)return;setMood('talk');said='';say("I'm all ears! What would you like to know?")};
if(Rec){talkLabel();bTalk.onclick=()=>talking?endTalk("Good talking to you!"):startTalk();bMic.onclick=startTalk}else bTalk.hidden=bMic.hidden=true;
panel.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>answer(b.dataset.q));

// ---------- the boy ----------
let render=()=>{};
try{
 const cv=fig.querySelector('canvas'),R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true});R.setPixelRatio(min(2,max(1.5,devicePixelRatio)));R.setSize(220,220,false);R.toneMapping=T.NeutralToneMapping;
 const S=new T.Scene(),C=new T.PerspectiveCamera(28,1,.1,30);
 {const e=new T.Scene(),p=(w,h,x,y,z,k,c='#fff')=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
  e.background=new T.Color('#c4ab9a');p(8,8,0,8,3,2.2);p(4,8,-7,2,5,2.4);p(2,8,7,1,3,2,'#ffe8d6');const g=new T.PMREMGenerator(R);S.environment=g.fromScene(e,.04).texture;S.environmentIntensity=.95;g.dispose()}
 const sun=new T.DirectionalLight('#fff3e6',1.7);sun.position.set(-2.5,4,5);const back=new T.DirectionalLight('#ffb894',1.5);back.position.set(3,2,-4);S.add(sun,back);
 const mat=(color,roughness=.6,o={})=>new T.MeshPhysicalMaterial({color,roughness,...o}),flat=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
 const skin=mat('#fbc39a',.55,{sheen:.6,sheenColor:new T.Color('#ff9d78')}),skin2=mat('#e79f78',.6),hair=mat('#8b4a22',.42,{clearcoat:.35,clearcoatRoughness:.35}),hair2=mat('#a55d2e',.4,{clearcoat:.35,clearcoatRoughness:.35}),brow=mat('#5f2f16',.6),shirt=mat('#86bdf0',.75),trim=mat('#2b6cab',.7);
 const ball=(m,x,y,z,sx,sy=sx,sz=sx)=>{const o=new T.Mesh(new T.SphereGeometry(1,40,28),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o};
 const pill=(m,r,l)=>new T.Mesh(new T.CapsuleGeometry(r,l,8,24),m);
 const boy=new T.Group(),head=new T.Group(),torso=new T.Group();S.add(boy);boy.add(torso,head);
 // head
 head.position.y=.64;head.add(ball(skin,0,0,0,.72,.74,.66),ball(skin,0,-.28,.05,.58,.44,.53));
 for(const s of[-1,1])head.add(ball(skin,s*.73,-.08,-.03,.14,.19,.09),ball(skin2,s*.755,-.08,.035,.075,.115,.04));
 // hair: a cap and thick pointed locks, swept from his parting to the other side
 const lock=(pts,r,m=hair,flat=.62)=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),N=26,M=14,g=new T.TubeGeometry(c,N,1,M),p=g.attributes.position,o=new T.Vector3(),v=new T.Vector3(),out=new T.Vector3();
  for(let i=0;i<=N;i++){const t=i/N;c.getPointAt(t,o);const R0=r*(t<.35?.62+.38*sin(t/.35*PI/2):Math.pow(max(0,1-(t-.35)/.65),.72))+.002;out.copy(o).normalize();for(let j=0;j<=M;j++){const k=i*(M+1)+j;v.fromBufferAttribute(p,k).sub(o);v.multiplyScalar(R0);v.addScaledVector(out,-v.dot(out)*(1-flat));p.setXYZ(k,o.x+v.x,o.y+v.y,o.z+v.z)}}
  g.computeVertexNormals();head.add(new T.Mesh(g,m))};
 const cap=new T.Mesh(new T.SphereGeometry(1,48,32,0,PI*2,0,PI*.47),hair);cap.scale.set(.79,.83,.75);cap.position.set(0,.05,-.05);cap.rotation.x=-.3;head.add(cap,ball(hair,0,.06,-.2,.77,.72,.57));
 lock([[-.42,.72,.2],[-.1,.86,.42],[.3,.74,.58],[.66,.36,.52]],.24,hair2);
 lock([[-.46,.66,.32],[-.2,.72,.56],[.12,.6,.68],[.44,.36,.66]],.2);
 lock([[-.42,.78,.02],[0,.96,.16],[.44,.82,.34],[.79,.36,.3]],.27);
 lock([[-.4,.82,-.15],[.06,1.0,-.04],[.52,.9,.06],[.86,.5,.02]],.28,hair2);
 lock([[-.1,.86,0],[.26,1.02,.04],[.54,1.06,.06],[.8,1.18,.02]],.17);          // the tufts that stick up
 lock([[.1,.86,-.05],[.44,.96,-.02],[.72,.94,0],[.98,.98,-.02]],.16,hair2);
 lock([[-.44,.7,.3],[-.58,.56,.4],[-.68,.36,.38],[-.7,.1,.3]],.17);
 lock([[-.44,.76,.12],[-.66,.58,.18],[-.78,.32,.16],[-.78,.02,.1]],.2,hair2);
 lock([[.6,.56,.2],[.74,.38,.24],[.78,.18,.2],[.76,-.02,.14]],.15);
 // face
 const eyes=[],irises=[],brows=[];
 for(const s of[-1,1]){const g=new T.Group();g.position.set(s*.27,.0,.57);g.rotation.y=s*.26;const iris=new T.Group();iris.add(ball(flat('#17505f'),0,0,.05,.11,.13,.03),ball(flat('#2f9bb0'),0,-.008,.06,.092,.108,.028),ball(flat('#0b1620'),0,0,.074,.055,.068,.02),ball(flat('#fff'),-.035,.05,.094,.028,.034,.01),ball(flat('#d9f6ff'),.034,-.045,.092,.014,.016,.008));g.add(ball(flat('#fffefc'),0,0,0,.16,.19,.07),iris);
  const lash=new T.Mesh(new T.TorusGeometry(.165,.014,8,28,PI*.8),brow);lash.scale.y=1.18;lash.rotation.z=PI*.1;lash.position.z=.03;g.add(lash);head.add(g);eyes.push(g);irises.push(iris);
  const b=pill(brow,.034,.17);b.rotation.z=PI/2+s*-.2;b.position.set(s*.29,.3,.61);b.rotation.y=s*.28;head.add(b);brows.push(b)}
 head.add(ball(skin,0,-.17,.675,.085,.068,.075));
 for(const s of[-1,1])head.add(ball(new T.MeshBasicMaterial({color:'#ff7f66',transparent:true,opacity:.26}),s*.43,-.24,.5,.13,.085,.05));
 const mouth=new T.Group();mouth.position.set(0,-.36,.64);mouth.rotation.x=.3;mouth.scale.set(1.6,1.35,1.3);head.add(mouth);
 const lips=new T.Mesh(new T.TorusGeometry(.15,.016,10,30,PI*.8),flat('#8a3a2c'));lips.rotation.z=PI*1.1;lips.position.y=.1;
 const gap=new T.Shape();gap.moveTo(-.16,.06);gap.quadraticCurveTo(0,.03,.16,.06);gap.bezierCurveTo(.13,-.17,-.13,-.17,-.16,.06);
 const open=new T.Group(),inside=new T.Mesh(new T.ShapeGeometry(gap,20),flat('#7a1424')),tongue=ball(flat('#f0628a'),0,-.072,.003,.08,.036,.004);open.add(inside,tongue);open.position.z=.012;mouth.add(lips,open);
 // blue polo shirt
 torso.add(ball(skin,0,-.08,0,.2,.2,.2));const chest=pill(shirt,.41,1.1);chest.position.y=-1.07;chest.scale.z=.76;const ring0=new T.Mesh(new T.TorusGeometry(.225,.05,14,36),trim);ring0.rotation.x=PI/2+.16;ring0.position.set(0,-.235,.0);torso.add(chest,ring0);
 for(const s of[-1,1]){const p=new T.Shape();p.moveTo(0,.02);p.lineTo(s*.2,.09);p.quadraticCurveTo(s*.27,.0,s*.22,-.07);p.lineTo(s*.1,-.17);p.lineTo(0,.02);
  const f=new T.Mesh(new T.ExtrudeGeometry(p,{depth:.018,bevelSize:.014,bevelThickness:.014,bevelSegments:3,curveSegments:8}),trim);f.position.set(s*.012,-.31,.262);f.rotation.set(-.42,s*.3,0);torso.add(f)}
 torso.add(ball(trim,0,-.47,.318,.018),ball(trim,0,-.58,.325,.018));
 // hands: palm, four fingers with two joints each, and a thumb. Fingers point down the arm and the palm faces forward
 const palm=mat('#f7c8a4',.6),hand=s=>{const o=new T.Group(),joints=[];o.add(ball(skin,0,-.095,0,.1,.115,.052),ball(skin,0,-.165,0,.098,.045,.044),ball(palm,0,-.1,.018,.082,.092,.042),ball(palm,s*.05,-.075,.03,.042,.06,.034));
  [[.075,.075,.029],[.026,.092,.03],[-.024,.086,.029],[-.071,.062,.026]].forEach(([x,l,r],i)=>{const a=new T.Group(),c=new T.Group(),p=pill(skin,r,l*.75),q=pill(skin,r*.93,l*.7);a.position.set(s*x,-.185,0);a.rotation.z=s*x*1.7;p.position.y=-l*.5;c.position.y=-l;q.position.y=-l*.45;c.add(q);a.add(p,c);o.add(a);joints.push([a,c,1])});
  const a=new T.Group(),c=new T.Group(),p=pill(skin,.035,.06),q=pill(skin,.031,.05);a.position.set(s*.075,-.055,.012);a.rotation.z=s*.85;p.position.y=-.045;c.position.y=-.09;c.rotation.z=-s*.35;q.position.y=-.035;c.add(q);a.add(p,c);o.add(a);joints.push([a,c,.35]);
  o.scale.setScalar(1.3);return{o,curl:v=>joints.forEach(([a,c,k],i)=>{a.rotation.x=-v*k*(1+i*.08);c.rotation.x=-v*k*1.15})}};
 const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),r=x.createRadialGradient(64,64,8,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.45,'rgba(255,232,212,.8)');r.addColorStop(1,'rgba(255,215,185,0)');x.fillStyle=r;x.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
 const UA=.44,FA=.4,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
 const arms=[-1,1].map(s=>{const g=new T.Group(),e=new T.Group(),u=pill(skin,.092,UA-.02),f=pill(skin,.084,FA-.1),sl=new T.Mesh(new T.CylinderGeometry(.125,.165,.25,28),shirt),cf=new T.Mesh(new T.CylinderGeometry(.165,.172,.055,28),trim),n=hand(s);u.position.y=-UA/2;e.position.y=-UA;f.position.y=-FA*.46;sl.position.y=-.1;cf.position.y=-.235;n.o.position.y=-FA;e.add(f,n.o);g.add(u,sl,cf,ball(shirt,0,.02,0,.135),e);g.position.set(s*.4,-.45,0);boy.add(g);
  return{g,e,s,n,c:.3,p:V(s*.66,-1.12,.1),q:Q(),to:V(),tq:Q()}});
 // a soft mark on the page where his palm presses it
 const spot=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:glow,transparent:true,opacity:0,toneMapped:false,depthWrite:false}));S.add(spot);
 // reach: bend the shoulder and elbow so the wrist lands exactly on a point, with the hand turned as asked
 const DOWN=V(0,-1,0),v1=V(),v2=V(),v3=V(),q1=Q(),q2=Q(),q3=Q(),inv=new T.Matrix4(),eu=new T.Euler();
 const reach=(a,p,q)=>{const d0=v1.subVectors(p,a.g.position).length(),k=max(1,d0/(UA+FA-.03)),A=UA*k,B=FA*k,d=min(d0,A+B-.002),ca=clamp((A*A+d*d-B*B)/(2*A*d),-1,1);v1.normalize();
  v2.set(a.s*.75,-1,-.1);v2.addScaledVector(v1,-v2.dot(v1)).normalize();v3.copy(v1).multiplyScalar(A*ca).addScaledVector(v2,A*Math.sqrt(1-ca*ca));   // elbow
  q1.setFromUnitVectors(DOWN,v2.copy(v3).normalize());v2.copy(v1).multiplyScalar(d).sub(v3).normalize();q2.setFromUnitVectors(DOWN,v2);
  q3.copy(q).premultiply(q2.clone().invert());q2.premultiply(q1.clone().invert());a.g.quaternion.copy(q1);a.e.quaternion.copy(q2);a.n.o.quaternion.copy(q3);a.g.scale.setScalar(k)};
 const up=(a,tilt)=>a.tq.setFromEuler(eu.set(-.12,0,PI+tilt)),aim=(()=>{const X=V(),Y=V(),Z=V(),M=new T.Matrix4();return(a,fx,fy,fz,nx,ny,nz)=>{Y.set(-fx,-fy,-fz).normalize();Z.set(nx,ny,nz);Z.addScaledVector(Y,-Z.dot(Y)).normalize();X.crossVectors(Y,Z);a.tq.setFromRotationMatrix(M.makeBasis(X,Y,Z))}})();
 let buf=220;
 let mx=0,my=0,hx=0,hy=0,mo=0;addEventListener('pointermove',e=>{const r=fig.getBoundingClientRect();mx=clamp((e.clientX-r.left-r.width/2)/500,-1,1);my=clamp((e.clientY-r.top-r.height/2)/400,-1,1)},{passive:true});
 render=(t,dt,w,pull)=>{const k=1-Math.exp(-dt*9),age=(performance.now()-moodAt)/1000,carry=w>.05,talk=!carry&&(speaking||(running&&!utter&&(performance.now()-capAt)/1000<sentence.length*.045)),glee=talk&&sentence.includes('!'),asks=talk&&sentence.includes('?'),wave=!carry&&mood=='wave'&&age<4,hear=!carry&&listening;
  // his palm is on the page while `held`; page and palm move by the same number of pixels
  const held=pull&&pull.u<HOLD&&pull.u>0?1:0,low=LOW,high=LOW+REACH,y0=pull&&(pull.tap?0:pull.dir<0)?high:low,y1=pull?y0+pull.off*pull.dir:0;
  hx=mix(hx,carry?.5:mx,k);hy=mix(hy,carry?-y1*.7+.1:my,k);
  head.rotation.set(hy*.28+(talk?sin(t*5.3)*.04:0),hx*.5+(talk?sin(t*1.7)*.09:0),sin(t*1.2)*.025+(wave?sin(t*4)*.06:0)+(hear||asks?.13:0));
  irises.forEach(o=>o.position.set(hx*.04,-hy*.04,0));torso.rotation.y=hx*.14;
  const blink=(t%3.9)<.12?.08:1;eyes.forEach(o=>o.scale.y=mix(o.scale.y,blink,.55));brows.forEach(o=>o.position.y=mix(o.position.y,.3+(hear||asks?.06:glee?.05:talk?max(0,sin(t*2.6))*.045:carry?.04:0),k));
  // mouth opens in uneven beats, so it looks like speech rather than a hinge. At rest he smiles
  mo=mix(mo,speaking&&words?mouthNow():talk?.25+.75*abs(sin(t*10.5)*sin(t*6.1+1)):carry?.5+held*.3:wave?.95:.6,1-Math.exp(-dt*24));open.visible=mo>.09;open.scale.set(1.08-.2*mo,max(.05,mo),1);lips.visible=!open.visible;
  const beat=~~(t/2.3)%3;boy.rotation.z=mix(boy.rotation.z,held*-.04,k);boy.rotation.y=mix(boy.rotation.y,w*.08+held*.08,k);
  boy.position.y=mix(boy.position.y,sin(t*2)*.012+(glee?abs(sin(t*6.5))*.045:0)+(pull?held*pull.dir*.035:0),.35);boy.updateMatrix();inv.copy(boy.matrix).invert();
  let press=0;
  arms.forEach(a=>{const mine=a.s==1;let c=.22;
   // his arms hang loosely; the free hand goes to his hip while the other one works
   a.to.set(a.s*.66,-1.12+sin(t*1.8)*.012,.1);aim(a,a.s*.06,-1,.12,-a.s*.8,0,.6);
   if(!mine&&(w>.05||wave)){a.to.set(-.53,-.93,.2);aim(a,.75,-.6,.3,.2,-.3,-1)}
   if(mine&&pull&&w>0){const u=pull.u;let y=y0,z=.5;
    if(u<=HOLD){y=y1;press=ease(u,0,.1)}
    else{const r=(u-HOLD)/(1-HOLD);y=mix(y1+pull.dir*.1*sin(min(1,r*2)*PI/2),y0,ease(r,.25,1));z=.5-.25*sin(r*PI);press=1-ease(r,0,.25)}   // lets go, follows through, swings back
    c=u<=HOLD?.04:.3;a.to.set(HANDX,y,z);up(a,.08)}
   else if(mine&&wave){c=.05;a.to.set(HANDX-.02+sin(t*9)*.07,.1,.3);up(a,-sin(t*9)*.32)}
   else if(mine&&hear){c=.12;a.to.set(.86,.3,.16);up(a,-.35)}
   else if(talk&&(mine?beat!=0:beat==2)){c=.2;a.to.set(a.s*(.78+sin(t*2.1+a.s)*.05),-.3+sin(t*4.4+a.s)*.07,.5);aim(a,a.s*.45,.8,.35,0,.35,1)}
   // on the page the palm must not lag behind it, so smoothing fades out as he grows
   const f=mine&&pull?mix(k,1,ease(w,.6,1)):k;a.p.lerp(a.to,f);a.q.slerp(a.tq,mine&&pull?mix(k,.6,w):k);v3.copy(a.p);const goal=V().copy(a.p).applyMatrix4(inv);reach(a,goal,a.q);a.c=mix(a.c,c,1-Math.exp(-dt*16));a.n.curl(a.c)});
  spot.position.set(HANDX,(arms[1].p.y)+.17,.4);spot.scale.setScalar(.34+.1*(pull?min(1,pull.u/HOLD):0));spot.material.opacity=press*w*.9;
  const need=w>0&&pull?Math.round(pull.big):220;if(need!=buf){buf=need;R.setSize(need,need,false)}   // draw him sharp when he is large
  C.position.set(0,.95,6.35);C.lookAt(0,.4,0);R.render(S,C)};
 fig.classList.add('on');
}catch(e){console.error('Character drawing off:',e)}

let last=0,t=0;
const st=$('.talk span'),talkBox=$('.talk');
// he stays in his corner: k 0 is his normal size, k 1 a little bigger, growing up from the same spot
const place=(k,size)=>{const f=fig.style,s=ease(k);fig.classList.toggle('big',k>0);talkBox.style.opacity='';if(!k){f.width=f.height=f.transform='';return 0}
 const d=fig.parentElement.getBoundingClientRect(),r0=innerWidth<861?86:128,z=mix(r0,size,s),x=max(4-d.left,d.width/2-z/2+(innerWidth<861?0:-6));f.width=f.height=z+'px';f.transform=`translateX(${x-(parseFloat(getComputedStyle(fig).left)||0)}px)`;
 if(x+z>d.width+26)talkBox.style.opacity=1-s*.9;return s};   // his old words step aside if he needs the room
const tick=now=>{const dt=min(.05,(now-last)/1000||0);last=now;t+=dt;let w=0,pull=null;
 if(moving){const m=moving,e=now-m.t0,q=max(0,(e-GROW)/STROKE),i=min(m.n-1,~~q),u=clamp(q-i);
  scrollTo(0,q<=0?mix(m.from,m.y1,ease(e/GROW)):q<m.n?mix(m.y1,m.y2,(i+glide(u,m.grip))/m.n):mix(m.y2,m.to,ease((e-GROW-m.n*STROKE)/REST)));
  w=place(clamp(min(e/GROW,(m.ms-e)/GROW)),m.big);
  pull={i,u,tap:m.tap,big:m.big,dir:m.to>=m.from?1:-1,off:m.tap?0:m.grip*abs(m.y2-m.y1)/m.n*min(1,u/HOLD)**2/(m.big/VIEW)};
  if(e>m.ms-(clipOf(m.text)?150:1500)&&utter==null&&!muted&&woke)m.tell();   // the voice needs a moment to start
  if(e>=m.ms){scrollTo(0,m.to);w=place(0);m.finish()}}
 else if(fig.classList.contains('big')||fig.style.opacity)place(0);
 const s=listening?'listening…':speaking?'talking':'your guide';if(st.textContent!=s)st.textContent=s;
 render(t,dt,w,pull);if(!calm)requestAnimationFrame(tick)};

root.classList.add('bot');bar.hidden=false;root.style.scrollBehavior='auto';if(touch||calm)bFree.hidden=true;
at=nearest();label();setTimeout(()=>{at=nearest();label();say(stops[at].say);setMood('wave');if(calm)requestAnimationFrame(tick)},900);requestAnimationFrame(tick);
