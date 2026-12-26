import * as T from './vendor/three.module.js';
import { GOODS } from './game.js';

// 높이, 반폭, 반깊이를 바닥부터 순서대로 연결한 포장 단면.
const packs = {
  milk:    [[0,.064,.052],[.006,.068,.056],[.166,.068,.056],[.206,.068,.004],[.22,.068,.004]],
  juice:   [[0,.049],[.009,.057],[.163,.057],[.18,.05],[.198,.029],[.202,.029],[.202,.033],[.224,.033]],
  water:   [[0,.041],[.009,.05],[.037,.05],[.041,.047],[.048,.05],[.153,.05],[.16,.047],[.167,.05],[.191,.04],[.203,.023],[.204,.027],[.228,.027]],
  ramyeon: [[0,.055],[.009,.058],[.154,.077],[.155,.08],[.165,.08]],
  rice:    [[0,.074,.045],[.009,.08,.046],[.037,.08,.046],[.171,.014,.046],[.176,.008,.042]],
  snack:   [[0,.078,.014],[.012,.078,.014],[.046,.07,.048],[.119,.074,.052],[.181,.069,.044],[.204,.078,.006],[.217,.078,.006]],
  bread:   [[0,.072,.021],[.018,.079,.05],[.11,.078,.05],[.142,.062,.046],[.166,.028,.022],[.181,.029,.022],[.202,.062,.012]]
};
const packaging = new Map();

function wrapper(id) {
  const {name,color} = GOODS[id];
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rect = (x,y,w,h,c) => {ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const oval = (x,y,w,h,c,a=0) => {
    ctx.fillStyle=c;
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,a,0,Math.PI*2);
    ctx.fill();
  };
  function type(s,x,y,size,c,w=224) {
    ctx.fillStyle=c;
    ctx.textAlign='center';
    ctx.font='900 '+size+'px Town,"Apple SD Gothic Neo",sans-serif';
    ctx.fillText(s,x,y,w);
  }
  const accent = {milk:'#c62659',juice:'#b7370b',water:'#115787',ramyeon:'#a7221b',rice:'#165348',snack:'#ac360f',bread:'#693674'}[id];
  const cream = '#fff9e8';
  rect(0,0,1024,512,color);
  for(let y=24;y<512;y+=58)for(let x=0;x<=1024;x+=64)
    oval(x+(y%116===24?32:0),y,5,5,'#ffffff55');
  rect(0,0,1024,51,accent);
  rect(0,56,1024,6,cream);
  rect(0,476,1024,36,accent);
  if(id==='water'||id==='juice')rect(0,51,1024,71,id==='water'?'#caeeff':'#ffb936');
  if(id==='rice'){
    rect(0,198,1024,314,'#193f35');
    rect(0,462,1024,50,color);
    rect(398,228,228,185,cream);
    type('한 입 쏙',512,295,39,accent);
    type(name,512,372,65,accent,205);
  }else{
    oval(512,246,122,131,cream);
    type('두리',512,177,36,accent);
    type(name,512,243,68,accent,217);
    if(id==='milk'){
      oval(512,334,57,68,'#fa4850');
      for(let i=-1;i<=1;i++)oval(512+i*24,278,16,32,'#39894b',i);
      for(let i=-1;i<=1;i++)oval(512+i*26,342,4,7,cream);
      oval(512,371,4,7,cream);
    }else if(id==='juice'){
      oval(512,339,72,72,'#feb114');
      oval(512,339,63,63,cream);
      for(let i=0;i<8;i++){
        const t=i*Math.PI/4;
        oval(512+Math.sin(t)*34,339+Math.cos(t)*34,12,24,'#ff8810',-t);
      }
    }else if(id==='water'){
      for(let i=0;i<4;i++)oval(512+i*8,308+i*26,100,12,i%2?accent:'#42afd9',-.11);
    }else if(id==='ramyeon'){
      for(let i=0;i<6;i++)oval(460+i*21,320,11,41,'#ffad0d',.45);
      oval(512,357,83,50,accent);
      rect(422,322,178,16,cream);
      oval(553,304,38,27,'#fff');
      oval(553,304,21,19,'#ffa500');
    }else{
      for(let i=-1;i<=1;i++){
        const x=512+i*34;
        oval(x,340,45,66,'#bc6519',.44);
        oval(x,334,42,62,'#ffcd5a',.44);
        if(id==='bread')oval(x,324,9,27,cream,.44);
      }
    }
    type('매일 맛있게',512,456,26,accent);
  }
  // 뒷면 중앙의 UV 경계를 나눠 감싼다. 상품별 가상 식별자이며 실제 유통 코드는 아니다.
  const serial=Object.keys(GOODS).indexOf(id)+1;
  for(const x of [-101,923]){
    rect(x,224,202,132,'#fff');
    for(let pos=12,i=0;pos<186;i++){
      const w=2+((i*7+serial*(i%4+1))%6);
      rect(x+pos,234,w,75,'#15252c');
      pos+=w+2+i%4;
    }
    type('DURI  00'+serial,x+101,341,23,'#16252a',182);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,roughness:.52});
}

function packageShape(profile){
  const pos=[], uv=[], indices=[];
  const h=profile.at(-1)[0], square=profile[0].length===3;
  const sides=square?8:24;
  const corners=[[0,-1],[-1,-1],[-1,0],[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1]];
  function ring([y,w,d=w]){
    for(let i=0;i<=sides;i++){
      const u=i/sides, a=(u-.5)*Math.PI*2;
      const [x,z]=square?corners[i]:[Math.sin(a),Math.cos(a)];
      pos.push(w*x,y,d*z);
      uv.push(u,y/h);
    }
  }
  ring([0,0,0]);
  profile.forEach(ring);
  ring([h,0,0]);
  for(let j=0;j<=profile.length;j++)for(let i=0;i<sides;i++){
    const k=j*(sides+1)+i, up=k+sides+1;
    indices.push(k,k+1,up,up,k+1,up+1);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export function product(id){
  if(!packaging.has(id)) packaging.set(id,new T.Mesh(packageShape(packs[id]),wrapper(id)));
  const group=new T.Group();
  group.name=GOODS[id].name;
  group.userData.id=id;
  group.add(packaging.get(id).clone());
  return group;
}

export {customer} from './customers.js'
