import * as T from './vendor/three.module.js'
import {buildStore} from './store.js'
import {product} from './models.js'
import {makeEquipment} from './equipment.js'
import {makeCleaning} from './cleaning.js'
import {makeShoppers} from './shoppers.js'
import {clear,toShelf,destination} from './walk.js'
import {shelfPosition} from './market.js'

// x, y, z, 좌우/상하 각도, 세로 시야각, 세로 화면에서 확보할 가로 시야각
const stops={
  pos:[0,1.62,4.85,0,-.19,64,48],
  warehouse:[-3.65,1.47,-3.28,0,-.205,51,53],
  stock:[destination[0],1.38,destination[1],0,-.375,57,38],
  parcel:[2.68,1.56,1,-Math.PI/2,-.265,53,46],
  cold:[2.93,1.49,-2.52,-Math.PI/2,-.455,49,38],
  clean:[3,1.62,.45,0,-.835,44,48]
}
const modal=document.querySelector('dialog')
const keys=new Set()
const codeMap={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',KeyA:'a',KeyW:'w',KeyS:'s',KeyD:'d',KeyQ:'q',KeyE:'e'}

export function world(events){
  const canvas=document.querySelector('#stage canvas')
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.035,60)
  scene.add(camera)
  const fixtures=buildStore(scene,product)
  const equipment=makeEquipment(scene,camera,fixtures)
  const cleaning=makeCleaning(scene)
  const shoppers=makeShoppers(scene,events.shopping)
  const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),-.01),point=new T.Vector3()
  const selectable=new Map()
  for(const id of Object.keys(stops))selectable.set(id==='clean'?cleaning.surface:fixtures[id],id)
  selectable.set(fixtures.fresh,'stock')
  selectable.set(equipment.stock,'stock')
  for(const person of shoppers.people)selectable.set(person,'guest')
  const arrows=makeTrail(scene)
  let state,yaw,pitch,focus=false,route=[],auto=false,last=0,started=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const carrying=()=>state.load.phase==='carrying'
  const washing=()=>focus&&state.place==='clean'&&state.wet&&state.sign
  function rotate(){
    camera.rotation.set(pitch,yaw,0,'YXZ')
    camera.updateMatrixWorld(true)
  }
  function lens(fov,minWidth=0){
    const fit=2*Math.atan(Math.tan(minWidth*Math.PI/360)/camera.aspect)*180/Math.PI
    camera.fov=Math.min(113,Math.max(fov,fit))
    camera.updateProjectionMatrix()
    equipment.arrange()
  }
  function markFocus(value){
    focus=value
    equipment.visible(focus)
    cleaning.setTool(washing())
    document.body.classList.toggle('roaming',!focus)
    events.focus?.(focus)
  }
  let tracked=null
  function watch(){
    const a=shoppers.shopper()
    if(!a?.pick||a.serial!==state.served||state.ready||!focus||state.place!=='pos')return
    if(!['walking','reaching','taking','blocked'].includes(a.role))return
    const {x}=a.pick.from
    const side=Math.sign(x)
    // 1인칭 계산대에서는 먼 선반에 가려지는 손과 바구니를 옆에서 함께 보여 준다.
    if(a.role==='blocked'){
      camera.position.set(side*1.13,1.51,2.733)
      camera.lookAt(side*1.33,.99,.68)
      lens(57,61)
    }else{
      camera.position.set(side*1.65-2.04,1.96,1.20)
      camera.lookAt(side*1.65-.19,.87,.66)
      lens(58,46)
    }
    camera.rotation.reorder('YXZ')
    yaw=camera.rotation.y;pitch=camera.rotation.x
    tracked=a
    camera.updateMatrixWorld(true)
  }
  function go(id){
    keys.clear();auto=false;route=[];arrows.visible=false
    const [x,y,z,a,b,f,w]=stops[id]
    camera.position.set(x,y,z)
    yaw=a;pitch=b
    if(id==='pos'&&camera.aspect<1.2){
      camera.position.set(-.148,1.62,5.14)
      pitch=-.206
    }
    if(id==='stock'&&state.load.sku){
      const center=shelfPosition(state.load.sku,2)
      camera.position.set(center.x,center.y+.315,1.64)
      pitch=-.231
      lens(50,48)
    }else lens(f,w)
    tracked=null
    rotate();markFocus(true)
    if(id==='pos'&&!state.ready)watch()
  }
  function crowd(){
    shoppers.update(state,camera.aspect<1.2,modal.open||document.hidden||!!events.paused?.())
  }
  function resize(){
    camera.aspect=innerWidth/innerHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(3200000/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight,false)
    if(!state)return
    events.cancel?.()
    events.resize?.()
    if(focus)go(state.place)
    else {lens(67,46);rotate()}
    crowd()
    events.layout?.()
  }
  resize()
  addEventListener('resize',resize)
  function sync(s,reposition=false){
    state=s
    crowd()
    fixtures.weather.set(s.shift)
    equipment.sync(s)
    if(reposition)go(s.place)
    else{
      equipment.visible(focus)
      cleaning.setTool(washing())
    }
    cleaning.surface.visible=s.wet
    if(!started){
      started=true
      renderer.setAnimationLoop(loop)
    }
  }
  function aim(x,y){
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
  }
  function pick(x,y){
    aim(x,y)
    let hit=ray.intersectObjects([...selectable.keys()].filter(o=>o.visible),true)[0]?.object
    while(hit&&!selectable.has(hit))hit=hit.parent
    return selectable.get(hit)
  }
  function wipe(x,y){
    if(!washing()||modal.open)return
    aim(x,y)
    if(!ray.ray.intersectPlane(floor,point))return cleaning.end()
    if(point.x<2.15||point.x>3.85||point.z< -1.8||point.z>-.15)return cleaning.end()
    const old=cleaning.progress
    cleaning.move(point.x,point.z,true)
    if(cleaning.progress!==old)events.clean(cleaning.progress)
  }
  function roam(){
    if(!focus)return
    markFocus(false)
    lens(67,46)
    events.layout?.()
  }
  function look(dx,dy){
    if(auto||equipment.held)return
    roam()
    yaw-=dx*.005
    pitch=T.MathUtils.clamp(pitch-dy*.005,-1.18,.82)
    rotate()
  }
  function trail(){
    route=toShelf(camera.position.x,camera.position.z,state.load.side)
    arrows.visible=carrying()
    let x=camera.position.x,z=camera.position.z,i=0
    for(const [u,v] of route){
      const dist=Math.hypot(u-x,v-z)
      for(let j=.46;j<dist+.15&&i<arrows.children.length;j+=.64){
        const a=arrows.children[i++],f=Math.min(j/dist,1)
        a.position.set(x+(u-x)*f,.024,z+(v-z)*f)
        a.rotation.y=Math.atan2(x-u,z-v)
        a.visible=true
      }
      x=u;z=v
    }
    while(i<arrows.children.length)arrows.children[i++].visible=false
  }
  function carry(){
    roam();trail();keys.clear()
    yaw=Math.PI;pitch=-.31
    camera.position.y=1.55
    rotate()
  }
  function walk(){
    if(!carrying())return
    trail();auto=!auto
    keys.clear()
    events.travelling?.(auto)
  }
  function motion(t,dt){
    if(equipment.held||modal.open||document.hidden)return
    const dx=Number(keys.has('d'))-Number(keys.has('a'))
    const dz=Number(keys.has('s'))-Number(keys.has('w'))
    const da=Number(keys.has('q'))-Number(keys.has('e'))
    const pos=camera.position
    if((dx||dz||da)&&auto){auto=false;events.travelling?.(false)}
    if(washing()&&(dx||dz)&&!da){
      const m=cleaning.mop.position
      const old=cleaning.progress
      cleaning.move(T.MathUtils.clamp(m.x+dx*dt,2.42,3.58),T.MathUtils.clamp(m.z+dz*dt,-1.43,-.57),true)
      if(old!==cleaning.progress)events.clean(cleaning.progress)
      return
    }
    if(auto&&route.length){
      const [x,z]=route[0]
      const d=Math.hypot(x-pos.x,z-pos.z)
      if(d<.04){route.shift();return}
      const angle=Math.atan2(pos.x-x,pos.z-z)-yaw
      yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*9))
      pitch=-.345
      const f=Math.min(1,dt*(state.fast?3.84:2.18)/d)
      pos.x+=(x-pos.x)*f;pos.z+=(z-pos.z)*f
      pos.y=1.55+(reduced.matches?0:.016*Math.sin(t*10))
      rotate()
    }else if(dx||dz||da){
      roam()
      const speed=(carrying()?1.96:2.48)*dt/Math.max(1,Math.hypot(dx,dz))
      yaw+=da*dt*2.2
      const c=Math.cos(yaw)*speed,s=Math.sin(yaw)*speed
      const x=pos.x+c*dx+s*dz,z=pos.z+c*dz-s*dx
      if(clear(x,pos.z))pos.x=x
      if(clear(pos.x,z))pos.z=z
      if(carrying())trail()
      rotate()
    }
    if(carrying()&&Math.hypot(pos.x-state.load.side*Math.abs(destination[0]),pos.z-destination[1])<.39){
      auto=false;keys.clear();events.arrive()
    }
  }

  function pauseInput(){
    keys.clear();cleaning.end();events.cancel?.()
  }
  addEventListener('blur',pauseInput)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)pauseInput()
    if(state)crowd()
  })
  addEventListener('keydown',e=>{
    if(modal.open||!state||events.paused?.()||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='Escape'){events.cancel();return}
    if(e.code==='Space'&&e.target===document.body&&!e.repeat){
      e.preventDefault()
      events.aim(innerWidth/2,innerHeight/2)
    }
    if(codeMap[e.code]){
      e.preventDefault()
      keys.add(codeMap[e.code])
    }
  })
  addEventListener('keyup',e=>{
    keys.delete(codeMap[e.code])
    if(washing()&&!keys.size)cleaning.end()
  })
  document.querySelectorAll('[data-key]').forEach(b=>{
    if(!(b instanceof HTMLButtonElement))return
    b.onpointerdown=e=>{
      if(modal.open||equipment.held)return
      b.setPointerCapture(e.pointerId)
      keys.add(b.dataset.key)
    }
    b.onlostpointercapture=()=>keys.delete(b.dataset.key)
  })

  function loop(now){
    const t=now/1000,dt=Math.min(.085,t-last)
    last=t
    if(document.hidden||events.paused?.())return
    motion(t,dt)
    fixtures.weather.tick(reduced.matches?0:t)
    shoppers.tick(t,dt)
    if(focus&&state.place==='pos'&&!state.ready&&state.served<state.market.people.length){
      const a=shoppers.shopper()
      if(a?.serial===state.served&&a.pick&&['reaching','taking','blocked'].includes(a.role))watch()
      else if(tracked&&(!a||a.serial!==state.served||a.role==='joining'||tracked.role==='line'))go('pos')
    }
    cleaning.tick(t,dt)
    equipment.tick(t,dt)
    if(arrows.visible&&!reduced.matches)arrows.children[0].material.opacity=.84+Math.sin(t*5)*.13
    renderer.render(scene,camera)
    if(focus&&state.place==='pos'&&state.ready)events.head?.(shoppers.head())
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    pauseInput()
    events.lost?.()
  })
  canvas.addEventListener('webglcontextrestored',()=>events.restored?.())
  return {sync,pick,look,wipe,walk,carry,cleaning,equipment,shoppers,crowd,pauseInput,
    get focused(){return focus},get washing(){return washing()},get automatic(){return auto},
    get carrying(){return carrying()}}
}

function makeTrail(scene){
  const points=new T.Shape()
  points.moveTo(0,.176)
  for(const [x,y] of [[.19,0],[.19,-.124],[0,.013],[-.19,-.124],[-.19,0],[0,.176]])points.lineTo(x,y)
  const geo=new T.ShapeGeometry(points).rotateX(-Math.PI/2)
  const mat=new T.MeshBasicMaterial({color:'#059a88',transparent:true,opacity:.95})
  const group=new T.Group()
  for(let i=0;i<25;i++)group.add(new T.Mesh(geo,mat))
  group.visible=false
  scene.add(group)
  return group
}

