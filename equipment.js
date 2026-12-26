import * as T from './vendor/three.module.js'
import {SKUS,shelfPosition,counterPosition,shelfCount,LOW} from './market.js'
import {GOODS,total,dateLabel} from './game.js'
import {product} from './models.js'
import {prop} from './surprises.js'

const boxGeometry=new T.BoxGeometry(),flat=new T.PlaneGeometry()
const paints=new Map(),labels=new Map()
const mint='#109777',cream='#fff8df',dark='#18433b'
function block(parent,color,x,y,z,w,h,d){
  if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,roughness:.77}))
  const mesh=new T.Mesh(boxGeometry,paints.get(color))
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,d)
  parent.add(mesh)
  return mesh
}

function panel(parent,material,x,y,z,w,h,rot=0){
  const mesh=new T.Mesh(flat,material)
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,1)
  mesh.rotation.y=rot
  parent.add(mesh)
  return mesh
}

function printed(width,height,draw){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  draw(c.getContext('2d'),width,height)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
}

function label(parent,text,x,y,z,w,h,bg=mint,fg=cream,rot=0){
  const key=[text,bg,fg,w/h].join('|')
  if(!labels.has(key))labels.set(key,printed(Math.round(100*w/h),100,(c,width)=>{
    c.fillStyle=bg;c.beginPath();c.roundRect(0,0,width,100,12);c.fill()
    c.font='900 69px Town,"Apple SD Gothic Neo",sans-serif';c.textAlign='center'
    c.fillStyle=fg;c.textBaseline='middle';c.fillText(text,width/2,53,width-18)
  }))
  return panel(parent,labels.get(key),x,y,z,w,h,rot)
}

function crate(){
  const root=new T.Group()
  block(root,'#a96938',0,0,0,1.1,.024,.35)
  for(const side of [-1,1]){
    block(root,'#e5a25b',.538*side,.108,0,.028,.235,.35)
    block(root,'#fac887',.538*side,.23,0,.034,.016,.36)
  }
  block(root,'#c48b4f',0,.097,-.17,1.1,.21,.025)
  block(root,'#e8a85d',0,.048,.166,1.1,.105,.023)
  block(root,'#fed397',0,.104,.166,1.1,.012,.028)
  label(root,'운반 상자',0,.056,.181,.26,.072,cream,dark)
  for(const x of [-.43,.43])block(root,'#f9cf86',x,.05,.18,.06,.10,.005)
  return root
}

function parcel(code){
  const root=new T.Group()
  block(root,'#dc9d5a',0,.1,0,.26,.2,.18)
  block(root,'#ffda97',0,.1,0,.057,.204,.184)
  label(root,code,0,.11,.094,.215,.096,'white',dark)
  return root
}

const shade=printed(100,100,c=>{
  const g=c.createRadialGradient(50,50,0,50,50,50)
  g.addColorStop(0,'#28171a8e');g.addColorStop(.57,'#41212246');g.addColorStop(1,'#381d1600')
  c.fillStyle=g;c.fillRect(0,0,100,100)
})

function shadow(parent,x,y,z,w,d){
  panel(parent,shade,x,y,z,w,d).rotation.x=-Math.PI/2
}

// 화면과 바구니는 같은 스캔 기록에서 갱신한다. 점포를 오갔을 때도 계산 중인 물건이 남는다.
function register(scene,fixtures){
  const pos=fixtures.pos
  const green='#146f61',peach='#ff9953',ink='#183b38',chalk='#fffcf3'
  const monitor=printed(1152,704,()=>{})
  const display=panel(pos,monitor,-1.36,1.258,3.345,.635,.384)
  display.rotation.x=-.176
  monitor.toneMapped=false
  const c=monitor.map.image.getContext('2d')
  c.textBaseline='middle'
  function text(str,x,y,size,color=ink,width=980,align='left'){
    c.font='900 '+size+'px Town,"Apple SD Gothic Neo","Noto Sans KR",sans-serif'
    c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y+3,width)
  }
  function rect(x,y,w,h,r,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function paintScreen(s,recent){
    const ids=s.scanned,qty=s.read.size
    const active=s.served<s.duty.orders,ready=active&&s.ready
    const price=total({items:ids,promo:s.order.promo})
    c.clearRect(0,0,1152,704)
    c.save()
    c.beginPath();c.roundRect(0,0,1152,704,34);c.clip()
    rect(0,0,1152,704,0,'#f5f8f2')
    rect(0,0,1152,131,0,green)
    // 계산대에서만 보이는 입체 단말기 화면이다.
    rect(39,22,90,87,23,chalk)
    rect(55,51,58,40,8,green)
    for(const x of [66,81,96])rect(x,62,5,19,2,chalk)
    c.beginPath();c.arc(84,55,19,Math.PI,2*Math.PI)
    c.lineWidth=8;c.strokeStyle=peach;c.stroke()
    text('우리동네 마트',157,67,66,chalk,628)
    const status=ready?qty+' / '+s.order.items.length:active?'쇼핑 중':'마감'
    rect(846,20,266,92,42,'#d5f3e3')
    text(status,979,68,63,ink,221,'center')
    if(!qty){
      const title=ready?(s.request?'손님 요청':'바코드 스캔'):active?'상품 선택 중':'계산 완료'
      for(const [x,y,dx,dy] of [[104,236,1,1],[392,236,-1,1],[104,428,1,-1],[392,428,-1,-1]]){
        c.strokeStyle=green;c.lineWidth=13;c.lineCap='round'
        c.beginPath();c.moveTo(x+dx*37,y);c.lineTo(x,y);c.lineTo(x,y+dy*32);c.stroke()
      }
      for(let x=143,i=0;x<354;i++){
        const w=6+((i*7)%15)
        rect(x,271,w,123,1,ink);x+=w+9
      }
      rect(127,326,242,13,5,peach)
      text(title,468,294,90,ink,605)
      const hint=!active?'오늘도 수고했어요':!ready?'손님을 기다려요':s.request?'먼저 부탁을 들어요':'한 개씩 찍어 주세요'
      text(hint,471,391,60,'#50716d',594)
    }else{
      const rows=[...new Set(ids)]
      const space=rows.length>3?98:117
      for(const [i,id] of rows.entries()){
        const count=ids.filter(key=>key===id).length
        const product=GOODS[id],discount=s.order.promo===id&&count>1
        const y=150+space*i
        if(recent&&id===ids.at(-1))rect(17,y-4,1118,space-5,20,'#d3f4de')
        else if(i)rect(40,y-7,1072,4,2,'#d0dfd8')
        const cy=y+space*.46
        rect(43,cy-28,22,56,9,product.color)
        text(product.name,90,cy,69,ink,475)
        if(discount){
          rect(577,cy-37,227,75,19,'#ffdfbb')
          text(s.order.gift==='later'?'보관':'1+1',690,cy,60,'#9b411e',197,'center')
        }else text('× '+count,674,cy,57,'#486b63',169,'center')
        text(product.price.toLocaleString('ko-KR'),1105,cy,68,ink,289,'right')
      }
    }
    rect(0,552,1152,152,0,'#133e3b')
    text('합계',46,630,76,chalk,227)
    text(price.toLocaleString('ko-KR')+'원',1102,628,99,'#ffd096',715,'right')
    c.restore()
    monitor.map.needsUpdate=true
  }

  // 카드 단말기의 실제 표면에 비접촉 결제 모양을 인쇄한다.
  const tap=printed(300,148,ctx=>{
    ctx.lineWidth=10;ctx.strokeStyle='#d9fff4';ctx.lineCap='round'
    for(const r of [20,42,64,86]){
      ctx.beginPath();ctx.arc(96,73,r,-.73,.73);ctx.stroke()
    }
    ctx.fillStyle='#ffbf7d';ctx.beginPath();ctx.arc(75,73,12,0,Math.PI*2);ctx.fill()
    ctx.fillStyle='#d9fff4';ctx.fillRect(213,42,53,57)
    ctx.fillStyle=green;ctx.fillRect(213,57,53,10)
  })
  panel(pos,tap,-.912,1.102,3.618,.146,.072).rotation.x=-1.02
  const paper=printed(300,360,()=>{})
  const slip=panel(pos,paper,-.891,1.101,3.241,.127,.125)
  slip.rotation.x=.068
  let served=0,paperAge=2
  function receipt(ticket){
    const pen=paper.map.image.getContext('2d')
    pen.fillStyle='#fffdf5';pen.fillRect(0,0,300,360)
    pen.textAlign='center';pen.fillStyle=ink
    pen.font='900 39px Town,"Apple SD Gothic Neo",sans-serif';pen.fillText('우리동네 마트',150,60,268)
    pen.fillRect(23,94,254,4)
    pen.font='700 34px Town,sans-serif';pen.fillText('합계 '+ticket.paid.toLocaleString('ko-KR')+'원',150,152,261)
    for(let x=25;x<266;x+=9)pen.fillRect(x,194,x%7+2,67)
    paper.map.needsUpdate=true
    paperAge=0
  }

  const basket=new T.Group(),goods=new T.Group()
  scene.add(basket);basket.add(goods)
  shadow(basket,0,-.005,0,.675,.513)
  function rim(color,x,y,z,w,h,d){
    const part=block(basket,color,x,y,z,w,h,d)
    part.geometry=pos.userData.bevel
    return part
  }
  rim('#185c56',0,.011,0,.422,.024,.347)
  rim('#9cc6af',0,.023,0,.414,.008,.337)
  for(const i of [-1,1]){
    rim(green,i*.205,.078,0,.019,.134,.352)
    rim(green,0,.078,i*.166,.425,.134,.021)
    rim('#65b79c',0,.144,i*.172,.443,.024,.026)
    rim('#65b79c',i*.212,.144,0,.025,.024,.354)
    rim('#d3e7cd',i*.213,.159,0,.013,.008,.332)
    for(let j=0;j<4;j++)rim('#0b4c46',i*.215,.077,(j-1.5)*.052,.003,.05,.024)
    rim('#f6a969',i*.172,.144,.187,.038,.021,.011)
  }
  const registered=label(basket,'등록',-.043,.081,.179,.215,.083,cream,dark)
  const waiting=label(basket,'대기',-.043,.081,.179,.215,.083,cream,dark)
  for(let i=0;i<3;i++)rim('#0d4844',.089+i*.034,.081,.178,.015,.055,.005)

  let incoming=-1,flight=null,current=null,small=false
  function arrange(s){
    small=innerWidth/innerHeight<1.2
    // 세로 화면에서는 미등록 물건 위를 막지 않도록 마지막 스캔 뒤에만 앞으로 옮긴다.
    const centered=small&&s.read.size===s.order.items.length
    basket.position.set(centered?.08:.808,.944,centered?3.38:3.25)
    basket.scale.setScalar(small?.92:1)
  }
  function sync(s){
    current=s
    flight=null
    if(s.served>served&&s.receipts?.length)receipt(s.receipts.at(-1))
    if(s.served<served)paperAge=2
    served=s.served
    paintScreen(s,incoming>=0)

    goods.clear()
    const heldForRequest=!!s.request&&s.ready
    waiting.visible=heldForRequest;registered.visible=!heldForRequest
    basket.visible=!!s.scanned.length||heldForRequest
    arrange(s)
    const scanned=heldForRequest?[...s.order.items.keys()]:[...s.read]
    const gift=s.order.gift==='later'?s.order.promo:null
    let packed=0,seenGift=false
    for(const index of scanned){
      const sku=s.order.items[index]
      if(gift===sku){
        if(seenGift)continue
        seenGift=true
      }
      const item=product(sku)
      item.position.set((packed%2-.5)*.19,.028,packed<2?.075:-.075)
      item.scale.setScalar(1.05)
      item.rotation.y=packed%2?-.161:.131
      goods.add(item);packed++
      if(incoming===index){
        const start=new T.Vector3(-.66,1.121,3.61)
        basket.worldToLocal(start)
        flight={item,start,to:item.position.clone(),angle:item.rotation.y,age:0}
        item.position.copy(start)
      }
    }
    incoming=-1
  }
  function tick(dt){
    if(current&&small!==(innerWidth/innerHeight<1.2))arrange(current)
    if(paperAge<2){
      paperAge+=dt
      const h=.125*T.MathUtils.smoothstep(paperAge,0,.32)*(1-T.MathUtils.smoothstep(paperAge,1.55,1.99))
      slip.position.y=1.086+h*.5
      slip.scale.y=h
    }
    slip.visible=paperAge<2
    if(!flight)return
    const {item,start,to,angle}=flight
    const u=Math.min(1,(flight.age+=dt)/.445)
    const f=u*u*(3-2*u)
    item.position.lerpVectors(start,to,f)
    item.position.y+=Math.sin(Math.PI*u)*.234
    item.rotation.y=angle+Math.PI*(1-f)
    item.rotation.x=-.13*Math.sin(Math.PI*u)
    if(u===1){flight=null;paintScreen(current,false)}
  }
  return {sync,fly(index){incoming=index},tick}
}

export function makeEquipment(scene,camera,fixtures){
  // 실제 선반과 계산대의 물건만 따로 갱신한다. 손에 든 물건은 같은 모델을 사용한다.
  const stock=new T.Group(), checkout=new T.Group(),cart=crate(), cargo=new T.Group()
  const rack=new T.Group(), chilled=new T.Group(), shelf=new T.Group()
  const delivery=new T.Group()
  scene.add(stock,checkout,rack,chilled,shelf)
  camera.add(cart,delivery);cart.add(cargo)
  const till=register(scene,fixtures)
  const scanPoint=new T.Vector3(-.66,1.225,3.61)
  const beam=new T.Mesh(boxGeometry,new T.MeshBasicMaterial({color:'#ff3858'}))
  beam.position.copy(scanPoint);beam.scale.set(.172,.018,.012)
  scene.add(beam)
  const flash=new T.PointLight(0x54ffc1,0,.62)
  flash.position.copy(scanPoint);flash.position.z+=.08;scene.add(flash)
  const stripe=new T.Mesh(boxGeometry,new T.MeshBasicMaterial({color:0xff3754,transparent:true,opacity:.82,depthTest:false}))
  stripe.renderOrder=12
  const hold=new T.Group()
  camera.add(hold)
  let entries=[],held=null,fade=0,started=0,aligned=false
  let keys=[],current
  const vec=new T.Vector3()
  function anchor(id,object,y,size,name,opts={}){
    entries.push({id,object,offset:new T.Vector3(0,y,0),size,name,...opts})
  }
  function token(parent,model,x,y,z,scale=1,rot=0){
    model.position.set(x,y,z)
    model.scale.setScalar(scale)
    model.rotation.y=rot
    parent.add(model)
    return model
  }
  function counter(s){
    till.sync(s)
    checkout.clear()
    if(!s.ready)return
    if(s.request){
      const {event,order}=s.request
      order.forEach((j,i)=>{
        const x=-.08+i*.27
        const item=token(checkout,prop(event.id,j),x,.95,3.34,1.26)
        shadow(checkout,x,.94,3.34,.29,.23)
        anchor('prop-'+j,item,.11,[.18,.23],item.name,{source:true,station:'pos'})
      })
      const tray=new T.Group()
      block(tray,mint,0,.012,0,.31,.024,.32)
      for(const i of [-1,1])block(tray,mint,i*.15,.07,0,.02,.14,.32)
      block(tray,'#79c2a3',0,.04,.16,.32,.08,.02)
      label(tray,event.target,0,.05,.173,.31,.071,cream,dark)
      token(checkout,tray,-.397,.94,3.53)
      anchor('return',tray,.11,[.32,.24],event.target,{target:true,station:'pos'})
      return
    }
    const list=s.order.items
    for(let i=0;i<list.length;i++){
      if(s.read.has(i))continue
      const {x}=counterPosition(i,list.length)
      shadow(checkout,x,.939,3.34,.31,.24)
      const item=token(checkout,product(list[i]),x,.95,3.34,1.35)
      anchor('item-'+i,item,.098,[.17,.225],item.name,{source:true,station:'pos',barcode:true})
    }
    if(s.read.size<list.length)anchor('scanner',beam,0,[.34,.29],'스캐너',{target:true,station:'pos',worldSize:true})
  }

  function warehouse(s){
    rack.clear()
    const {load}=s
    const piles=load.rack.length?load.rack:['snack','bread','milk']
    for(const [i,sku] of piles.entries()){
      const x=-3.65+(i-1)*.49
      const count=s.market.stock[sku].back.length
      label(rack,GOODS[sku].name+' · '+count,x,1.056,-4.593,.431,.106,cream,dark)
      if(count<=0)continue
      for(let j=1;j<Math.min(count,3);j++)token(rack,product(sku),x+(j===1?-.106:.106),1.17,-4.986,1.24)
      const model=token(rack,product(sku),x,1.17,-4.790,1.53)
      if(load.phase==='packing')anchor('rack-'+sku,model,.1,[.2,.24],model.name,{station:'warehouse',source:true})
    }
    cargo.clear()
    load.packed.forEach((sku,i)=>{
      if(!sku)return
      const x=(i-(load.slots.length-1)/2)*.20
      const item=token(cargo,product(sku),x,.016,0,1.19)
      if(load.phase==='shelving')anchor('pack-'+i,item,.116,[.16,.23],item.name,{source:true,station:'stock'})
    })
    if(load.phase==='packing'||load.phase==='ready'){
      const ready=load.phase==='ready'
      anchor(ready?'lift':'cart',cart,.093,[1.08,.28],ready?'상자 들기':'운반 상자',{station:'warehouse',target:!ready})
    }
  }

  // 가장 최근의 진열 상태를 표시한다. 고객이 집을 때는 다른 조작 대상을 다시 만들지 않는다.
  function display(s){
    stock.clear()
    const load=s.load
    for(const sku of SKUS){
      const row=s.market.stock[sku],count=shelfCount(row)
      const center=shelfPosition(sku,2)
      const active=load.phase==='shelving'&&load.sku===sku
      for(let k=0;k<row.cells.length;k++){
        const {x,y,z}=shelfPosition(sku,k)
        const serial=row.cells[k]
        const slot=active?load.gaps.indexOf(k):-1
        if(serial!==null){
          const item=token(stock,product(sku),x,y,z)
          item.userData.unit=serial
          item.name='shelf-'+sku+'-'+k
          shadow(stock,x,y+.001,z,.215,.175)
        }else if(slot>=0&&!load.filled[slot]){
          block(stock,'#10665d',x,y+.103,.177,.178,.2,.017)
          label(stock,'+',x,y+.102,.191,.133,.135,'#c2f7c7','#007058')
          block(stock,'#97efbd',x,y,.367,.172,.006,.23)
          const marker=token(stock,new T.Group(),x,y,.367)
          anchor('slot-'+slot,marker,.106,[.18,.24],GOODS[sku].name+' 빈칸',{station:'stock',target:true,sku})
        }else{
          block(stock,count<=LOW?'#ffb567':'#d7cdb5',x,y,.37,.16,.004,.223)
        }
      }
      const bg=count===0?'#a43123':count<=LOW?'#ac4c0a':mint
      label(stock,GOODS[sku].name+'  '+GOODS[sku].price.toLocaleString('ko-KR')+'원',center.x-.093,center.y-.026,.517,.65,.07,mint)
      label(stock,count?count+'개':'품절',center.x+.341,center.y-.026,.518,.19,.07,bg)
    }
  }

  function services(s){
    chilled.clear();shelf.clear();delivery.clear()
    const rot=-Math.PI/2
    const picking=!!s.pickup
    const coldTask=picking||!s.done.includes('cold')&&s.duty.missions.includes('cold')
    for(let i=0;i<3;i++){
      const z=-2.728+i*.208
      if(!picking&&s.done.includes('cold')&&s.dates[i]<0)continue
      const sku=picking?s.cooler[i]:'milk'
      const model=token(chilled,product(sku),4.24,.992,z,1.23,rot)
      const name=picking?GOODS[sku].name:dateLabel(s,s.dates[i])
      if(coldTask){
        label(chilled,name,4.086,1.016,z,.203,.072,cream,dark,rot)
        anchor('cold-'+i,model,.11,[.16,.21],name,{station:'cold',source:true})
      }
    }
    if(coldTask){
      const bin=token(chilled,new T.Group(),3.845,.73,-2.52,1,rot)
      block(bin,mint,0,.04,0,.52,.08,.28)
      block(bin,'#b5dcd3',0,.081,0,.46,.008,.225)
      const name=picking?'픽업 바구니':'판매 제외함'
      label(bin,name,0,.058,.16,.46,.102,mint)
      anchor('coolbox',bin,.093,[.52,.21],name,{station:'cold',target:true})
    }
    fixtures.boxes.visible=!s.collecting&&s.done.includes('parcel')
    fixtures.lockerRow.visible=!s.collecting
    if(s.collecting){
      s.claim.labels.forEach((code,i)=>{
        const model=token(shelf,parcel(code),4.455,1.132,1+(i-1)*.54,1.55,rot)
        anchor('claim-'+i,model,.1,[.288,.245],code,{station:'parcel',source:true})
      })
      block(delivery,mint,0,.048,0,.67,.076,.28)
      block(delivery,'#c9edd3',0,.09,0,.63,.02,.246)
      label(delivery,'수령 확인대',0,.059,.15,.51,.094,mint)
      anchor('verify',delivery,.124,[.66,.29],'수령 확인대',{station:'parcel',target:true})
    }else if(!fixtures.boxes.visible&&s.duty.missions.includes('parcel')){
      s.parcels.forEach((code,i)=>{
        const model=token(delivery,parcel(code),(i-1)*.346,0,0)
        anchor('parcel-'+i,model,.1,[.285,.24],code,{station:'parcel',source:true})
      })
      const slot=token(shelf,new T.Group(),4.28,1.13,1,1,rot)
      block(slot,'#96ffcf',0,0,0,.495,.02,.19)
      label(slot,'접수함',0,.121,-.23,.4,.15)
      anchor('locker',slot,.154,[.52,.4],'택배 접수함',{station:'parcel',target:true})
    }
    if(s.wet&&!s.sign){
      anchor('sign',fixtures.caution,.25,[.405,.51],'안전 표지',{station:'clean',source:true})
      const mark=token(shelf,new T.Group(),3.55,.015,-1.32)
      panel(mark,shade,0,.001,0,.4,.34).rotation.x=-Math.PI/2
      anchor('safe',mark,.122,[.4,.39],'표지 놓을 곳',{station:'clean',target:true})
    }
    fixtures.caution.visible=s.wet
    fixtures.caution.position.set(s.sign?3.55:2.43,0,s.sign?-1.32:-.66)
    fixtures.caution.rotation.y=s.sign?-.25:.33
  }

  function arrange(){
    const half=.96*Math.tan(T.MathUtils.degToRad(camera.fov/2))
    for(const root of [cart,delivery]){
      root.position.set(0,-.595*half,-.96)
      root.scale.setScalar(half*Math.min(1.12,1.34*camera.aspect))
      root.rotation.x=.24
    }
  }
  function sync(s){
    current=s
    keys=[];entries=[]
    counter(s);warehouse(s);display(s);services(s)
    keys=entries.filter(entry=>entry.station===s.place)
    arrange()
  }
  function visible(focus){
    const {place,load}=current
    cart.visible=load.phase==='carrying'||(focus&&(
      place==='warehouse'&&['ready','packing'].includes(load.phase)||
      place==='stock'&&load.phase==='shelving'))
    delivery.visible=focus&&place==='parcel'
  }

  function project(point){
    vec.copy(point).project(camera)
    if(vec.z>1||vec.z< -1)return null
    return {x:(vec.x+1)*innerWidth*.5,y:(1-vec.y)*innerHeight*.5}
  }
  const center=new T.Vector3(),scale=new T.Vector3()
  function bounds(entry){
    center.copy(entry.offset)
    entry.object.localToWorld(center)
    const screen=project(center)
    if(!screen)return null
    if(entry.worldSize)scale.setScalar(1)
    else entry.object.getWorldScale(scale)
    const px=innerHeight/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.max(.1,-center.applyMatrix4(camera.matrixWorldInverse).z))
    screen.w=Math.max(43,px*entry.size[0]*scale.x)
    screen.h=Math.max(44,px*entry.size[1]*scale.y)
    return screen
  }

  function grab(key,x,y){
    const item=keys.find(k=>k.id===key)
    if(!item?.source)return
    held=item
    const clone=item.object.clone()
    clone.visible=true
    clone.rotation.set(0,0,0)
    clone.scale.setScalar(key==='sign'?.55:1)
    clone.position.copy(item.offset).multiplyScalar(-clone.scale.x)
    item.object.visible=false
    hold.clear();hold.add(clone)
    if(item.barcode){
      aligned=false
      stripe.position.set(0,-.013,-.082)
      stripe.scale.set(.13,.006,.003)
      hold.add(stripe)
    }
    started=performance.now()
    move(x,y)
    return item
  }
  function move(x,y,overScanner=false){
    aligned=overScanner
    const hh=.64*Math.tan(T.MathUtils.degToRad(camera.fov/2))
    hold.position.set((x*2/innerWidth-1)*camera.aspect*hh,(1-y*2/innerHeight)*hh,-.64)
    hold.scale.setScalar(2*hh*Math.min(.195,innerWidth/innerHeight*.34)/.24)
  }
  function release(ok=false){
    if(!held)return
    held.object.visible=true
    if(ok&&held.barcode){
      fade=.38
      till.fly(Number(held.id.split('-')[1]))
    }
    held=null;aligned=false
    hold.clear()
  }
  function tick(t,dt){
    if(held){
      const turn=Math.min(1,(performance.now()-started)/215)
      hold.rotation.y=held.barcode?Math.PI*(1-(1-turn)**3):Math.sin(t*3)*.12
      hold.rotation.x=held.barcode?0:-.09
      stripe.position.y=-.013+.026*Math.sin(t*11)
      stripe.visible=aligned&&turn>.56
    }
    till.tick(dt)
    fade=Math.max(0,fade-dt)
    beam.material.color.set(fade?'#3effa8':'#ff3545')
    flash.intensity=fade*.28
  }
  function refreshCounter(){
    entries=entries.filter(e=>e.station!=='pos')
    counter(current)
    keys=entries.filter(e=>e.station===current.place)
  }
  function refreshStock(){
    entries=entries.filter(e=>!e.id.startsWith('slot-'))
    display(current)
    keys=entries.filter(e=>e.station===current.place)
  }
  return {sync,visible,arrange,grab,move,release,tick,bounds,project,refreshCounter,refreshStock,stock,
    get keys(){return keys},get held(){return held}}
}

