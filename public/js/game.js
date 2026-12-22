{
const $=i=>document.getElementById(i);
const coarse=matchMedia('(pointer:coarse)').matches, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bikini-otter-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('bikini-otter-'+k,JSON.stringify(v))}catch{}}};
let best=store.get('best',0), muted=store.get('muted',false), learned=store.get('learned',false);
if(!coarse)$('how').textContent='Arrow keys or WASD to dodge, jump and slide';
if(best)$('how').textContent='Best score '+best.toLocaleString();

/* ---------- sound: everything is synthesised, no samples ---------- */
const snd=(()=>{
  let ac,out,music,noise,timer,step=0,next=0,mood=0;
  // Original tune. Rows are bars of eight quavers, in scale steps of F major; null rests.
  const _=null, tune=[[4,_,6,4,_,2,4,_],[5,_,4,2,_,0,_,_],[3,_,5,3,_,1,3,_],[4,3,1,_,-1,_,1,_],[7,_,6,4,_,6,_,4],[5,_,7,_,5,4,2,_],[3,5,_,8,_,5,3,_],[1,_,-1,1,2,_,_,_]];
  const chords=[0,5,3,4,0,5,1,4], scale=[0,2,4,5,7,9,11];
  const hz=(d,o)=>174.61*2**((scale[((d%7)+7)%7]+12*(Math.floor(d/7)+o))/12);
  const tone=(f,t,len,vol,type='sine',to=out,f2)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(to);o.start(t);o.stop(t+len+.02)};
  const hiss=(t,len,vol,freq,type='highpass',to=out,f2)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;f.type=type;f.frequency.setValueAtTime(freq,t);if(f2)f.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(f).connect(g).connect(to);s.start(t,Math.random());s.stop(t+len)};
  const q=60/132/2;
  function tick(){
    if(next<ac.currentTime)next=ac.currentTime+.05;
    while(next<ac.currentTime+.22){
      const bar=Math.floor(step/8)%8,i=step%8,c=chords[bar],t=next+(i%2?q*.16:0),n=tune[bar][i];
      if(n!==_){const f=hz(n,mood===2?1:2);tone(f,t,.42,.13,'sine',music);tone(f*2.76,t,.12,.035,'sine',music);if(mood===2)tone(f*1.004,t,.7,.05,'triangle',music)}
      if(i%4===0)tone(hz(c+(i?4:0),-1),t,.28,.24,'triangle',music);
      if(i%4===2)for(const k of [0,2,4])tone(hz(c+k,1),t,.13,.03,'square',music);
      if(mood===1&&i%2)tone(hz(c+[0,2,4,7][i>>1],3),t,.12,.03,'triangle',music);
      if(i%4===0)tone(130,t,.14,.3,'sine',music,45);
      if(i%4===2)hiss(t,.09,.07,2200,'bandpass',music);
      hiss(t,.035,i%2?.03:.05,7500,'highpass',music);
      step++;next+=q;
    }
  }
  const api={
    start(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();const lim=ac.createDynamicsCompressor();out=ac.createGain();music=ac.createGain();music.gain.value=.6;music.connect(out);out.connect(lim).connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;api.mute(muted)}ac.resume().catch(()=>{});if(!timer)timer=setInterval(tick,70)},
    rest(){clearInterval(timer);timer=0},
    mute(m){if(out)out.gain.value=m?0:.8},
    mood(m){mood=m}
  };
  const fx={shell:n=>{const f=880*2**(scale[n%7]/12)*(n%14>6?2:1);tone(f,ac.currentTime,.16,.09);tone(f*2,ac.currentTime+.03,.12,.04)},
    jump:()=>tone(300,ac.currentTime,.2,.16,'triangle',out,680),slide:()=>hiss(ac.currentTime,.35,.16,900,'bandpass',out,300),lane:()=>hiss(ac.currentTime,.1,.06,1800,'bandpass'),
    boing:()=>{const t=ac.currentTime;tone(160,t,.45,.25,'triangle',out,820);tone(240,t+.07,.4,.1,'sine',out,1200)},
    pop:()=>{const t=ac.currentTime;hiss(t,.12,.5,900,'lowpass');tone(700,t,.4,.2,'sawtooth',out,90)},
    splash:()=>{hiss(ac.currentTime,.7,.4,2400,'lowpass',out,250)},ring:()=>[0,2,4,7].forEach((n,i)=>tone(hz(n,2),ac.currentTime+i*.07,.3,.13,'triangle')),
    zone:()=>[4,6,8,11].forEach((n,i)=>tone(hz(n,2),ac.currentTime+i*.09,.5,.1)),end:()=>[7,5,3,0].forEach((n,i)=>tone(hz(n,1),ac.currentTime+.15+i*.16,.4,.16,'triangle'))};
  api.fx=(k,...a)=>{if(ac&&ac.state==='running'&&!muted)fx[k](...a)};
  return api;
})();

function boot(){
if(!window.THREE){$('play').textContent='Could not load';$('how').textContent='The 3D library did not load. Check your connection and reopen the page.';return}
const canvas=$('view');let R;
try{R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch{$('play').textContent='3D is off';$('how').textContent='This game needs WebGL, which this browser has turned off.';return}

/* ---------- little modelling kit: parts are merged into one coloured mesh ---------- */
const {Color,Vector3,Matrix4,Euler,Quaternion,Mesh,Group}=THREE, TAU=Math.PI*2;
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d), cyl=(a,b,h,n=8,open=false)=>new THREE.CylinderGeometry(a,b,h,n,1,open), ball=(r,d=1)=>new THREE.IcosahedronGeometry(r,d), cone=(r,h,n=8)=>new THREE.ConeGeometry(r,h,n), tor=(r,t,a=6,b=16,arc=TAU)=>new THREE.TorusGeometry(r,t,a,b,arc);
const part=(g,c,p=[0,0,0],r=[0,0,0],s=1,k='solid')=>({g,c,p,r,s,k});
const glow=(g,c,p,r,s)=>part(g,c,p,r,s,'glow'), halo=(r,c,p)=>part(ball(r,1),c,p,undefined,1,'halo');
const mats={solid:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),glow:new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),halo:new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})};
function model(parts){
  const res={};
  for(const k of ['solid','glow','halo']){
    const P=[],C=[],col=new Color(),v=new Vector3();
    for(const a of parts)if(a.k===k){
      const g=a.g.index?a.g.toNonIndexed():a.g, m=new Matrix4().compose(new Vector3(...a.p),new Quaternion().setFromEuler(new Euler(...a.r)),Array.isArray(a.s)?new Vector3(...a.s):new Vector3(a.s,a.s,a.s)), pos=g.attributes.position;
      for(let i=0;i<pos.count;i++){if(i%3===0){col.set(a.c);if(k==='solid')col.multiplyScalar(.965+Math.random()*.07)}v.fromBufferAttribute(pos,i).applyMatrix4(m);P.push(v.x,v.y,v.z);C.push(col.r,col.g,col.b)}
    }
    if(!P.length)continue;
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.computeVertexNormals();G.computeBoundingSphere();res[k]=G;
  }
  return res;
}
function mesh(m){const g=new Group();for(const k in m){const o=new Mesh(m[k],mats[k]);o.castShadow=k==='solid';o.receiveShadow=k==='solid';g.add(o)}return g}
const range=n=>[...Array(n).keys()];
const stripes=(n,w,h,d,cs,p,r=[0,0,0])=>{const q=new Quaternion().setFromEuler(new Euler(...r));return range(n).map(i=>{const v=new Vector3((i-(n-1)/2)*w/n,0,0).applyQuaternion(q);return part(box(w/n,h,d),cs[i%cs.length],[p[0]+v.x,p[1]+v.y,p[2]+v.z],r)})};

const K={coral:'#ff6474',pink:'#ff8fb8',hot:'#ff4f93',mint:'#5fd6c0',teal:'#22a7ad',butter:'#ffd95a',cream:'#fff3dc',white:'#ffffff',lilac:'#a98be8',plum:'#5a2f73',sky:'#69bdf2',wood:'#d9946c',dark:'#74435c',orange:'#ff9a4a'};

/* ---------- scene, sky and sea ---------- */
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(66,1,.1,900), fog=new THREE.Fog('#fff',42,96);scene.fog=fog;
const hemi=new THREE.HemisphereLight('#fff','#fff',.8), sun=new THREE.DirectionalLight('#fff',.6);
sun.position.set(-9,13,6);sun.target.position.set(0,0,-7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-14,right:14,top:22,bottom:-16,near:1,far:50});sun.shadow.bias=-.002;sun.shadow.normalBias=.03;
scene.add(hemi,sun,sun.target);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;
const U={top:{value:new Color()},mid:{value:new Color()},bot:{value:new Color()},sea:{value:new Color()},sunc:{value:new Color()},sund:{value:new Vector3(.2,.1,-1).normalize()},night:{value:0},t:{value:0}};
const sky=new Mesh(new THREE.SphereGeometry(600,24,16),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`precision highp float;varying vec3 d;uniform vec3 top,mid,bot,sunc,sund;uniform float night,t;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  void main(){vec3 n=normalize(d);vec3 c=mix(bot,mid,smoothstep(.0,.2,n.y));c=mix(c,top,smoothstep(.14,.6,n.y));
  float a=dot(n,sund);c=mix(c,sunc,.4*smoothstep(.93,1.,a));c=mix(c,sunc,smoothstep(.9952,.9957,a));
  vec2 g=vec2(atan(n.x,-n.z),n.y)*38.;vec2 f=fract(g)-.5;float r=h(floor(g));float s=step(.86,r)*smoothstep(.13*r,.0,length(f+vec2(r-.93)*3.));
  c+=night*s*smoothstep(.08,.3,n.y)*(.7+.3*sin(t*2.+r*90.));gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-2;scene.add(sky);
const sea=new Mesh(new THREE.PlaneGeometry(1100,1100),new THREE.ShaderMaterial({uniforms:Object.assign({off:{value:0}},U),fog:false,
  vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`precision highp float;varying vec3 w;uniform vec3 sea,bot,mid,sunc,sund;uniform float t,off,night;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}
  void main(){float D=length(w.xz);vec2 p=vec2(w.x,w.z-off);
  vec2 q=vec2(p.x*.32+sin(p.y*.21+t*.7)*.5,p.y*.55+sin(p.x*.17+t)*.6);vec2 i=floor(q),f=fract(q);float k=f.x+f.y>1.?h(i+7.):h(i);
  float amp=1.-smoothstep(40.,150.,D);vec3 c=sea*(.9+.2*k*amp);
  c=mix(c,vec3(1.),step(.95,k)*amp*.45);
  c=mix(c,bot,smoothstep(20.,330.,D)*.9);
  float lane=abs(w.x/ max(8.,-w.z)-sund.x/-sund.z);float gl=smoothstep(.12,.0,lane)*step(.5,h(floor(vec2(p.x*.25,p.y*.5+t*.8))));
  c=mix(c,sunc,gl*.55*step(w.z,-20.));gl_FragColor=vec4(c,1.);}`}));
sea.rotation.x=-Math.PI/2;sea.position.y=-3;scene.add(sea);

/* far island funfair that never gets closer */
const farMat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false}), farLights=new THREE.MeshBasicMaterial({vertexColors:true,fog:false});
const far=new Group();scene.add(far);
const farMesh=(p,m=farMat)=>{const o=new Mesh(model(p).solid,m);far.add(o);return o};
farMesh([part(cyl(62,74,5,14),'#e8a884',[-6,-3,-215],[0,0,0],[1,1,.4]),part(cone(9,15,8),K.hot,[24,8,-205]),part(cyl(9,9,8,8),K.cream,[24,-1,-205]),part(cone(6,10,8),K.teal,[8,4,-200]),part(cyl(6,6,6,8),K.butter,[8,-2,-200]),part(cyl(3.2,4.4,26,8),K.cream,[48,10,-212]),part(cyl(3.6,3.9,6,8),K.coral,[48,8,-212]),part(cone(4.5,5,8),K.coral,[48,28,-212]),part(box(1.6,40,1.6),K.plum,[-37,15,-206],[0,0,.32]),part(box(1.6,40,1.6),K.plum,[-23,15,-206],[0,0,-.32]),
  ...range(20).map(i=>part(box(5.2,.9,2),K.hot,[-6+i*4,9+7*Math.sin(i*.9)*(1-i/26),-222],[0,0,Math.atan(1.55*Math.cos(i*.9))*.8])),...range(20).map(i=>part(box(.5,14+7*Math.sin(i*.9)*(1-i/26),.5),K.lilac,[-6+i*4,2,-223]))]);
const wheel=farMesh([part(tor(25,.8,5,28),K.hot),part(tor(19,.4,4,28),K.butter),part(ball(2.6),K.butter),...range(8).map(i=>part(box(50,.5,.5),K.cream,[0,0,0],[0,0,i*Math.PI/8]))]);wheel.position.set(-30,33,-205);
const cabs=range(12).map(i=>{const o=farMesh([part(cyl(2.4,1.8,3,6),[K.coral,K.mint,K.butter,K.sky][i%4],[0,-2,0]),part(cone(2.8,1.6,6),K.cream,[0,.4,0])]);return o});
const wheelL=farMesh(range(28).map(i=>part(ball(.75,0),i%2?'#fff0b0':'#ff9ad0',[Math.cos(i*TAU/28)*25,Math.sin(i*TAU/28)*25,1])),farLights);wheelL.position.copy(wheel.position);
const clouds=range(7).map(i=>{const o=farMesh(range(5).map(j=>part(ball(7+5*Math.sin(j*1.4+.4),1),'#fff',[(j-2)*9,Math.sin(j*2+i)*1.5,0],[j,i,0],[1.2,.55,.7])));o.material=farMat.clone();o.position.set(-240+i*82,62+((i*37)%48),-330);return o});

/* ---------- pier ---------- */
const LW=2.2, world=new Group();scene.add(world);
const gaps=[], gapAt=(lane,s)=>gaps.some(g=>g.lane===lane&&s>g.a&&s<g.b);
const ROW=.9, ROWS=122, deck=new THREE.InstancedMesh(box(1,1,1),new THREE.MeshLambertMaterial(),ROWS*5);deck.frustumCulled=false;deck.receiveShadow=true;world.add(deck);
const RAILS=ROWS/2, rail=new THREE.InstancedMesh(model([part(box(.16,1.1,.16),K.cream,[0,.55,0]),part(box(.12,.12,1.82),K.coral,[0,1.1,0]),part(box(.07,.07,1.82),K.cream,[0,.6,0]),part(cyl(.22,.22,3.5,6),K.dark,[0,-1.9,0])]).solid,mats.solid,RAILS*2);rail.frustumCulled=false;world.add(rail);
const mx=new Matrix4(), qu=new Quaternion(), v3=new Vector3(), sc=new Vector3(), cc=new Color();
let rowHead=0;
const wood=['#f6cfa4','#efc096','#f9d9b4','#ecb98f'], side=['#e79c8c','#df8f84','#eba898','#e39489'];
function layRow(i){
  const k=((i%ROWS)+ROWS)%ROWS, s=i*ROW, w=n=>Math.floor(Math.abs(Math.sin(i*12.9+n*7.3))*3.999);
  for(let l=0;l<5;l++){
    const lane=l-1, inner=l<3, hole=inner&&gapAt(lane,s), n=k*5+l;
    mx.compose(v3.set(inner?lane*LW:(l===3?-6.35:6.35),hole?-60:-.11+(inner?.02:0),-s),qu.identity(),sc.set(inner?LW-.1:5.9,.2,ROW-.06));deck.setMatrixAt(n,mx);
    const warn=inner&&!hole&&(gapAt(lane,s+ROW)||gapAt(lane,s+ROW*2));
    cc.set(warn?(i%2?'#ff5f6d':'#fff6e6'):(inner?wood:side)[w(l)]);deck.setColorAt(n,cc);
  }
  if(i%2===0){const r=k/2;for(let e=0;e<2;e++){mx.makeTranslation(e?9.2:-9.2,0,-s);rail.setMatrixAt(r*2+e,mx)}rail.instanceMatrix.needsUpdate=true}
}
function layPier(dist){let ch=false;const want=Math.floor((dist-9)/ROW)+ROWS;while(rowHead<want){layRow(rowHead++);ch=true}if(ch){deck.instanceMatrix.needsUpdate=true;deck.instanceColor.needsUpdate=true}}

/* ---------- models ---------- */
const bulbs=['#fff2b8','#ff9ccc','#9df5e4','#ffd070'];
const booth=(a,b)=>model([part(box(3.2,1.1,2),a,[0,.55,0]),part(box(3.4,.14,2.3),K.cream,[0,1.15,0]),part(box(3.2,1.7,.12),b,[0,2,-.9]),...[-1.5,1.5].map(x=>part(box(.14,2,.14),K.cream,[x,2,.9])),
  ...stripes(8,3.8,.12,2.8,[a,K.white],[0,3.25,.1],[.28,0,0]),...range(8).map(i=>part(cyl(.237,.237,.12,8),i%2?K.white:a,[(i-3.5)*.475,2.86,1.45],[Math.PI/2,0,0])),
  ...range(5).map(i=>part(ball(.26,1),[K.butter,K.pink,K.mint,K.sky,K.coral][i],[-1.2+i*.6,2.3,-.6])),...range(4).map(i=>part(cone(.17,.42,6),K.wood,[-1+i*.62,1.42,.5],[Math.PI,0,0])),...range(4).map(i=>part(ball(.22,1),[K.pink,K.cream,K.mint,K.butter][i],[-1+i*.62,1.74,.5])),
  ...range(6).map(i=>glow(ball(.09,0),bulbs[i%4],[(i-2.5)*.6,2.7,1.52]))]);
const M={
  boothA:booth(K.coral,K.butter),boothB:booth(K.teal,K.pink),boothC:booth(K.lilac,K.mint),
  brolly:model([part(cyl(.06,.06,2.9,6),K.white,[0,1.45,0]),...range(8).map(i=>part(new THREE.ConeGeometry(1.7,.8,2,1,true,i*TAU/8,TAU/8),i%2?K.white:K.sky,[0,2.8,0])),part(ball(.12,0),K.coral,[0,3.25,0]),part(box(.8,.1,1.5),K.coral,[.9,.42,.2]),part(box(.8,.1,1),K.butter,[.9,.72,-.78],[1,0,0]),...[[.55,-.4],[1.25,-.4],[.55,.8],[1.25,.8]].map(([x,z])=>part(box(.08,.42,.08),K.cream,[x,.21,z]))]),
  balloons:model([part(box(.7,.5,.7),K.plum,[0,.25,0]),...range(9).map(i=>{const a=i*2.4,r=.25+i*.09;return part(ball(.36,1),[K.coral,K.butter,K.mint,K.sky,K.hot][i%5],[Math.cos(a)*r,2.5+(i%4)*.42,Math.sin(a)*r],[0,0,0],[1,1.2,1])}),...range(5).map(i=>part(box(.02,2.2,.02),K.white,[Math.cos(i*2.4)*.16,1.5,Math.sin(i*2.4)*.16],[Math.sin(i)*.12,0,Math.cos(i)*.12]))]),
  carousel:model([part(cyl(2.3,2.5,.4,14),K.hot,[0,.2,0]),part(cyl(.55,.55,3.2,8),K.butter,[0,2,0]),...range(14).map(i=>part(new THREE.ConeGeometry(2.7,1.3,1,1,true,i*TAU/14,TAU/14),i%2?K.white:K.hot,[0,4.1,0])),part(cyl(2.7,2.7,.35,14,true),K.butter,[0,3.35,0]),part(ball(.3,1),K.butter,[0,4.9,0]),
    ...range(6).flatMap(i=>{const a=i*TAU/6,x=Math.cos(a)*1.7,z=Math.sin(a)*1.7,y=1.35+(i%2)*.4,c=[K.white,K.mint,K.sky][i%3],r=[0,-a,0],o=(d,h)=>[x-Math.sin(a)*d,y+h,z+Math.cos(a)*d];return[part(cyl(.05,.05,3,5),K.butter,[x,1.9,z]),part(box(.34,.42,.9),c,[x,y,z],r),part(box(.24,.6,.26),c,o(.45,.35),r),part(box(.22,.24,.45),c,o(.62,.6),r),part(box(.36,.1,.4),K.coral,[x,y+.25,z],r)]}),
    ...range(14).map(i=>glow(ball(.1,0),bulbs[i%4],[Math.cos(i*TAU/14)*2.75,3.35,Math.sin(i*TAU/14)*2.75]))]),
  tent:model([...range(12).map(i=>part(new THREE.CylinderGeometry(2.2,2.2,2,1,1,true,i*TAU/12,TAU/12),i%2?K.cream:K.teal,[0,1,0])),...range(12).map(i=>part(new THREE.ConeGeometry(2.6,2.3,1,1,true,i*TAU/12,TAU/12),i%2?K.cream:K.teal,[0,3.1,0])),part(cyl(.05,.05,1,5),K.butter,[0,4.6,0]),part(box(.7,.36,.04),K.coral,[.36,4.9,0]),glow(cyl(.55,.7,1.5,6),'#ffcf70',[0,.75,1.75])]),
  cups:model([part(cyl(2.2,2.4,.3,14),K.lilac,[0,.15,0]),...range(3).flatMap(i=>{const x=Math.cos(i*TAU/3)*1.25,z=Math.sin(i*TAU/3)*1.25,c=[K.coral,K.mint,K.butter][i];return[part(cyl(.85,.55,.9,10),c,[x,.75,z]),part(cyl(.87,.87,.1,10),K.white,[x,1.2,z]),part(tor(.28,.08,5,8),c,[x*1.65,.8,z*1.65],[0,-i*TAU/3,0])]}),part(cyl(.3,.4,2.8,8),K.butter,[0,1.4,0]),glow(ball(.36,1),'#fff0a8',[0,3,0])]),
  tower:model([part(cyl(1.2,1.5,3.4,8),K.dark,[0,-1.6,0]),part(box(.8,15,.8),K.cream,[0,7.500,0]),...range(6).map(i=>part(box(.86,.8,.86),K.coral,[0,1.4+i*2.4,0])),part(cyl(1.7,1.7,.9,10),K.mint,[0,9,0]),part(cone(1.1,1.8,8),K.hot,[0,15.9,0]),...range(8).map(i=>glow(ball(.16,0),bulbs[i%4],[Math.cos(i*TAU/8)*1.8,9,Math.sin(i*TAU/8)*1.8]))]),
  jelly:model([part(cyl(.08,.11,4.4,6),K.plum,[0,2.2,0]),part(box(1.4,.08,.08),K.plum,[.6,4.4,0]),glow(new THREE.SphereGeometry(.75,9,5,0,TAU,0,1.7),'#ff8fd0',[1.2,3.4,0]),glow(tor(.72,.07,5,12),'#ffd0ec',[1.2,3.35,0],[Math.PI/2,0,0]),...range(6).map(i=>glow(box(.07,1.2+(i%3)*.35,.07),i%2?'#9df5e4':'#ffb0e0',[1.2+Math.cos(i*TAU/6)*.45,2.65-(i%3)*.17,Math.sin(i*TAU/6)*.45],[0,0,Math.sin(i*2)*.12]))]),
  lamps:model([part(cyl(.08,.12,3.6,6),K.plum,[0,1.8,0]),...range(3).flatMap(i=>[glow(ball(.4,1),['#ffd070','#ff9a6a','#8df0dc'][i],[[-.6,0,.6][i],[3.2,4,2.8][i],0],[0,0,0],[1,1.2,1]),part(cyl(.2,.2,.08,6),K.plum,[[-.6,0,.6][i],[3.7,4.5,3.3][i],0])]),part(box(1.3,.06,.06),K.plum,[0,3.6,0],[0,0,-.3])]),
  star:model([part(cyl(1.5,1.6,.5,8),K.lilac,[0,.25,0]),part(box(.18,2.6,.18),K.plum,[0,1.5,0]),...range(5).map(i=>glow(cone(.5,1.5,4),i%2?'#ffe27a':'#ffc94a',[Math.sin(i*TAU/5)*.75,3.5+Math.cos(i*TAU/5)*.75,0],[0,0,-i*TAU/5],[1,1,.4])),glow(ball(.62,1),'#fff0a8',[0,3.5,0],[0,0,0],[1,1,.4])]),
  flags:model([...[-4,4].map(x=>part(cyl(.08,.1,7.6,6),K.cream,[x,3.8,0])),...range(17).map(i=>{const x=-3.75+i*.47;return part(new THREE.CylinderGeometry(.3,.3,.03,3),[K.coral,K.butter,K.mint,K.sky,K.hot][i%5],[x,7.2-.75*(1-(x/4)**2),0],[Math.PI/2,0,0])})]),
  lights:model([...[-4,4].map(x=>part(cyl(.08,.1,7.8,6),K.plum,[x,3.9,0])),...range(15).flatMap(i=>{const x=-3.75+i*.536,y=7.5-.9*(1-(x/4)**2);return[glow(ball(.15,0),bulbs[i%4],[x,y,0]),halo(.42,'#a06030',[x,y,0])]}),...range(16).map(i=>{const x=-4+i*.533;return part(box(.55,.03,.03),K.plum,[x,7.65-.9*(1-(x/4)**2),0])})]),
  // obstacles
  hurdle:model([...stripes(6,1.9,.3,.14,[K.coral,K.white],[0,.62,0]),...stripes(6,1.9,.2,.12,[K.white,K.coral],[0,.26,0]),...[-.86,.86].flatMap(x=>[part(box(.12,.95,.12),K.teal,[x,.42,.2],[.35,0,0]),part(box(.12,.95,.12),K.teal,[x,.42,-.2],[-.35,0,0])]),...[-.86,.86].map(x=>glow(ball(.13,0),'#ffe27a',[x,.94,0]))]),
  castle:model([part(box(1.5,.42,.9),'#f2c26c',[0,.21,0]),...[-.62,0,.62].flatMap((x,i)=>[part(cyl(.23,.28,.5,8),'#f7d083',[x,.52+(i===1?.1:0),0]),part(cone(.26,.2,8),'#eab45a',[x,.86+(i===1?.1:0),0])]),part(box(.24,.13,.02),K.hot,[.12,1.05,0]),part(box(.3,.3,.05),'#b97f3c',[0,.18,.45])]),
  crates:model([part(box(.85,.62,.8),K.butter,[-.46,.31,0]),part(box(.85,.62,.8),K.mint,[.46,.31,0]),part(box(.88,.1,.84),K.white,[-.46,.32,0]),part(box(.88,.1,.84),K.white,[.46,.32,0]),...range(7).map(i=>part(ball(.16,0),i%2?K.orange:K.cream,[-.8+i*.27,.66,(i%3-1)*.2]))]),
  banner:model([...[-.98,.98].map(x=>part(cyl(.07,.07,2.7,6),K.teal,[x,1.35,0])),...stripes(6,1.96,1.15,.12,[K.hot,K.cream],[0,1.98,0]),...range(6).map(i=>part(cyl(.163,.163,.12,8),i%2?K.cream:K.hot,[(i-2.5)*.327,1.4,0],[Math.PI/2,0,0])),...range(5).map(i=>glow(ball(.09,0),bulbs[i%4],[(i-2)*.42,2.62,0]))]),
  garland:model([...[-3.5,3.5].map(x=>part(cyl(.1,.12,3,6),K.teal,[x,1.5,0])),part(cyl(.32,.32,7,10),K.hot,[0,2.2,0],[0,0,Math.PI/2]),...range(7).map(i=>part(cyl(.35,.35,.5,10),K.butter,[-3+i,2.2,0],[0,0,Math.PI/2])),...range(12).map(i=>part(cone(.26,.6,4),[K.mint,K.cream,K.coral][i%3],[-3.2+i*.58,1.62,0],[Math.PI,0,0])),...range(9).map(i=>glow(ball(.12,0),bulbs[i%4],[-3.2+i*.8,2.62,0]))]),
  cart:model([part(box(1.6,.9,1.1),K.mint,[0,.8,0]),...stripes(6,1.62,.3,1.14,[K.white,K.coral],[0,1.1,0]),...[-.55,.55].map(x=>part(cyl(.36,.36,.12,12),K.plum,[x,.36,.6],[Math.PI/2,0,0])),...[-.55,.55].map(x=>part(cyl(.12,.12,.16,8),K.butter,[x,.36,.6],[Math.PI/2,0,0])),...[-.7,.7].map(x=>part(box(.08,1.3,.08),K.white,[x,1.9,0])),...stripes(6,1.9,.1,1.4,[K.coral,K.white],[0,2.55,0]),...range(3).flatMap(i=>[part(cone(.09,.5,6),K.cream,[-.45+i*.45,1.45,.1],[Math.PI,0,0]),part(ball(.27,1),[K.pink,K.sky,K.butter][i],[-.45+i*.45,1.85,.1])]),glow(ball(.12,0),'#ffe27a',[-.8,2.62,.6]),glow(ball(.12,0),'#ffe27a',[.8,2.62,.6])]),
  sundae:model([part(cyl(.75,.85,.3,10),K.teal,[0,.15,0]),part(cyl(.72,.34,1.3,10),K.orange,[0,.95,0]),part(tor(.68,.1,5,10),K.wood,[0,1.55,0],[Math.PI/2,0,0]),part(ball(.7,1),K.pink,[0,1.85,0],[0,0,0],[1,.7,1]),part(ball(.52,1),K.cream,[0,2.25,0],[0,.5,0],[1,.7,1]),part(ball(.32,1),K.mint,[0,2.58,0]),glow(ball(.17,1),'#ff4f6a',[.05,2.92,0])]),
  ticket:model([part(box(1.5,1,1.1),K.lilac,[0,.5,0]),part(box(1.6,.1,1.2),K.cream,[0,1.02,0]),part(box(1.5,.35,1.1),K.lilac,[0,2.05,0]),...[-.68,.68].map(x=>part(box(.12,1,1.1),K.lilac,[x,1.5,0])),part(box(1.3,.9,.06),K.plum,[0,1.5,-.2]),part(cone(1.15,.7,4),K.hot,[0,2.55,0],[0,Math.PI/4,0]),glow(box(1,.24,.04),'#ffe27a',[0,2.05,.57]),part(box(.5,.5,.04),K.butter,[0,.5,.57])]),
  bumper:model([part(cyl(.95,1,.34,12),K.plum,[0,.3,0],[0,0,0],[.85,1,1.1]),part(cyl(.8,.9,.5,10),K.coral,[0,.65,0],[0,0,0],[.85,1,1.1]),part(box(.8,.5,.2),K.butter,[0,1,-.35]),part(box(.55,.22,.4),K.white,[0,.8,.6],[.4,0,0]),part(cyl(.04,.04,1.8,5),K.cream,[0,1.6,-.6]),part(ball(.13,0),K.butter,[0,2.5,-.6]),glow(ball(.15,1),'#fff6c8',[-.4,.66,.95]),glow(ball(.15,1),'#fff6c8',[.4,.66,.95])]),
  bball:model(range(6).map(i=>part(new THREE.SphereGeometry(.95,3,8,i*TAU/6,TAU/6),[K.coral,K.white,K.butter,K.white,K.sky,K.white][i]))),
  crab:model([part(ball(.42,1),K.orange,[0,.36,0],[0,0,0],[1.35,.65,.9]),...[-1,1].flatMap(s=>[part(ball(.2,1),K.coral,[s*.72,.55,.25],[0,0,0],[1,1.15,.7]),part(cone(.1,.24,5),K.coral,[s*.8,.8,.25],[0,0,s*-.3]),part(cyl(.04,.04,.26,5),K.orange,[s*.16,.68,.2]),glow(ball(.09,1),'#fff',[s*.16,.83,.2]),part(ball(.045,0),'#301a38',[s*.16,.84,.29]),...range(3).map(i=>part(box(.4,.07,.07),K.coral,[s*.6,.2,-.24+i*.22],[0,0,s*-.6]))])]),
  pad:model([part(cyl(1,1.05,.34,14),K.teal,[0,.17,0]),part(tor(.95,.12,6,16),K.white,[0,.36,0],[Math.PI/2,0,0]),glow(cyl(.84,.84,.06,14),'#ffd95a',[0,.36,0]),glow(cyl(.55,.55,.07,14),'#ff5f9a',[0,.37,0]),glow(cyl(.26,.26,.08,14),'#fff6e6',[0,.38,0])])
};

/* ---------- the otter ---------- */
const fur='#8d5a3c',furL='#ecc9a0',furD='#744630',suit='#ffd23f',dot='#ff4f6a';
const otter=new Group(), hips=new Group();otter.add(hips);world.parent.add(otter);
const limb=(p,parts)=>{const g=mesh(model(parts));g.position.set(...p);hips.add(g);return g};
limb([0,0,0],[part(ball(.5,2),fur,[0,.88,0],[0,0,0],[.82,1.16,.72]),part(ball(.4,2),furL,[0,.9,-.13],[0,0,0],[.76,1.15,.68]),
  part(ball(.5,2),suit,[0,.5,0],[0,0,0],[.84,.44,.76]),
  part(cyl(.375,.415,.2,14,true),suit,[0,1.12,0],[0,0,0],[1.03,1,.93]),...range(9).map(i=>part(ball(.045,0),dot,[Math.sin(i*TAU/9)*.42,1.12+(i%2?.04:-.04),Math.cos(i*TAU/9)*.38])),
  ...[-1,1].flatMap(s=>[part(cone(.12,.26,4),suit,[s*.14,1.14,.41],[0,0,s*1.45],[1,1,.5]),part(box(.06,.28,.03),suit,[s*.06,.98,.42],[.1,0,s*.35]),part(box(.05,.34,.04),suit,[s*.17,1.32,.12],[-.3,0,s*.25])]),part(ball(.06,0),dot,[0,1.14,.44])]);
const head=limb([0,1.42,0],[part(ball(.36,2),fur,[0,.16,0],[0,0,0],[1.08,.92,1]),part(ball(.22,2),furL,[0,.06,-.24],[0,0,0],[1.25,.85,.9]),part(ball(.075,1),'#3a2030',[0,.15,-.45],[0,0,0],[1.3,.9,.8]),
  ...[-1,1].flatMap(s=>[part(ball(.1,1),furD,[s*.32,.38,.02],[0,0,0],[1,1,.6]),part(ball(.06,1),'#2a1626',[s*.16,.23,-.31]),part(ball(.022,0),'#ffffff',[s*.15,.255,-.365]),part(ball(.06,1),K.pink,[s*.27,.08,-.27],[0,0,0],[1,.7,.5]),...[0,1].map(k=>part(box(.24,.012,.012),K.cream,[s*.3,.04+k*.06,-.33],[0,s*.35,s*(k*.25-.05)]))]),
  ...range(5).map(i=>part(ball(.085,1),K.hot,[.27+Math.cos(i*TAU/5)*.09,.42+Math.sin(i*TAU/5)*.09,.13],[0,0,0],[1,1,.6])),part(ball(.05,0),K.butter,[.27,.42,.19])]);
const arms=[-1,1].map(s=>limb([s*.36,1.14,0],[part(cyl(.095,.075,.42,7),fur,[0,-.2,0]),part(ball(.1,1),furD,[0,-.44,0])]));
const legs=[-1,1].map(s=>limb([s*.18,.44,0],[part(cyl(.13,.1,.34,7),fur,[0,-.18,0]),part(box(.2,.09,.36),furD,[0,-.38,-.07])]));
const tail=limb([0,.5,.3],[part(cone(.17,.95,7),furD,[0,0,.42],[Math.PI/2,0,0],[1.1,1,.7])]);
const ring=limb([0,.74,0],range(10).map(i=>part(new THREE.TorusGeometry(.5,.17,8,3,TAU/10),i%2?K.white:K.hot,[0,0,0],[Math.PI/2,0,i*TAU/10],[1,.94,1])));

/* ---------- shells and confetti ---------- */
const sh=new THREE.Shape();sh.moveTo(0,-.34);sh.lineTo(-.1,-.3);for(let i=0;i<=5;i++){const a=Math.PI*(1.06-i*.224),r=.36;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)sh.quadraticCurveTo(Math.cos(a+.112)*.5,Math.sin(a+.112)*.5,x,y);else sh.lineTo(x,y)}sh.lineTo(.1,-.3);
const shellGeo=model([part(new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1,curveSegments:3}),'#ffdf7e',[0,0,-.06]),...range(5).flatMap(i=>{const a=(i-2)*.36;return[-1,1].map(z=>part(box(.035,.5,.03),'#f79a4c',[Math.sin(a)*.12,-.05+Math.cos(a)*.04,z*.1],[0,0,-a]))})]).solid;
const SH=170, shellMesh=new THREE.InstancedMesh(shellGeo,new THREE.MeshLambertMaterial({vertexColors:true,emissive:'#7a4a10',emissiveIntensity:.8}),SH);shellMesh.frustumCulled=false;world.add(shellMesh);
const BITS=90, bitMesh=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.14),new THREE.MeshBasicMaterial(),BITS), bits=range(BITS).map(()=>({life:0,p:new Vector3(),v:new Vector3()}));bitMesh.frustumCulled=false;scene.add(bitMesh);
range(BITS).forEach(i=>{bitMesh.setMatrixAt(i,mx.makeScale(0,0,0));bitMesh.setColorAt(i,cc.set('#fff'))});let bitI=0;
function burst(x,y,z,n,cs,pow=5){for(let i=0;i<n;i++){const b=bits[bitI];b.life=.5+Math.random()*.5;b.p.set(x,y,z);b.v.set((Math.random()-.5)*pow,Math.random()*pow,(Math.random()-.5)*pow);bitMesh.setColorAt(bitI,cc.set(cs[i%cs.length]));bitI=(bitI+1)%BITS}bitMesh.instanceColor.needsUpdate=true}

/* ---------- zones ---------- */
const ZL=400, zones=[
  {name:'Golden midway',top:'#3f9fe6',mid:'#ff9f9c',bot:'#ffc777',sea:'#1fa9b8',sunc:'#fff0b0',sky:'#fff4e6',gnd:'#e2a0a8',sun:'#ffdca8',hi:.78,si:.42,night:0,far:'#ffe9dd',cloud:'#fff0e2',props:['boothA','brolly','boothB','balloons','boothC','brolly'],over:'flags',full:['cart','sundae','ticket'],low:['hurdle','castle','crates']},
  {name:'Sunset rides',top:'#6d4fc0',mid:'#ff7ba8',bot:'#ffb26b',sea:'#6a6fd0',sunc:'#ffe28a',sky:'#ffd6dc',gnd:'#a668a8',sun:'#ffa070',hi:.74,si:.44,night:.45,far:'#e79ac4',cloud:'#ffa3b0',props:['carousel','tent','cups','boothA','tent'],over:'lights',full:['ticket','sundae','cart'],low:['hurdle','crates','hurdle']},
  {name:'Lantern night',top:'#141650',mid:'#43358f',bot:'#a65fb0',sea:'#263488',sunc:'#ffeed0',sky:'#b9b4ff',gnd:'#6f58b0',sun:'#c9b8ff',hi:.8,si:.26,night:1,far:'#7a62b8',cloud:'#6a55ac',props:['jelly','lamps','star','jelly','tent','lamps'],over:'lights',full:['cart','sundae','ticket'],low:['castle','hurdle','crates']}];
const zoneAt=s=>zones[Math.floor(Math.max(0,s)/ZL)%3];
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), ca=new Color(), cb=new Color();
const mixc=(o,a,b,t)=>o.copy(ca.set(a)).lerp(cb.set(b),t);
function paint(dist){
  const n=Math.floor(dist/ZL), t=clamp((dist-n*ZL)/45,0,1), a=n?zones[(n-1)%3]:zones[0], b=zones[n%3];
  for(const k of ['top','mid','bot','sea','sunc'])mixc(U[k].value,a[k],b[k],t);
  fog.color.copy(U.bot.value).lerp(U.mid.value,.35);mixc(hemi.color,a.sky,b.sky,t);mixc(hemi.groundColor,a.gnd,b.gnd,t);mixc(sun.color,a.sun,b.sun,t);
  hemi.intensity=lerp(a.hi,b.hi,t);sun.intensity=lerp(a.si,b.si,t);U.night.value=lerp(a.night,b.night,t);mats.halo.opacity=U.night.value*.12;
  mixc(farMat.color,a.far,b.far,t);clouds.forEach(c=>mixc(c.material.color,a.cloud,b.cloud,t));farLights.color.setScalar(.75+.25*U.night.value);
}
const signs=zones.map(z=>{const c=document.createElement('canvas');c.width=1024;c.height=200;const t=new THREE.CanvasTexture(c);const draw=()=>{const x=c.getContext('2d');x.fillStyle='#ff5f6d';x.fillRect(0,0,1024,200);x.fillStyle='#fff6e6';x.fillRect(14,14,996,172);x.fillStyle='#c93656';x.font='92px Chango,"Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(z.name,512,106,940);t.needsUpdate=true};draw();document.fonts?.load('92px Chango').then(draw,()=>{});return new THREE.MeshBasicMaterial({map:t})});
const archM=model([...[-4.1,4.1].flatMap(x=>range(7).map(i=>part(cyl(.32,.32,.85,10),i%2?K.white:K.coral,[x,.42+i*.85,0]))),part(box(7.6,1.7,.3),K.teal,[0,5.2,-.1]),...[-4.1,4.1].map(x=>part(ball(.5,1),K.butter,[x,6.2,0])),...range(17).map(i=>glow(ball(.12,0),bulbs[i%4],[-3.75+i*.47,6.15,.1])),...range(17).map(i=>glow(ball(.12,0),bulbs[(i+2)%4],[-3.75+i*.47,4.3,.1]))]);

/* ---------- course ---------- */
const things=[], obs=[], shells=[], pool={};
const take=n=>{const o=(pool[n]=pool[n]||[]).pop()||mesh(M[n]);o.rotation.set(0,0,0);o.scale.setScalar(1);o.visible=true;world.add(o);return o};
const drop=(n,o)=>{world.remove(o);pool[n].push(o)};
const speedAt=s=>11+14*(1-Math.exp(-s/1500));
const pick=a=>a[Math.floor(Math.random()*a.length)];
function prop(n,x,s,ry=0,spin=0){const o=take(n);o.position.set(x,0,-s);o.rotation.y=ry;things.push({n,o,s,spin});return o}
const kinds={low:{y0:0,y1:.68,hl:.35,hw:.85},high:{y0:1.18,y1:2.7,hl:.2,hw:.85},full:{y0:0,y1:2.5,hl:.55,hw:.72}};
function put(kind,name,lane,s,extra){const o=take(name);o.position.set(lane*LW,0,-s);const b={...kinds[kind],kind,n:name,o,x:lane*LW,s,lane,t:Math.random()*9,...extra};obs.push(b);return b}
const line=(lane,a,n,y=.75,gap=1.5)=>{for(let i=0;i<n;i++)shells.push({x:lane*LW,y,s:a+i*gap})};
const arc=(lane,s,v)=>{for(let i=-2;i<=2;i++)shells.push({x:lane*LW,y:.75+1.45*(1-(i/2.9)**2),s:s+i*v*.105})};
let nextS,nextProp,nextOver,nextZone,lastLane,lastPat,rowN;
function resetCourse(from){
  for(const t of things.splice(0))t.arch?world.remove(t.o):drop(t.n,t.o);for(const b of obs.splice(0))drop(b.n,b.o);shells.length=gaps.length=0;
  nextProp=[from-6,from-3];nextOver=from+10;nextZone=(Math.floor(from/ZL)+1)*ZL;nextS=from+34;lastLane=0;lastPat='';rowN=0;rowHead=Math.floor((from-9)/ROW);
}
const lesson=[
  ()=>{put('full','cart',0,nextS);put('low','hurdle',-1,nextS);line(1,nextS-6,6);return{h:0,lane:1}},
  ()=>{for(const l of [-1,0,1])put('low','hurdle',l,nextS);arc(0,nextS,11);arc(1,nextS,11);return{h:1,lane:0}},
  ()=>{put('high','garland',0,nextS,{hw:3.4});for(const l of [-1,0,1])line(l,nextS-2,4,.4,1.3);return{h:2,lane:0}}];
const hints=[];
function spawnRow(){
  let s=nextS;const v=speedAt(s),d=clamp(s/2200,0,1),Z=zoneAt(s),zi=zones.indexOf(Z);
  if(!learned&&rowN<3){const r=lesson[rowN]();hints.push({s,h:r.h});lastLane=r.lane;rowN++;nextS+=26;return}
  rowN++;
  if(nextZone-s<14&&nextZone-s>-10){line(lastLane,s,6);nextS=nextZone+12;return}
  const opts=[['single',3-2*d],['double',2+d],['wall',.6+2*d],['garland',.9],['pad',.85],['gapAll',zi===0?.7:1.1],['gaps',zi===2?1.6:.8],['crab',zi===1?.5:1.1],['ball',zi===0?1.3:.7],['bumper',zi===1?2.6:zi===2?.8:0]].filter(o=>o[0]!==lastPat);
  let r=Math.random()*opts.reduce((a,o)=>a+Math.max(0,o[1]),0),p='single';for(const o of opts){r-=Math.max(0,o[1]);if(r<=0){p=o[0];break}}
  lastPat=p;if(p==='gaps')s+=v*.27;
  const lanes=[-1,0,1].sort(()=>Math.random()-.5);let safe=lanes[0],after=0;
  // keep the clear lane one swipe away once the pace picks up
  if(Math.abs(safe-lastLane)>1&&(d>.35||Math.random()<.5)){const i=lanes.indexOf(0);[lanes[0],lanes[i]]=[lanes[i],lanes[0]];safe=0}
  const run=()=>line(safe,s-v*.32,5,.75,v*.13);
  const lowIn=l=>{put('low',pick(Z.low),l,s);arc(l,s,v)}, highIn=l=>{put('high','banner',l,s);line(l,s-2.4,4,.4,1.6)};
  if(p==='single'){const f=Math.random()<.6;put(f?'full':'low',pick(f?Z.full:Z.low),lanes[1],s);run()}
  if(p==='double'){put('full',pick(Z.full),lanes[1],s);put('full',pick(Z.full),lanes[2],s);const k=Math.random();if(k<.3+d*.2)lowIn(safe);else if(k<.5+d*.2)highIn(safe);else run()}
  if(p==='wall'){const k=Math.random()<.5;(k?lowIn:highIn)(safe);k?put('high','banner',lanes[1],s):put('low',pick(Z.low),lanes[1],s);put('full',pick(Z.full),lanes[2],s)}
  if(p==='garland'){put('high','garland',0,s,{hw:3.4});line(safe,s-3,5,.4,1.5)}
  if(p==='gapAll'){const L=clamp(v*.24,2.6,4.6);for(const l of [-1,0,1])gaps.push({lane:l,a:s-L/2,b:s+L/2});arc(safe,s,v)}
  if(p==='gaps'){const L=v*.55;for(const l of [lanes[1],lanes[2]])gaps.push({lane:l,a:s-L/2,b:s+L/2});line(safe,s-L/2,6,.75,L/5);after=L/2}
  if(p==='crab'){put('low','crab',0,s,{y1:.62,hw:.62,move:'crab'});arc(safe,s,v)}
  if(p==='ball'){put('full','bball',lanes[1],s,{y1:1.9,hl:.6,move:'roll'});if(Math.random()<.35+d*.4)put('full','bball',lanes[2],s,{y1:1.9,hl:.6,move:'roll'});run()}
  if(p==='bumper'){const free=Math.random()<.5?-1:1;put('full','bumper',-free/2,s,{y1:1.9,hl:.75,hw:.68,move:'bump',home:-free/2*LW});if(d>.4&&Math.random()<.4)lowIn(free);else line(free,s-v*.32,5,.75,v*.13);safe=free}
  if(p==='pad'){const T=2*11.6/13,D=v*T,o=take('pad');o.position.set(safe*LW,0,-s);obs.push({n:'pad',kind:'pad',o,x:safe*LW,s,hw:.95,hl:.8,y0:0,y1:.5,lane:safe,t:0});
    for(let i=1;i<14;i++){const t=T*i/14.5;shells.push({x:safe*LW,y:.8+11.6*t-6.5*t*t,s:s+v*t})}
    for(const l of lanes)if(l!==safe)put('low',pick(Z.low),l,s);put('full',pick(Z.full),safe,s+D*.4);put('full',pick(Z.full),pick([lanes[1],lanes[2]]),s+D*.4);after=D}
  lastLane=safe;nextS=s+after+v*lerp(1.32,.84,d)*(.95+Math.random()*.25);
}
function extend(dist){
  while(nextS<dist+102)spawnRow();
  for(const e of [0,1])while(nextProp[e]<dist+104){const s=nextProp[e],Z=zoneAt(s),n=pick(Z.props),x=e?1:-1;
    if(Math.abs(((s+ZL/2)%ZL)-ZL/2)>3)prop(n,x*(n==='carousel'||n==='cups'||n==='tent'?6.6:n==='jelly'?4.6:6),s,n==='jelly'?(e?0:Math.PI):-x*.95,n==='carousel'?.6:n==='cups'?-.8:0);
    if(Math.random()<.16&&Z!==zones[0])prop('tower',x*13.5,s);nextProp[e]+=6.4+Math.random()*2.6}
  while(nextOver<dist+100){if(Math.abs(((nextOver+ZL/2)%ZL)-ZL/2)>8)prop(zoneAt(nextOver).over,0,nextOver);nextOver+=17}
  while(nextZone<dist+102){const o=mesh(archM),b=new Mesh(new THREE.PlaneGeometry(7.4,1.45),signs[Math.floor(nextZone/ZL)%3]);b.position.set(0,5.2,.08);o.add(b);o.position.z=-nextZone;world.add(o);things.push({arch:1,o,s:nextZone});nextZone+=ZL}
}

/* ---------- game state ---------- */
let state='menu',dist=0,shellN=0,ringOn=true,ringFill=0,streak=0,streakT=0,lane=0,px=0,py=0,vy=0,grav=26,ground=true,slideT=0,wantJump=0,wantSlide=false,safeT=0,slow=1,zoneN=0,deadT=0,deadKind='',camT=0,time=0,shake=0,flip=0,fallen=false,cd=0,floatT=0;
const RING_COST=40;
const show=(id,on)=>$(id).hidden=!on;
function banner(t){const b=$('banner');b.textContent=t;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
function hudRing(){show('ringbar',!ringOn);$('ringtxt').hidden=!ringOn;$('ringrow').classList.toggle('off',!ringOn);$('ringbar').firstElementChild.style.width=ringFill/RING_COST*100+'%'}
const score=()=>Math.floor(dist)+shellN*5;
function begin(){
  dist=shellN=ringFill=0;ringOn=true;lane=px=py=vy=0;grav=26;ground=true;slideT=0;wantJump=0;wantSlide=false;safeT=0;slow=1;zoneN=Math.floor(dist/ZL);deadT=0;fallen=false;flip=0;streak=0;shake=0;floatT=0;hints.length=0;
  resetCourse(dist);extend(dist);layPier(dist);hudRing();$('shells').textContent=shellN;ring.visible=ringOn;otter.rotation.set(0,otter.rotation.y,0);
  for(const p of ['menu','over','paused','hint','count'])show(p,false);show('hud',true);show('pause',true);
  state='run';snd.start();snd.mood(zoneN%3);camT=Math.min(camT,.35);if(learned)banner(zones[0].name);
  document.activeElement?.blur?.();
}
function pause(){if(state!=='run'&&state!=='count')return;state='paused';show('count',false);show('paused',true);show('pause',false);snd.rest()}
function resume(){if(state!=='paused')return;show('paused',false);show('pause',true);state='count';cd=3;$('count').textContent=3;show('count',true)}
function menu(){state='menu';for(const p of ['over','paused','hud','pause','hint'])show(p,false);show('menu',true);snd.rest();dist=0;resetIdle()}
function resetIdle(){otter.rotation.y=Math.PI;lane=px=py=vy=0;ground=true;slideT=0;fallen=false;ringOn=true;ring.visible=true;resetCourse(0);nextS=1e9;extend(0);layPier(0)}
function hit(b){
  if(safeT>0)return;
  shake=calm?0:.5;try{navigator.vibrate?.(60)}catch{}
  if(b){b.fly=new Vector3((b.x-px)*2+(Math.random()-.5)*3,8,-9);burst(px,py+.9,-.6,14,[K.butter,K.coral,K.white],7)}
  if(ringOn){ringOn=false;ringFill=0;safeT=1.8;slow=.55;ring.visible=false;burst(px,py+.8,0,22,[K.hot,K.white],9);snd.fx('pop');banner('Ring popped!');hudRing();return true}
  die('hit');
}
function die(k){state='dead';deadKind=k;deadT=0;snd.rest();show('pause',false);show('hint',false);if(k==='hit'){vy=6;snd.fx('pop')}snd.fx('end')}
function finish(){
  state='over';const n=score(),top=n>best;if(top){best=n;store.set('best',n)}
  $('overT').textContent=deadKind==='fall'?'Otter overboard':'Wiped out';$('final').textContent=n.toLocaleString();$('bestline').textContent=top?'New best score':'Best '+best.toLocaleString();$('fm').textContent=Math.floor(dist).toLocaleString();$('fs').textContent=shellN.toLocaleString();
  show('over',true);$('again').focus({preventScroll:true});
}
function act(a){
  if(state!=='run')return;
  if(a==='left'||a==='right'){const n=clamp(lane+(a==='left'?-1:1),-1,1);if(n!==lane){lane=n;snd.fx('lane')}}
  if(a==='up'){wantJump=.16;wantSlide=false}
  if(a==='down'){if(ground){slideT=.72;snd.fx('slide')}else{vy=Math.min(vy,-17);grav=26;wantSlide=true;floatT=0}}
}
const hintArt=(r,dx,dy)=>`<svg viewBox="0 0 84 84" style="--dx:${dx}px;--dy:${dy}px" aria-hidden="true"><g transform="rotate(${r} 42 42)"><path d="M42 10 70 40H54v32H30V40H14z" fill="#fff6e6" stroke="#ff5f6d" stroke-width="5" stroke-linejoin="round"/></g></svg>`;
const hintText=coarse?['Swipe right to dodge','Swipe up to jump','Swipe down to slide']:['Press → to dodge','Press ↑ to jump','Press ↓ to slide'];

function step(dt){
  const v=speedAt(dist)*slow;slow=Math.min(1,slow+dt*.35);dist+=v*dt;safeT=Math.max(0,safeT-dt);wantJump=Math.max(0,wantJump-dt);
  px+=clamp((lane*LW-px)*(1-Math.exp(-17*dt)),-20*dt,20*dt);
  if(wantJump&&ground){vy=9.3;grav=26;ground=false;slideT=0;wantJump=0;snd.fx('jump')}
  const pl=Math.round(px/LW), over=gapAt(pl,dist-.4)&&gapAt(pl,dist+.4);
  if(ground&&over){
    if(safeT<=0&&ringOn){hit();vy=9.5;ground=false;grav=22;snd.fx('splash');burst(px,-.4,0,16,['#bff4ff',K.white,K.sky],8)}
    else if(safeT<=0){ground=false;fallen=true;vy=-1}
  }
  if(!ground){vy-=grav*dt;py+=vy*dt;floatT=Math.max(0,floatT-dt);
    if(fallen){if(py<-2.6){burst(px,-2,0,30,['#bff4ff',K.white,K.sky],11);snd.fx('splash');die('fall');return}}
    else if(py<=0){py=0;vy=0;grav=26;ground=true;flip=0;floatT=0;if(wantSlide){slideT=.72;wantSlide=false;snd.fx('slide')}}}
  slideT=Math.max(0,slideT-dt);
  if(fallen)return;
  const h=slideT>0?.62:1.35;
  for(const b of obs){
    if(b.fly||b.used||Math.abs(b.s-dist)>4)continue;
    if(Math.abs(b.s-dist)<b.hl+.25&&Math.abs(b.x-px)<b.hw+.26&&py+.08<b.y1&&py+h>b.y0){
      if(b.kind==='pad'){if(py<.5){b.used=1;vy=11.6;py=.3;grav=13;ground=false;slideT=0;floatT=1.6;flip=1;snd.fx('boing');burst(px,.4,0,10,[K.butter,K.hot,K.white],5)}}
      else{hit(b);if(state!=='run')return}
    }
  }
  streakT-=dt;if(streakT<0)streak=0;
  for(let i=shells.length;i--;){const c=shells[i];if(c.s<dist-6){shells.splice(i,1);continue}
    if(Math.abs(c.s-dist)<.75&&Math.abs(c.x-px)<.95&&c.y>py-.25&&c.y<py+1.75){shells.splice(i,1);shellN++;streakT=.8;snd.fx('shell',streak++);burst(c.x,c.y,-.2,3,['#ffe9a0',K.white],3);
      if(!ringOn&&++ringFill>=RING_COST){ringOn=true;ring.visible=true;ringFill=0;snd.fx('ring');banner('New ring!')}
      $('shells').textContent=shellN;hudRing()}}
  const z=Math.floor(dist/ZL);if(z!==zoneN){zoneN=z;snd.mood(z%3);snd.fx('zone');banner(zones[z%3].name)}
  if(hints.length){const H=hints[0];if(H.s<dist-1){hints.shift();show('hint',false);if(!hints.length&&H.h===2&&!learned){learned=true;store.set('learned',true)}}else if(H.s-dist<17&&$('hint').hidden){$('hint').innerHTML=hintArt([90,0,180][H.h],[16,0,0][H.h],[0,-16,16][H.h])+hintText[H.h];show('hint',true)}}
  extend(dist);layPier(dist);
  for(let i=obs.length;i--;)if(obs[i].s<dist-8){drop(obs[i].n,obs[i].o);obs.splice(i,1)}
  for(let i=things.length;i--;)if(things[i].s<dist-12){const t=things[i];t.arch?world.remove(t.o):drop(t.n,t.o);things.splice(i,1)}
  for(let i=gaps.length;i--;)if(gaps[i].b<dist-12)gaps.splice(i,1);
}

function animate(dt){
  time+=dt;U.t.value=time;world.position.z=dist;sea.material.uniforms.off.value=dist;paint(dist);
  for(const t of things)if(t.spin)t.o.rotation.y+=t.spin*dt;
  for(const b of obs){
    if(b.fly){b.fly.y-=20*dt;b.o.position.addScaledVector(b.fly,dt);b.o.rotation.x-=7*dt;b.o.rotation.z+=4*dt;continue}
    if(b.move==='crab'){b.t+=dt*1.5;b.x=Math.sin(b.t)*LW*1.1;b.o.position.x=b.x;b.o.position.y=Math.abs(Math.sin(time*13))*.1;b.o.rotation.z=Math.sin(time*13)*.08}
    if(b.move==='bump'){b.t+=dt*2.1;const x=b.home+Math.cos(b.t)*LW/2;b.o.rotation.y=(x-b.x)/Math.max(dt,.001)*.18;b.x=x;b.o.position.x=x}
    if(b.move==='roll'){const a=Math.max(0,b.s-dist)*.22;b.o.position.set(b.x,.95+Math.abs(Math.sin(a*1.6))*.35,-(b.s+a));b.o.rotation.x=-a*1.2;b.o.rotation.z=.5}
    if(b.kind==='pad')b.o.scale.y=1+Math.sin(time*7)*.14;
  }
  const n=Math.min(SH,shells.length);for(let i=0;i<n;i++){const c=shells[i];qu.setFromAxisAngle(v3.set(0,1,0),time*3+c.s*.25);mx.compose(v3.set(c.x,c.y+Math.sin(time*4+c.s)*.06,-c.s),qu,sc.setScalar(.92));shellMesh.setMatrixAt(i,mx)}shellMesh.count=n;shellMesh.instanceMatrix.needsUpdate=true;
  bits.forEach((b,i)=>{if(b.life<=0)return;b.life-=dt;b.v.y-=14*dt;b.p.addScaledVector(b.v,dt);b.p.z+=(state==='run'?speedAt(dist)*.5:0)*dt;qu.setFromEuler(new Euler(time*9+i,i,time*5));mx.compose(b.p,qu,sc.setScalar(Math.max(0,Math.min(1,b.life*2.500))));bitMesh.setMatrixAt(i,mx)});bitMesh.instanceMatrix.needsUpdate=true;
  // otter pose
  const run=state==='run',idle=state==='menu',ph=time*(9+speedAt(dist)*.35),k=1-Math.exp(-14*dt),to=(o,p,x)=>o[p]+=(x-o[p])*k;
  otter.position.set(px,py,0);
  if(state!=='paused'){
    to(otter.rotation,'y',idle?Math.PI+Math.sin(time*1.3)*.3:clamp((px-lane*LW)*.32,-.6,.6));
    const sl=slideT>0&&ground&&!idle;
    to(hips.rotation,'x',sl?-1.36:run?(ground?-.16:floatT>0?-.55:.08):0);to(hips.position,'y',sl?.42:idle?Math.abs(Math.sin(time*4))*.1:run&&ground?Math.abs(Math.sin(ph))*.13:0);to(hips.position,'z',sl?.7:0);to(hips.rotation,'z',idle?Math.sin(time*4)*.1:(px-lane*LW)*.12);
    if(flip>0){flip=Math.max(0,flip-dt*1.5);hips.rotation.x=-.4-(1-flip)*TAU;if(!flip)hips.rotation.x=-.4}
    const sw=Math.sin(ph);
    legs.forEach((l,i)=>to(l.rotation,'x',idle?0:sl?-.2+sw*.2:ground?(i?1:-1)*sw*1.05:floatT>0?.7+(i?1:-1)*sw*.35:(i?-.9:.5)));
    arms.forEach((a,i)=>{const s=i?1:-1;to(a.rotation,'x',idle?0:sl?2.9:ground?(i?-1:1)*sw*1.1:floatT>0?.2:1.6);to(a.rotation,'z',idle?(i?2.5+Math.sin(time*7)*.35:-.9):sl?s*.2:floatT>0?s*(1.5+Math.sin(time*16)*.35):s*.5)});
    tail.rotation.x=.35+Math.sin(ph*.5)*.12;tail.rotation.y=Math.sin(idle?time*5:ph*.5)*.4;
    ring.rotation.z=Math.sin(ph)*.08;ring.position.y=.74+Math.cos(ph*2)*.025;ring.scale.setScalar(ringOn?1+Math.sin(ph*2)*.02:1);
    head.rotation.z=idle?Math.sin(time*2)*.12:0;to(head.rotation,'x',sl?1:floatT>0?.4:0);
  }
  otter.visible=!(safeT>0&&run&&Math.sin(time*32)<-.25);
  // backdrop
  wheel.rotation.z=wheelL.rotation.z=time*.08;cabs.forEach((c,i)=>{const a=i*TAU/12+time*.08;c.position.set(wheel.position.x+Math.cos(a)*25,wheel.position.y+Math.sin(a)*25,-204)});clouds.forEach((c,i)=>c.position.x=((-240+i*82+time*1.2+290)%580)-290);
  // camera: portrait looks from further back so three lanes always fit
  const tall=clamp(1.25-cam.aspect,0,.8);camT+=((idle?0:1)-camT)*(1-Math.exp(-3.4*dt));
  shake=Math.max(0,shake-dt);const q=shake*.35;
  const m=camT, fx=px*(.62+tall*.3), gy=Math.max(0,py)*.42;
  cam.position.set(lerp(0,fx,m)+Math.sin(time*61)*q,lerp(1.75,3.75+tall*.75+gy,m)+Math.cos(time*53)*q,lerp(4.3+tall*1.9,5.6+tall*1.9,m));
  cam.lookAt(lerp(0,fx*.92,m),lerp(1.35+tall*.1,1.15+gy*.7,m),lerp(-2,-7,m));
  const f=lerp(52,60+tall*13,m)+(run&&!calm?(speedAt(dist)-11)*.35:0);if(Math.abs(f-cam.fov)>.01){cam.fov=f;cam.updateProjectionMatrix()}
  far.position.x=cam.position.x*.9;sky.position.copy(cam.position);sea.position.x=0;
}

let W=0,H=0,quality=Math.min(devicePixelRatio||1,2);
function size(){const b=$('stage');W=b.clientWidth||innerWidth;H=b.clientHeight||innerHeight;R.setPixelRatio(quality);R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
const ro=new ResizeObserver(size);ro.observe($('stage'));size();

function tick(dt){
  if(state==='run'){const n=Math.ceil(dt/.0125);for(let i=0;i<n&&state==='run';i++)step(dt/n);$('score').textContent=score().toLocaleString()}
  if(state==='count'){const a=Math.ceil(cd);cd-=dt*1.5;const b=Math.ceil(cd);if(b!==a)$('count').textContent=b;if(cd<=0){show('count',false);state='run';snd.start()}}
  if(state==='dead'){deadT+=dt;if(deadKind==='hit'){vy-=20*dt;py=Math.max(.1,py+vy*dt);if(py>.1){hips.rotation.x+=9*dt}}else py-=2*dt;if(deadT>1.15)finish()}
}
let last=0,slowN=0,seen=0;
function frame(t){
  requestAnimationFrame(frame);const raw=(t-last)/1000;last=t;if(raw<=0)return;const dt=Math.min(raw,.05);
  if(state==='run'&&raw<.25){seen++;if(raw>.024)slowN++;if(seen>=90){if(slowN>45){if(quality>1.2){quality=Math.max(1,quality*.75);size()}else if(R.shadowMap.enabled){R.shadowMap.enabled=false;sun.castShadow=false;scene.traverse(o=>{if(o.material&&!Array.isArray(o.material))o.material.needsUpdate=true})}else if(quality>.7){quality=.7;size()}}seen=slowN=0}}
  tick(dt);if(state!=='paused'&&state!=='over')animate(dt);
  R.render(scene,cam);
}

/* ---------- controls ---------- */
const touches=new Map(), stage=$('stage');
const THRESH=()=>clamp(Math.min(W,H)*.055,18,34);
addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY,axis:''})});
addEventListener('pointermove',e=>{const p=touches.get(e.pointerId);if(!p)return;const pts=e.getCoalescedEvents?.()||[],list=pts.length?pts:[e];
  for(const c of list){const dx=c.clientX-p.x,dy=c.clientY-p.y,ax=Math.abs(dx),ay=Math.abs(dy);if(Math.max(ax,ay)<THRESH())continue;const a=ax>ay?(dx<0?'left':'right'):(dy<0?'up':'down');
    // one gesture fires once per direction, so a long swipe never double-steps; turning mid-swipe chains moves
    if(a!==p.axis){act(a);p.axis=a}p.x=c.clientX;p.y=c.clientY}});
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>touches.delete(e.pointerId));
for(const n of ['touchmove','gesturestart'])document.addEventListener(n,e=>e.cancelable&&e.preventDefault(),{passive:false});
addEventListener('contextmenu',e=>e.preventDefault());
const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',Space:'up',ArrowDown:'down',KeyS:'down'};
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='KeyM'){toggle();return}
  if(e.code==='KeyP'||e.code==='Escape'){state==='paused'?resume():pause();return}
  const onBtn=document.activeElement?.tagName==='BUTTON';
  if((e.code==='Space'||e.code==='Enter')&&!onBtn&&!e.repeat){if(state==='menu'){e.preventDefault();begin();return}if(state==='over'){e.preventDefault();begin();return}if(state==='paused'){e.preventDefault();resume();return}}
  if(keys[e.code]&&state==='run'){e.preventDefault();if(!e.repeat)act(keys[e.code])}
});
function toggle(){muted=!muted;store.set('muted',muted);snd.mute(muted);paintMute()}
function paintMute(){$('waves').toggleAttribute('hidden',muted);$('cross').toggleAttribute('hidden',!muted);$('mute').setAttribute('aria-pressed',muted);$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')}
paintMute();$('mute').onclick=()=>{toggle();$('mute').blur()};$('pause').onclick=pause;$('resume').onclick=resume;$('again').onclick=()=>begin();$('play').onclick=()=>begin();$('quit').onclick=()=>{show('paused',false);deadKind='hit';finish();$('overT').textContent='Run ended'};
document.addEventListener('visibilitychange',()=>document.hidden&&pause());addEventListener('blur',()=>pause());
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()});

resetIdle();$('play').disabled=false;$('play').textContent='Play';
requestAnimationFrame(t=>{last=t;requestAnimationFrame(frame)});
}
boot();
}
