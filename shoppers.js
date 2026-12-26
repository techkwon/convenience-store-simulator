import * as T from './vendor/three.module.js'
import {customer,product} from './models.js'
import {makeBasket} from './basket.js'
import {basketList,nextProduct,takeProduct,counterPosition,handOver} from './market.js'

const clamp=T.MathUtils.clamp
const pulse=(age,length)=>clamp(Math.min(age*5,(length-age)*4),0,1)
const pi=Math.PI
const joints=['wave','nod','look','reach','watch','smile','pay','surprise','walkWeight','gaze','talk']
const lengths={idle:0,greet:1.55,wave:1.75,scan:.62,happy:1.32,surprise:.93,pay:.88,wait:1.85}

function floorShadow(){
  const pixels=new Uint8Array(32*32*4)
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const i=4*(x+y*32)
    pixels.set([68,43,33,96*Math.max(0,1-Math.hypot(x-15.5,y-15.5)/16)],i)
  }
  const map=new T.DataTexture(pixels,32,32)
  map.needsUpdate=true
  map.magFilter=T.LinearFilter
  const shadow=new T.Mesh(new T.PlaneGeometry(1,.78),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  shadow.rotation.x=-pi/2
  shadow.position.y=.004
  return shadow
}

function act(a,kind){
  a.action=kind
  a.age=0
}

// 몸짓을 시간에 따라 섞는다. 기다리는 손님은 뒤로 물러서거나 재촉하지 않는다.
function animate(a,t,dt,waiting){
  const {role,walking,age,style,action,idle}=a
  const pose=a.intent
  const browse=role==='blocked'
  const hold=pulse(age,lengths[action])
  const beat=(idle+style*.43)%6.8
  pose.walkWeight=walking?1:0
  // 같은 대사를 다시 그릴 때는 입모양을 처음부터 반복하지 않는다.
  const speaking=role==='counter'?pulse(t-a.spoken,a.duration):0
  const syllable=(.48+.34*Math.sin(23*t+.43*style)+.17*Math.sin(14*t+style))
  pose.talk=speaking*clamp(syllable,0,1)
  pose.gaze=role==='counter'?-.16+.11*Math.sin(2.2*t):clamp((a.pick?.from.x??a.root.position.x)-a.root.position.x,-.65,.65)
  pose.carry=role!=='counter'||!!a.extra
  pose.pickY=a.pick?.from.y
  pose.wave=(action==='wave'||action==='greet'&&style%3===0)?hold:0
  pose.nod=action==='scan'||action==='happy'||action==='greet'&&!pose.wave ? Math.sin(pi*age/lengths[action])*hold : 0
  pose.smile=action==='happy'||action==='wave'||action==='greet'?hold:0
  pose.surprise=action==='surprise'?hold:0
  pose.pay=action==='pay'?hold:0
  pose.watch=action==='wait'?hold:0
  pose.look=pose.reach=0
  if(!walking && browse){
    pose.watch=pulse(beat-1.1,2.1)
    pose.look=Math.sin(beat)*.8
  }else if(role==='reaching'){
    pose.reach=Math.min(1,a.elapsed/.29)
    pose.look=.36
  }else if(role==='taking'){
    pose.reach=1-T.MathUtils.smoothstep(a.elapsed,.18,.58)
  }else if(!walking && (role==='line'||role==='counter') && !hold){
    if(a.rank>0 || waiting)pose.watch=pulse(beat-4.3,1.8)
    pose.look=pulse(beat-1.1,1.35)*(style%2 ? .6 : -.55)
    if(!a.rank && style===2)pose.smile=pulse(beat-2,2)
  }
  if(role==='counter'){
    pose.look*=.45
    pose.smile=Math.max(pose.smile,.34+.14*Math.cos(t*1.1+style))
    pose.nod+=speaking*.105*Math.sin(t*6.25)
    if(action==='scan'&&hold){pose.look+=.15;pose.gaze+=.38*hold}
  }else if(role==='exit'){
    pose.smile=Math.max(.48,pose.smile)
  }
  // 계산 도중 다른 요청이 들어오더라도 직전 손동작을 갑자기 끊지 않는다.
  for(const key of joints)a.pose[key]=T.MathUtils.damp(a.pose[key]??0,pose[key],21,dt)
  a.pose.pickY=pose.pickY
  a.pose.carry=pose.carry
  a.pose.stride=a.stride
  a.root.userData.animate(t,walking,a.pose)
}

export function makeShoppers(scene,changed=(_kind)=>{},makeProduct=product){
  const shadow=floorShadow()
  const people=Array.from({length:6},(_,i)=>customer(i))
  const actors=people.map((root,style)=>{
    const shade=shadow.clone()
    shade.raycast=()=>{}
    root.traverse(obj=>{
      if(obj.isMesh&&obj.material?.isMeshStandardMaterial){
        obj.castShadow=true
        obj.receiveShadow=true
      }
    })
    root.add(shade)
    root.visible=false
    scene.add(root)
    return {style,root,head:root.getObjectByName('head'),bag:makeBasket(root,makeProduct),
      intent:{},pose:{},serial:-1,role:'off',stride:0,action:'idle',age:0,idle:0,delay:0,
      rank:0,spoken:-10,duration:0,line:'',walking:false,path:[],pick:null,elapsed:0,extra:false,person:null}
  })
  let s,market,clock=0,portrait=false,paused=false,active=null,spawn=0,notice=null
  const anchor=new T.Vector3()
  const lead=()=>s?.served<market.people.length?actors[s.personas[s.served]]:null
  const counterX=rank=>(portrait?-.68:-1.01)-.78*rank
  function phase(a,role){
    a.role=role
    a.elapsed=0
    if(!a.person.settled)a.person.phase=role
  }
  function update(next,vertical=false,stop=false){
    s=next;portrait=vertical;paused=stop
    if(market!==s.market){
      market=s.market;clock=0;active=null;spawn=0;notice=null
      for(const a of actors){
        a.role='off';a.serial=-1;a.root.visible=false;a.bag.clear();a.person=null
      }
      startShopping()
    }
    for(const a of actors){
      if(a.role!=='counter')continue
      if(a.person.settled){
        phase(a,'exit')
        a.path=[[.55,2.5],[2.49,2.48],[2.49,5.45]]
        a.bag.sync(a.person.basket.filter(item=>!item.returned).map(item=>item.sku))
        a.extra=false
        act(a,'happy')
      }else if(a.extra&&!s.extra){
        a.extra=false
        a.bag.clear()
        act(a,'surprise')
      }
    }
  }
  function startShopping(){
    if(active||spawn>=market.people.length||spawn-s.served>=Math.min(5,s.shift+2))return
    const a=actors[s.personas[spawn]]
    if(a.role!=='off')return
    active=a
    a.serial=spawn++;a.person=market.people[a.serial]
    a.age=a.idle=a.delay=a.stride=0;a.spoken=-10;a.duration=0;a.line='';a.extra=false;a.pick=null
    a.action='idle';a.pose={};a.root.visible=true
    a.bag.clear()
    const first=a.serial===0
    const side=Math.sign(nextProduct(market,a.person).from.x)
    a.root.position.set(first?side*.44:-5.28,0,1.38)
    a.root.rotation.y=first?side*pi/2:pi/2
    a.path=first?[]:[[-3.1,1.41]]
    a.delay=first?.33:0
    choose(a)
  }
  function choose(a){
    const pick=nextProduct(market,a.person)
    const pos=a.root.position
    if(!pick){
      a.pick=null
      phase(a,'joining')
      a.path=[[pos.x,1.73]]
      return
    }
    a.pick=pick
    const x=pick.from.x-.23
    if(Math.abs(pos.x-x)>1.02)a.path.push([x,1.38])
    a.path.push([x,.968])
    phase(a,'walking')
  }
  function move(a,x,z,angle,dt,speed=2.36){
    const pos=a.root.position
    const dx=x-pos.x,dz=z-pos.z
    const d=Math.hypot(dx,dz)
    a.walking=d>.014&&a.delay<=0
    if(a.walking){
      const step=Math.min(speed*dt,d)
      pos.x+=dx/d*step;pos.z+=dz/d*step
      a.stride+=step*6.94
      angle=Math.atan2(dx,dz)
      a.idle=0
    }else a.idle+=dt
    const diff=angle-a.root.rotation.y
    a.root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*13))
    return d<=.014&&a.delay<=0
  }
  function shop(a,dt){
    const pos=a.root.position
    if(a.path.length){
      const [x,z]=a.path[0]
      if(move(a,x,z,pi,dt,a.role==='exit'?1.98:2.48))a.path.shift()
      return
    }
    if(a.role==='walking'){
      phase(a,'reaching')
      return
    }
    if(a.role==='blocked'){
      move(a,pos.x,pos.z,Math.sign(a.pick.from.x)*.34,dt)
      if(nextProduct(market,a.person)?.number){
        a.person.waitedFor=a.person.blocked
        a.person.blocked=null
        choose(a)
        notice='resumed'
      }
      return
    }
    if(a.role==='reaching'){
      move(a,pos.x,pos.z,pi,dt)
      if(a.elapsed<.39)return
      if(!takeProduct(market,a.person,a.pick)){
        const pick=nextProduct(market,a.person)
        if(pick.number){choose(a);return}
        a.person.blocked=pick.sku
        phase(a,'blocked')
        a.path=[[Math.sign(pick.from.x)*.68,1.09]]
        act(a,'wait');notice='blocked'
        return
      }
      phase(a,'taking')
      notice='picked'
      return
    }
    if(a.role==='taking'){
      if(a.elapsed>=.62){
        a.bag.sync(basketList(a.person))
        choose(a)
        notice='packed'
      }
      return
    }
    if(a.role==='joining'){
      a.path=[[counterX(a.serial-s.served),1.72]]
      phase(a,'line')
      active=null
      return
    }
    if(a.role==='exit'){
      a.root.visible=false;a.role='off';a.bag.clear()
      return
    }
    a.rank=a.serial-s.served
    if(a.role==='line'){
      const x=counterX(a.rank)
      const before=actors.find(other=>other!==a&&other.role==='exit'&&other.root.position.distanceToSquared(a.root.position)<.43)
      if(before&&before.root.position.x>pos.x){a.walking=false;return}
      if(move(a,x,2.44,a.rank?1.02:portrait?.245:.39,dt,1.85)&&a.rank===0){
        phase(a,'unloading')
        act(a,'greet')
        notice='unloading'
      }
    }else if(a.role==='unloading'){
      move(a,counterX(0),2.44,portrait?.245:.39,dt)
      if(a.elapsed>=.76&&handOver(s)){
        a.role='counter'
        a.extra=!!s.extra
        a.bag.sync(a.extra?[s.extra]:[])
        notice='ready'
      }
    }else if(a.role==='counter'){
      move(a,counterX(0),2.44,portrait?.245:.39,dt)
    }
  }
  function tick(_t,dt){
    if(!s||paused||dt<=0)return
    clock+=dt
    const old=s.count,wasReady=s.ready
    startShopping()
    for(const a of actors){
      if(a.role==='off')continue
      // 빠른 이동은 쇼핑과 운반에만 적용하고 대화와 결제 시간은 그대로 둔다.
      const travel=s.fast&&a.role!=='counter'?dt*1.6:dt
      a.age+=dt;a.elapsed+=travel;a.delay=Math.max(0,a.delay-travel)
      shop(a,travel)
      if(a.role==='off')continue
      // 직원이 같은 매대 앞에서 진열할 때는 몸이 작업 시야를 가리지 않게 한다.
      a.root.visible=!(s.place==='stock'&&s.load.phase==='shelving'&&Math.abs(a.root.position.x-s.load.side*1.65)<1&&a.root.position.z<1.65)
      animate(a,clock,dt,s.wait>45&&!s.calm)
      if(a.role==='taking')a.bag.collect(a.pick.sku,a.pick.from,a.elapsed/.62)
      if(a.role==='unloading'){
        const n=a.person.basket.length-Number(!!a.person.plan.extra)
        a.bag.unload(Array.from({length:n},(_,i)=>counterPosition(i,n)),a.elapsed/.76)
      }
    }
    s.count=actors.filter(a=>['line','unloading','counter'].includes(a.role)).length
    if(notice||old!==s.count){
      const kind=!wasReady&&s.ready?'ready':notice||'line'
      notice=null
      changed(kind)
    }
  }
  return {people,update,tick,
    shopper(){return active},
    speak(text){
      const actor=lead()
      if(!text||!actor||actor.role!=='counter'||actor.line===text)return
      actor.line=text;actor.spoken=clock
      actor.duration=clamp(text.length*.09,.82,3.35)
    },
    react(kind){const a=lead();if(a&&Object.hasOwn(lengths,kind))act(a,kind)},
    head(){
      const a=lead()
      if(!a?.root.visible||!s.ready)return null
      return a.head.localToWorld(anchor.set(0,.425,0))
    }
  }
}
