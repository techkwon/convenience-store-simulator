// 터치와 마우스는 한 번에 물건 하나만 잡는다. 탭 두 번과 드래그는 같은 판정을 쓴다.
export function controls(shop,actions){
  const stage=document.getElementById('stage')
  const targets=document.querySelector('#targets')
  const path=document.querySelector('#line')
  const eq=shop.equipment
  let nodes=[],pointer=null,selected=null,readTimer
  function stopReading(){
    clearTimeout(readTimer);readTimer=null
  }
  const get=(x,y,targetsOnly=false)=>{
    const el=document.elementFromPoint(x,y)?.closest('[data-hit]')
    const caption=el&&nodes.find(n=>n.b===el&&(!targetsOnly||n.target))
    if(caption)return caption
    let nearest=null,distance=Infinity
    for(const n of nodes){
      if(targetsOnly&&!n.target)continue
      const dx=Math.abs(x-n.x),dy=Math.abs(y-n.y)
      if(dx>n.w/2+4||dy>n.h/2+4)continue
      const d=(dx/n.w)**2+(dy/n.h)**2
      if(d<distance){nearest=n;distance=d}
    }
    return nearest
  }
  // 한 프레임 사이에 상품을 빠르게 통과시켜도 판독창 중앙과 만났는지 확인한다.
  function crossed(p,x,y){
    if(!selected?.barcode)return null
    const scanner=nodes.find(n=>n.id==='scanner')
    if(!scanner)return null
    const dx=x-p.x,dy=y-p.y
    const t=((scanner.x-p.x)*dx+(scanner.y-p.y)*dy)/(dx*dx+dy*dy)
    if(!(t>0&&t<1))return null
    return Math.abs(p.x+t*dx-scanner.x)<scanner.w*.34&&
      Math.abs(p.y+t*dy-scanner.y)<scanner.h*.27?scanner:null
  }
  function layout(){
    targets.replaceChildren()
    nodes=[]
    if(!shop.focused)return
    for(const entry of eq.keys){
      const pos=eq.bounds(entry)
      if(!pos)continue
      const b=document.createElement('button')
      b.type='button'
      b.dataset.hit=entry.id
      b.className=entry.source?'source':entry.target?'destination':'handle'
      b.setAttribute('aria-label',entry.name+(entry.source?' 집기':entry.target?'에 놓기':''))
      Object.assign(b.style,{left:pos.x+'px',top:pos.y+'px',width:pos.w+'px',height:pos.h+'px'})
      b.tabIndex=0
      const node={...pos,...entry,b}
      b.addEventListener('click',e=>{if(e.detail===0)activate(node)})
      if(!entry.source&&!entry.sku){
        const caption=document.createElement('span')
        caption.textContent=entry.name
        b.appendChild(caption)
      }
      targets.appendChild(b)
      nodes.push(node)
    }
  }
  function guide(x,y){
    if(!selected)return
    const dest=nodes.find(n=>n.target&&(!n.sku||n.sku===selected.object.userData.id))
    if(!dest)return
    const dx=dest.x-x,dy=dest.y-y
    const distance=Math.hypot(dx,dy)
    if(distance<65){path.setAttribute('d','');return}
    const mx=x+dx*.54,my=y+dy*.54-Math.min(54,Math.abs(dx)*.20)
    path.setAttribute('d','M '+x+' '+y+' Q '+mx+' '+my+' '+(dest.x-dx*24/distance)+' '+(dest.y-dy*24/distance))
  }
  function select(node,x=node.x,y=node.y){
    if(selected)cancel()
    if(!eq.grab(node.id,x,y))return
    selected=node
    document.body.classList.add('holding')
    node.b.classList.add('selected')
    for(const dest of nodes)if(dest.target&&(!dest.sku||dest.sku===node.object.userData.id))dest.b.classList.add('ready')
    guide(x,y)
    actions.held(node)
  }
  function release(ok=false){
    stopReading()
    if(!selected)return
    eq.release(ok)
    selected=null
    document.body.classList.remove('holding')
    for(const n of nodes)n.b.classList.remove('ready','selected','over','resting')
    path.setAttribute('d','')
    actions.held(null)
  }
  function cancel(){
    pointer=null
    shop.cleaning.end()
    release()
  }
  function land(target){
    const source=selected
    if(!source)return
    if(!target?.target){cancel();actions.miss();return}
    const ok=actions.transfer(source.id,target.id)
    release(ok)
    actions.refresh(ok&&target.id==='verify')
  }
  function activate(node){
    if(!node)return
    if(node.target){
      if(selected)land(node)
      else actions.noItem(node.id)
    }else if(node.source){
      if(selected===node)cancel()
      else select(node,node.x,Math.max(80,node.y-58))
    }else actions.handle(node.id)
  }
  function aim(x,y){
    const node=get(x,y)
    if(node)activate(node)
    else if(selected)cancel()
    else if(shop.washing){shop.wipe(x,y);shop.cleaning.end()}
    else actions.pick(shop.pick(x,y))
  }
  // 스캔을 끝낸 터치가 방금 같은 자리에 그려진 결제 버튼까지 누르지 않게 한다.
  // 새 포인터 입력이나 키보드로 누르는 버튼은 그대로 처리한다.
  let stagePress=null
  document.addEventListener('pointerdown',e=>{
    if(e.isPrimary)stagePress=null
  },true)
  document.addEventListener('click',e=>{
    if(stagePress===null||!e.detail)return
    const source=stagePress
    stagePress=null
    if(e instanceof PointerEvent&&e.pointerId>0&&source!==e.pointerId)return
    if(e.target instanceof Node&&stage.contains(e.target))return
    e.preventDefault()
    e.stopPropagation()
  },true)
  stage.addEventListener('pointerdown',e=>{
    if(pointer||e.button!==0||!e.isPrimary||document.querySelector('dialog').open)return
    stagePress=e.pointerId
    const x=e.clientX,y=e.clientY
    const node=get(x,y)
    e.preventDefault()
    if(node?.source&&selected!==node)select(node,x,y)
    stage.setPointerCapture(e.pointerId)
    const type=shop.washing?'wipe':selected?'hold':node?'tap':'look'
    pointer={id:e.pointerId,x,y,startX:x,startY:y,type,node,moved:false,
      previous:!!node?.b.classList.contains('resting')}
    if(type==='wipe')shop.wipe(x,y)
  })
  stage.addEventListener('pointermove',e=>{
    if(!pointer||pointer.id!==e.pointerId)return
    const p=pointer,x=e.clientX,y=e.clientY
    if(Math.hypot(x-p.startX,y-p.startY)>6)p.moved=true
    if(p.type==='wipe')shop.wipe(x,y)
    else if(p.moved&&p.type==='hold'&&selected){
      const target=get(x,y,true)
      const passed=!target&&(p.over||crossed(p,x,y))
      if(passed){pointer=null;land(passed);return}
      const px=target?.x??x,py=target?.y??y
      const scanning=target?.id==='scanner'&&selected.barcode
      p.over=scanning?target:null
      eq.move(px,py,scanning)
      if(scanning&&!readTimer){
        readTimer=setTimeout(()=>{
          if(!pointer||!selected)return
          pointer=null
          land(target)
        },230)
      }
      if(!scanning)stopReading()
      guide(px,py)
      for(const n of nodes)n.b.classList.toggle('over',n===target)
    }else if(p.moved&&p.type==='look')shop.look(x-p.x,y-p.y)
    p.x=x;p.y=y
  })
  stage.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId)return
    const p=pointer,x=e.clientX,y=e.clientY
    pointer=null
    if(p.type==='wipe'){
      shop.wipe(x,y);shop.cleaning.end()
    }else if(selected){
      const target=get(x,y,true)||p.over||crossed(p,x,y)
      if(target||p.moved||Math.hypot(x-p.startX,y-p.startY)>8)land(target)
      else if(p.node===selected&&!p.previous){
        const above=Math.max(76,selected.y-Math.min(80,innerHeight*.118))
        eq.move(selected.x,above);guide(selected.x,above)
        selected.b.classList.add('resting')
      }else cancel()
    }else if(!p.moved)aim(x,y)
  })
  /** @param {PointerEvent} event */
  function interrupted(event){
    if(event.pointerId===pointer?.id)cancel()
  }
  stage.addEventListener('pointercancel',interrupted)
  stage.addEventListener('lostpointercapture',interrupted)
  return {layout,cancel,aim}
}
