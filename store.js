import * as T from './vendor/three.module.js';

// 매장 단위는 m. 각 업무 영역별로 배치해 클릭 범위와 상태 표시를 함께 관리한다.
export function buildStore(scene, _product) {
  const zones = {};
  for (const name of ['pos','stock','fresh','cold','parcel','warehouse','boxes','lockerRow']) {
    const group = new T.Group();
    group.name = name;
    scene.add(group);
    zones[name] = group;
  }
  const {pos,stock,fresh,cold,parcel,warehouse,boxes} = zones;
  const room = new T.Group();
  scene.add(room);
  scene.background = new T.Color(0xade1ff);
  const overhead=new T.HemisphereLight(0xfff7eb,0xe7c3bf,1.67);
  scene.add(overhead);
  const sun = new T.DirectionalLight(0xffefd6,1.85);
  sun.position.set(-4.5,7.2,4.3)
  sun.castShadow=true
  const size=innerWidth<740?768:1024
  sun.shadow.mapSize.set(size,size)
  Object.assign(sun.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.18,far:19})
  sun.shadow.normalBias=.012
  sun.shadow.bias=-.00035
  const rim=new T.DirectionalLight('#ffdfb4',.54)
  rim.position.set(2.8,4.4,-4.2)
  scene.add(rim)
  const fill=new T.PointLight('#ffe3c8',.93,2.25,1.55)
  fill.position.set(-.61,1.69,3.66)
  scene.add(fill)
  scene.add(sun);
  const bounce = new T.DirectionalLight(0xe0f5ff,0.83);
  bounce.position.set(4,3,-4);
  scene.add(bounce);

  const cream='#fff5db', orange='#ff8528', teal='#159778', ink='#344055', metal='#b1b3bb';
  const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1,12,8);
  const facet = new T.IcosahedronGeometry(1,0);
  const white = new T.MeshStandardMaterial({roughness:.76});
  const lit = new T.MeshBasicMaterial();
  const batches = new Map();
  const dummy = new T.Object3D();
  function add(parent,geo,mat,matrix,color) {
    const key = [parent.id,geo.id,mat.id].join('/');
    if (!batches.has(key)) batches.set(key,{parent,geo,mat,items:[]});
    batches.get(key).items.push([matrix.clone(),color]);
  }
  function shape(parent,x,y,z,w,h,d,color,geo=cube,mat=white,tilt=0) {
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    dummy.rotation.set(tilt,0,0);
    dummy.updateMatrix();
    add(parent,geo,mat,dummy.matrix,color);
  }
  function paint(w,h,draw) {
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }
  function plane(parent,x,y,z,w,h,map,angle=0,flat=false) {
    const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    o.position.set(x,y,z);
    if(flat) o.rotation.x=-Math.PI/2;
    else o.rotation.y=angle;
    parent.add(o);
    return o;
  }
  function sign(parent,x,y,z,w,h,title,bg=teal,fg='white',yaw=0,round=false) {
    const width=Math.round(160*w/h);
    const map=paint(width,160,(c,a,b)=>{
      c.fillStyle=bg;
      c.beginPath(); c.roundRect(0,0,a,b,round?80:8); c.fill();
      c.fillStyle=fg;
      if(round) {
        c.strokeStyle=teal; c.lineWidth=9; c.stroke();
        c.fillStyle=orange;
        c.beginPath(); c.arc(96,80,43,0,Math.PI*2); c.fill();
        c.fillStyle=cream; c.font='bold 64px sans-serif'; c.textAlign='center'; c.fillText('♥',96,104);
        c.fillStyle=fg;
      }
      c.textBaseline='middle'; c.textAlign='center';
      c.font='900 97px Town,"Apple SD Gothic Neo",sans-serif';
      c.fillText(title,a/2+(round?50:0),84,a-(round?235:30));
    });
    return plane(parent,x,y,z,w,h,map,yaw);
  }
  const shadowMap=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#64382872');g.addColorStop(.58,'#64382848');g.addColorStop(1,'#64382800');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  function shade(x,z,w,d,y=.006) { plane(room,x,y,z,w,d,shadowMap,0,true); }
  function tile(y,base,line) {
    const map=paint(256,256,c=>{
      c.fillStyle=base;c.fillRect(0,0,256,256);
      c.strokeStyle=line;c.lineWidth=4;c.strokeRect(0,0,256,256);
      c.strokeStyle='#ffffff9a';c.lineWidth=2;c.strokeRect(3,3,250,250);
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(14,15);
    const panel=new T.Mesh(new T.PlaneGeometry(10.1,11.1),new T.MeshStandardMaterial({map,roughness:.68}));
    panel.position.y=y;panel.receiveShadow=!y;
    panel.rotation.x=y?Math.PI/2:-Math.PI/2;
    room.add(panel);
  }
  tile(0,'#ffe7ca','#dcbfa3');
  tile(3.6,'#fff1dd','#ddcdbf');
  for(const z of [-5.55,5.55]) {
    shape(room,0,1.8,z,10,3.6,.1,'#fff1da');
    shape(room,0,2.47,z,10,.32,.13,teal);
    shape(room,0,3.1,z,10,.125,.13,orange);
    shape(room,0,.09,z,10,.18,.15,metal);
  }
  shape(room,5.05,1.8,0,.1,3.6,11,'#fff1da');
  shape(room,4.99,2.47,0,.06,.32,11,teal);
  shape(room,4.99,3.1,0,.06,.125,11,orange);
  for (const x of [-3.3,0,3.3]) for (const z of [-4,-1.4,1.35,4]) {
    shape(room,x,3.56,z,1.52,.06,.54,metal);
    shape(room,x,3.52,z,1.45,.04,.48,'#fffdf0',cube,lit);
  }
  // 통유리 너머의 가로수길
  shape(room,-5,.18,0,.1,.36,11,cream);
  for(let i=0;i<=6;i++) shape(room,-5,1.8,-5.5+i*11/6,.095,3.6,.075,ink);
  for(const y of [.37,2.85,3.55]) shape(room,-5,y,0,.1,.085,11,ink);
  shape(room,-11,-.1,0,12,.15,45,'#ceddd6');
  shape(room,-10,-.01,0,4,.05,45,'#8d99ab');
  for(let i=-6;i<=6;i++) {
    const z=i*3.4;
    shape(room,-10,.025,z,.1,.02,1.65,cream);
    shape(room,-15,1.5,z,3,6+i%3,3.25,['#ffdab3','#e6dcff','#f1f7ff'][Math.abs(i)%3]);
    for(let j=0;j<3;j++) shape(room,-13.46,1+j*1.4,z,.08,.78,2.5,'#87bddc');
    shape(room,-7,.61,z,.2,1.4,.2,'#aa744b');
    shape(room,-7,1.86,z,1.04,1.17,1,'#8fc551',facet);
    shape(room,-6.57,1.64,z+.44,.67,.73,.73,'#b8da61',facet);
    shape(room,-7.21,1.61,z-.58,.7,.72,.75,'#69ac67',facet);
  }
  sign(room,.2,2.94,-5.11,4.65,.83,'우리동네 마트',cream,'#00785b',0,true);
  sign(room,0,2.67,5.46,3.35,.44,'오늘도 반가워요!',teal,cream,Math.PI);
  for(let i=0;i<17;i++) {
    const x=.2+(i-8)*.32,color=i%2?cream:orange;
    shape(room,x,2.37,-4.97,.32,.085,.65,color,cube,white,.35);
    shape(room,x,2.23,-4.68,.32,.15,.08,color);
    shape(room,x,2.17,-4.68,.16,.068,.04,color,ball);
  }
  for(const {x,color,label} of [{x:-2.55,color:teal,label:'간식'},{x:2.55,color:orange,label:'음료'}]) {
    shape(room,x,3.32,-1,.016,.58,.016,metal);
    shape(room,x,2.75,-1,.67,.72,.04,color);
    sign(room,x,2.75,-.974,.62,.37,label,color);
    shape(room,x,3.12,-1,.71,.045,.07,cream);
  }
  // 계산 후 나가는 길과 입고 창고를 구분한다.
  shape(room,2.45,1.24,5.46,1.92,2.48,.075,ink);
  shape(room,2.45,1.22,5.4,1.77,2.38,.08,'#b1dbe6');
  shape(room,2.45,1.21,5.32,.055,2.42,.06,metal);
  sign(room,2.45,1.78,5.29,1.78,.27,'안녕히 가세요',teal,cream,Math.PI);
  for(const x of [2.35,2.55])shape(room,x,1.1,5.31,.046,.48,.055,ink);
  // 진열대 앞의 판매 행은 동적 재고 전용이다. 보조 진열은 별도 도안만 사용한다.
  const packs=assortment(paint);
  function item(parent,id,x,y,z,yaw=0) {
    dummy.position.set(x,y,z);
    dummy.scale.setScalar(1);
    dummy.rotation.set(0,yaw,0);
    dummy.updateMatrix();
    add(parent,packs.geometry[id],packs.material,dummy.matrix);
  }
  for(const x of [-1.65,1.65]) {
    const chilled=x>0, g=chilled?fresh:stock;
    shade(x,-1,2,4.9);
    shape(g,x,.78,-1.19,.06,1.5,2.56,metal);
    shape(g,x,.77,.09,.98,1.51,.05,metal);
    shape(g,x,.085,-1,1,.17,3,ink);
    if(chilled){
      shape(g,x,1,.122,.975,1.68,.022,'#c7edfa',cube,lit);
      for(const side of [-1,1]){
        shape(g,x+.485*side,.998,.295,.03,1.69,.4,'#a8cede');
        shape(g,x+.485*side,1,.499,.015,1.62,.012,'#f1feff',cube,lit);
      }
      shape(g,x,1.841,.305,1.0,.084,.39,'#83bbd5');
      shape(g,x,1.794,.45,.943,.016,.079,'#efffff',cube,lit);
      shape(g,x,.092,.5,.984,.115,.018,'#426e84');
      for(let j=0;j<3;j++)shape(g,x,.065+.027*j,.513,.8,.009,.006,'#24475c');
    }
    for(let j=0;j<5;j++){
      const y=.18+.314*j;
      shape(g,x,y,-1,chilled?.958:1,.055,3,cream);
      if(chilled){
        shape(g,x,y,.311,.956,.057,.389,'#dceef5');
        shape(g,x,y-.019,.506,.94,.01,.009,'#83b6dc',cube,lit);
      }
      const active=j>0&&(chilled||j<4);
      if(!active)for(let k=0;k<5;k++){
        const id=chilled?4+Math.floor(k/3):j===0?2:Math.floor(k/3);
        item(g,id,x+(k-2)*.187,y+.03,.37);
        shape(g,x+(k-2)*.187,y,.509,.116,.038,.012,'#ffbe57');
      }
      for(const side of [-1,1])for(let k=0;k<13;k++){
        const flavor=(j+Math.floor(k/4)+(side===1?1:0))%4;
        item(g,(chilled?4:0)+flavor,x+.37*side,y+.03,-2.36+.19*k,side*Math.PI/2);
      }
    }
  }
  function cooler(x,z,yaw,n) {
    const side=yaw!==0,g=side?cold:room;
    function part(u,y,d,w,h,l,color,mat){
      if(side) shape(g,x-d,y,z+u,l,h,w,color,cube,mat);
      else shape(g,x+u,y,z+d,w,h,l,color,cube,mat);
    }
    const w=n*1.04;
    part(0,1.13,0,w,2.26,.55,ink);
    part(0,1.2,.28,w-.08,1.96,.02,'#c8f1ff',lit);
    part(0,2.13,.37,w,.05,.26,'#eaffff',lit);
    for(let i=0;i<=n;i++) {
      const u=i*1.04-w/2;
      part(u,1.18,.43,.055,2.04,.32,ink);
      part(u+.04,1.18,.51,.018,1.94,.02,'#e0fbff',lit);
      if(i<n)part(u+.12,1.15,.61,.048,.58,.065,metal);
    }
    for(let j=0;j<5;j++) {
      const y=.24+.364*j;
      part(0,y,.41,w,.04,.31,'#c8d7eb');
      for(let k=0;k<5*n;k++) {
        const u=(k+.5)*.208-w/2;
        if(!(side&&j===2&&k>=6&&k<=8))item(g,4+(j+Math.floor(k/4))%4,side?x-.41:x+u,y+.022,side?z+u:z+.41,yaw);
      }
    }
  }
  cooler(.2,-5.16,0,5);
  cooler(4.7,-2,-Math.PI/2,4);
  shape(warehouse,-3.7,1.2,-5.42,1.67,2.4,.15,ink);
  shape(warehouse,-3.7,1.15,-5.32,1.53,2.3,.08,'#63b49e');
  sign(warehouse,-3.7,1.73,-5.27,1.1,.32,'입고 창고');
  shape(warehouse,-3.12,1,-5.2,.09,.09,.09,cream,ball);
  function box(g,x,y,z,w,h,d) {
    shape(g,x,y+h/2,z,w,h,d,'#d99d61');
    shape(g,x,y+h/2,z,.075,h+.005,d+.01,'#f7d99e');
    shape(g,x-w*.26,y+h*.6,z+d/2+.002,.15,.1,.01,cream);
    shape(g,x-w/2-.002,y+h*.6,z,.01,.1,.15,cream);
  }
  // 검품용 선반과 골판지 상자 사이에 전표와 새 상품을 놓는다.
  shape(warehouse,-3.65,.54,-4.92,1.58,1.08,.58,'#98603e');
  shape(warehouse,-3.65,1.085,-4.92,1.62,.05,.62,'#f4cf92');
  for(const x of [-4.14,-3.65,-3.16]){
    box(warehouse,x,.08,-4.55,.43,.42,.34);
    box(warehouse,x,.52,-4.55,.43,.38,.34);
    shape(warehouse,x,1.14,-4.92,.44,.06,.42,'#d19c63');
    shape(warehouse,x,1.19,-5.1,.44,.13,.04,'#efbf87');
  }
  shape(parcel,4.83,1.12,1,.2,2.24,1.84,metal);
  for(const z of [.1,1.9])shape(parcel,4.59,1.12,z,.72,2.24,.065,metal);
  for(let j=0;j<4;j++){
    shape(parcel,4.59,.12+j*.49,1,.72,.06,1.8,cream);
    for(let k=0;k<3;k++)box(j===2?(k===1?boxes:zones.lockerRow):parcel,4.52,.15+j*.49,.46+k*.54,.49,.32+.04*((k+j)%3),.45);
  }
  shape(parcel,4.56,2.09,1,.79,.35,1.86,teal);
  sign(parcel,4.15,2.09,1,1.56,.33,'택배 접수',teal,cream,-Math.PI/2);
  shade(-.52,3.43,5.6,1.9);
  shade(-.66,3.47,.6,.435,.938);
  shade(-1.36,3.297,1.05,.79,.937);
  const caution = zones.caution = new T.Group();
  scene.add(caution);
  shape(caution,0,.245,.067,.36,.49,.03,'#ffb514',cube,white,-.24);
  shape(caution,0,.245,-.067,.36,.49,.03,'#ffbd27',cube,white,.24);
  shape(caution,0,.42,.036,.16,.033,.05,ink);
  sign(caution,0,.255,.09,.33,.13,'미끄럼 주의','#ffb514','#512009').rotation.x=-.24;
  sign(caution,0,.135,.12,.14,.10,' ! ',ink,'#ffffff').rotation.x=-.24;
  shape(pos,-.525,.45,3.425,4.07,.9,.76,teal);
  shape(pos,-.525,.88,3.425,4.15,.1,.85,cream);
  shape(pos,.38,.933,3.425,1.86,.006,.72,'#545065');
  // 모서리를 깎은 공용 외장. 여러 장치의 하우징을 재질별로 묶어 그린다.
  function casing(radius){
    const geo=new T.BoxGeometry(1,1,1,7,7,7)
    const {position,normal}=geo.attributes
    const v=new T.Vector3(),n=new T.Vector3()
    const rim=.5-radius
    const edge=a=>Math.sign(a)*(rim+radius*(Math.abs(a)*7-1)/6)
    for(let i=0;i<position.count;i++){
      v.set(edge(position.getX(i)),edge(position.getY(i)),edge(position.getZ(i)))
      n.copy(v)
      v.clampScalar(-rim,rim)
      n.sub(v).normalize()
      v.addScaledVector(n,radius)
      position.setXYZ(i,v.x,v.y,v.z)
      normal.setXYZ(i,n.x,n.y,n.z)
    }
    return geo
  }
  const bevel=casing(.069),curve=casing(.228)
  const porcelain='#f6f0e2',petrol='#18403f',slate='#203034',frost='#d4e0d7',apricot='#ff9953'
  const plastic=new T.MeshStandardMaterial({roughness:.46,metalness:.045})
  pos.userData.bevel=bevel

  // 모니터 상단을 1.47 m 아래로 낮춰 고객과 기기의 실루엣을 분리한다.
  const screenTilt=-.176
  const machine=(x,y,z,w,h,d,color,geo=bevel,angle=0)=>shape(pos,x,y,z,w,h,d,color,geo,plastic,angle)
  machine(-1.36,.949,3.297,.54,.037,.385,slate,curve)
  machine(-1.36,.975,3.298,.533,.047,.377,porcelain,curve)
  machine(-1.36,1.052,3.25,.265,.157,.115,petrol,bevel,-.17)
  machine(-1.36,1.045,3.31,.21,.13,.018,frost,bevel,-.17)
  machine(-1.36,1.243,3.261,.651,.407,.108,petrol,bevel,screenTilt)
  machine(-1.36,1.249,3.297,.678,.433,.079,porcelain,bevel,screenTilt)
  machine(-1.36,1.256,3.335,.657,.408,.016,slate,bevel,screenTilt)
  // 카드 투입구와 비스듬한 키패드
  const terminal=-1.02
  function key(dx,dy,dz,w,h,d,color){
    const y=1.022+dy*Math.cos(terminal)-dz*Math.sin(terminal)
    const z=3.644+dy*Math.sin(terminal)+dz*Math.cos(terminal)
    machine(-.912+dx,y,z,w,h,d,color,curve,terminal)
  }
  shade(-.912,3.644,.413,.31,.936)
  machine(-.912,.951,3.645,.176,.041,.227,slate,curve)
  key(0,0,0,.201,.248,.068,petrol)
  key(0,.004,.027,.195,.241,.034,porcelain)
  key(0,.063,.045,.17,.091,.01,slate)
  key(0,.063,.05,.154,.076,.006,'#237564')
  for(let row=0;row<4;row++)for(let col=0;col<3;col++){
    const color=row===3?['#ed7454','#e7ac3c','#159577'][col]:'#435158'
    key((col-1)*.051,.001-row*.028,.048,.043,.02,.01,color)
  }
  key(0,-.123,.01,.134,.007,.013,'#112330')

  // 영수증 프린터와 급지 슬롯
  shade(-.892,3.246,.44,.43,.937)
  machine(-.891,1.001,3.233,.21,.142,.274,petrol,curve)
  machine(-.891,1.027,3.239,.216,.123,.264,porcelain,curve)
  machine(-.891,1.088,3.241,.165,.009,.031,slate)
  machine(-.891,1.016,3.371,.145,.013,.006,frost)
  machine(-.825,1.043,3.367,.024,.016,.007,apricot)
  shape(pos,-.864,1.043,3.368,.008,.008,.004,'#4effb8',ball,lit)

  // 렌즈 전면보다 2 mm 앞으로 놓인 동적 판독선은 equipment에서 갱신한다.
  machine(-.66,.949,3.476,.264,.036,.24,slate,curve)
  machine(-.66,.97,3.479,.256,.052,.228,porcelain,curve)
  machine(-.66,1.083,3.459,.093,.245,.099,petrol,curve,-.18)
  machine(-.66,1.068,3.514,.065,.174,.017,'#3d7269',curve,-.18)
  machine(-.66,1.153,3.474,.133,.036,.125,apricot,curve)
  machine(-.66,1.225,3.49,.268,.148,.195,porcelain,curve)
  machine(-.66,1.225,3.558,.265,.145,.085,petrol,curve)
  machine(-.66,1.225,3.592,.226,.103,.024,'#191f28',curve)
  machine(-.66,1.225,3.603,.2,.068,.009,'#6b1930',curve)
  machine(-.66,1.246,3.608,.165,.006,.002,'#c47076',curve)
  for(const x of [-.774,-.546])machine(x,1.225,3.598,.009,.036,.009,'#669b88')
  for(const {parent,geo,mat,items} of batches.values()) {
    const mesh=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix);
      if(color)mesh.setColorAt(i,new T.Color(color));
    });
    if(mat.isMeshStandardMaterial){
      mesh.receiveShadow=true
      mesh.castShadow=parent===stock||parent===fresh||parent===parcel
    }
    parent.add(mesh);
  }
  zones.weather=street(scene,sun,bounce,overhead);
  return zones;
}

// 유리 바깥만 푸른 빛으로 바꾸고 매장 안의 상품 색과 가격표 대비는 유지한다.
function street(scene,sun,bounce,overhead){
  const glass=new T.Mesh(new T.PlaneGeometry(11,3.5),
    new T.MeshBasicMaterial({color:'#38568c',transparent:true,depthWrite:false}))
  glass.position.set(-5.015,1.8,0)
  glass.rotation.y=Math.PI/2
  const rows=210
  const streaks=new Float32Array(rows*6)
  const drops=new T.BufferGeometry()
  drops.setAttribute('position',new T.BufferAttribute(streaks,3).setUsage(T.DynamicDrawUsage))
  const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:'#dff5ff',transparent:true,opacity:.68,depthWrite:false}))
  rain.frustumCulled=false
  const wire=new T.Group()
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.059,10,8),new T.MeshBasicMaterial(),44)
  const palette=['#ffd16a','#fff3bc','#fd8f7c','#84eddf']
  const positions=[]
  for(let i=0;i<44;i++){
    const z=i*.25-5.35
    const y=2.53-.21*Math.cos(z*2.3)
    const point=new T.Vector3(-4.92,y,z)
    positions.push(point)
    bulbs.setMatrixAt(i,new T.Matrix4().makeTranslation(point.x,y-.06,z))
    bulbs.setColorAt(i,new T.Color(palette[i%4]))
  }
  wire.add(bulbs,new T.Line(new T.BufferGeometry().setFromPoints(positions),new T.LineBasicMaterial({color:'#303848'})))
  scene.add(glass,rain,wire)
  let last=-1
  function set(shift){
    if(last===shift)return
    last=shift
    glass.visible=shift!==0
    glass.material.opacity=shift===1?.31:.66
    glass.material.color.set(shift===1?'#426587':'#2c3665')
    wire.visible=shift===2
    rain.visible=shift===1
    scene.background.set(['#ade1ff','#a9c4d2','#3f426e'][shift])
    sun.color.set(['#ffefd6','#d5e5ff','#ffbd82'][shift])
    sun.intensity=[1.68,1.44,.93][shift]
    overhead.intensity=[1.46,1.6,1.74][shift]
    bounce.color.set(shift===2?'#ffd6c3':'#e0f5ff')
    bounce.intensity=shift===2?.94:.72
  }
  function tick(t){
    if(!rain.visible)return
    for(let i=0;i<rows;i++){
      const k=i*6, speed=3.8+i%7*.33
      const y=3.73-(t*speed+i*.697)%3.9
      const x=-5.13-i%17*.13,z=(i*1.317)%11-5.5+.13*y
      streaks[k]=x;streaks[k+1]=y;streaks[k+2]=z
      streaks[k+3]=x;streaks[k+4]=y-.135;streaks[k+5]=z-.019
    }
    drops.attributes.position.needsUpdate=true
  }
  return {set,tick}
}


// 배경 포장 여덟 종류는 텍스처 한 장과 품목별 공용 지오메트리로 그린다.
function assortment(paint){
  const labels=[
    ['별곡물','#b65031','#ffc655'],['초코링','#713859','#efa0a6'],
    ['구름티슈','#236987','#91d6d1'],['쌀과자','#474682','#cbb9ef'],
    ['보리차','#755038','#f3bc71'],['녹차','#226752','#b3d884'],
    ['포도톡','#603880','#c490d8'],['레몬톡','#226589','#57cadd']
  ];
  const map=paint(1024,640,c=>{
    function dot(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
    const milkWhite='#fff8e4';
    labels.forEach(([text,ink,base],i)=>{
      c.save();c.translate(i%4*256,Math.floor(i/4)*320);
      c.fillStyle=base;c.fillRect(0,0,256,320);
      c.fillStyle=ink;
      for(const y of [0,288])c.fillRect(0,y,256,32);
      c.fillStyle=milkWhite;
      c.fillRect(0,39,256,5);c.fillRect(0,276,256,5);
      c.beginPath();c.roundRect(22,67,212,87,30);c.fill();
      c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
      c.font='900 54px Town,"Apple SD Gothic Neo",sans-serif';c.fillText(text,128,112,184);
      if(i===0){
        c.fillStyle=milkWhite;c.beginPath();
        for(let a=0;a<10;a++){
          const angle=a*Math.PI/5-Math.PI/2,r=a%2?24:51;
          c.lineTo(128+Math.cos(angle)*r,216+Math.sin(angle)*r);
        }
        c.fill();
      }else if(i===1||i===3){
        for(const [x,y] of [[90,208],[155,229],[169,185]]){
          dot(x,y,26,ink);dot(x,y,17,i===1?base:'#ffe2a3');
        }
      }else if(i===2){
        for(const x of [79,128,176])dot(x,x===128?201:222,x===128?39:30,'white');
      }else if(i===4||i===5){
        for(const side of [-1,1]){
          c.fillStyle=ink;c.beginPath();
          c.ellipse(128+side*29,214,22,47,side*.69,0,Math.PI*2);c.fill();
        }
      }else if(i===6){
        for(const [x,y] of [[99,193],[156,193],[128,231]])dot(x,y,28,ink);
      }else{
        dot(128,215,48,milkWhite);dot(128,215,39,'#ffc33c');
        c.fillStyle=milkWhite;c.fillRect(124,172,8,86);c.fillRect(85,211,86,8);
      }
      c.restore();
    });
  });
  const geometry=labels.map((_,id)=>{
    const can=id>=4;
    const h=[.224,.2,.105,.17,.225,.213,.176,.176][id];
    const geo=can?new T.CylinderGeometry(.055,.055,h,16,1,false,-Math.PI):
      new T.BoxGeometry(.151,h,.108);
    geo.translate(0,h/2,0);
    const {uv,normal}=geo.attributes;
    for(let i=0;i<uv.count;i++){
      let u=uv.getX(i),v=uv.getY(i);
      if(can)u=T.MathUtils.clamp(.5+(u-.5)*2.5,0,1);
      if(Math.abs(normal.getY(i))>.95){u=.5;v=.945}
      else if(!can&&Math.abs(normal.getX(i))>.95)u=.03;
      uv.setXY(i,((id%4)*256+4+248*u)/1024,(Math.floor(id/4)*-320+324+312*v)/640);
    }
    return geo;
  });
  return {geometry,material:new T.MeshStandardMaterial({map,roughness:.66})};
}
