import {profiles} from './people.js'
import {icon,portrait} from './ui.js'
import {alerts,priorityStock,shelfCount,BAYS,SKUS,CAPACITY,LOW} from './market.js'
import {GOODS,STATIONS,total,dateLabel} from './game.js'
import {tenderType,remaining,giftPolicy,receipt} from './hands.js'

export const $=q=>document.querySelector(q)
export const money=n=>n.toLocaleString('ko-KR')+'원'
export const button=(text,action,cls='')=>'<button data-action="'+action+'" class="'+cls+'">'+text+'</button>'
export const primary=(text,action)=>button('<span>'+text.replace(/\s*→$/,'')+'</span>'+icon('right'),action,'primary')
const work=$('#work'),tasks=$('aside'),speech=$('#speech')
const taskIcon={pos:'register',stock:'shelf',warehouse:'box',clean:'broom',cold:'ice',parcel:'box',pickup:'bag',claim:'checkList'}
const badge=(pic,kind='')=>'<span class="medallion '+kind+'">'+pic+'</span>'
function note(lead,detail,progress='',art='',type=''){
  const emblem=art||icon(taskIcon[document.body.dataset.station]||'basket')
  return '<div class="note '+type+'">'+badge(emblem)+'<div class="objective"><strong>'+lead+'</strong><small>'+detail+'</small></div>'+
    (progress?'<b class="readout">'+progress+'</b>':'')+'</div>'
}
function segments(value,max){
  return '<span class="segments" aria-hidden="true">'+Array.from({length:max},(_,i)=>'<i class="'+(i<value?'fill':'')+'"></i>').join('')+'</span>'
}
function count(value,max){
  return '<span>'+value+' / '+max+'</span>'+segments(value,max)
}
const names=Object.fromEntries(profiles.map(({id,name})=>[id,name]))

let timer,tagTimer
export function countFlash(s,sku,change){
  const tag=$('#pickTag')
  clearTimeout(tagTimer)
  tag.hidden=true
  if(!sku)return
  const n=shelfCount(s.market.stock[sku])
  tag.innerHTML=portrait(sku,'mini-goods')+'<span>'+GOODS[sku].name+'　'+(n-change)+'</span>'+icon('right')+'<b>'+n+'개</b>' 
  tag.className=change>0?'filled':n<=LOW?'low':''
  tag.hidden=false
  tagTimer=setTimeout(()=>{tag.hidden=true},1150)
}
export function hint(text,kind='ok'){
  clearTimeout(timer)
  const el=$('#toast')
  el.replaceChildren()
  if(text){
    el.innerHTML=icon(kind==='retry'?'alert':kind==='scan'?'scan':'check')
    el.append(text)
  }
  el.className=kind
  timer=setTimeout(()=>{el.textContent=''},kind==='retry'?3800:2450)
}
export function talk(s,text){
  const name=names[s.personas[s.served]]??'손님'
  const line=name+' '+text
  if(speech.dataset.line!==line){
    speech.dataset.line=line
    speech.innerHTML=text?'<span>'+name+'</span><b>'+text+'</b>':''
  }
  speech.hidden=!text||s.place!=='pos'||!s.count
}
export function bubble(p,eq){
  if(!p||!eq||!speech.textContent){speech.hidden=true;return}
  const pos=eq.project(p)
  speech.hidden=!pos||pos.x<0||pos.x>innerWidth||p.z<2.08||p.x< -1.45
  if(speech.hidden)return
  const w=speech.offsetWidth,h=speech.offsetHeight
  const left=Math.max(12,Math.min(pos.x-w*.42,innerWidth-w-12))
  const top=Math.max(innerHeight<520?54:85,pos.y-h+10)
  if(left<176&&top<(innerHeight<620?106:124)){
    speech.hidden=true
    return
  }
  speech.style.left=left+'px';speech.style.top=top+'px'
  speech.style.setProperty('--tail',Math.min(w-22,Math.max(20,pos.x-left))+'px')
}
export function statusQueue(s){
  const patience=s.calm?0:s.duty.patience
  const el=$('#queue')
  if(el)el.textContent=s.count?('손님 '+s.count+'명 · '+(!patience?'천천히 해봐요':s.spill?'안전 우선':s.wait>=patience?'양해를 구해요':(patience-s.wait)+'초')):s.served===s.duty.orders?'응대 완료':'쇼핑 중'
}
export function isDone(s,id){
  if(id==='pos')return s.served===s.duty.orders
  if(id==='stock')return !alerts(s.market).length&&s.load.phase==='idle'&&s.done.includes('stock')
  if(id==='pickup')return !s.pickup
  if(id==='cold'&&!s.duty.missions.includes('cold'))return !s.pickup
  if(id==='claim')return !!s.claim?.done
  if(id==='clean'&&s.spill)return false
  return s.done.includes(id)
}
export function stockPlace(s){
  return ['shelving','done'].includes(s.load.phase)?'stock':'warehouse'
}
export function list(s){
  const shift=s.duty
  const ids=['pos',...shift.missions]
  if(s.withPickup)ids.push('pickup')
  if(!ids.includes('stock')&&(alerts(s.market).length||s.load.phase!=='idle'||s.done.includes('stock')))ids.push('stock')
  if(s.spill)ids.unshift('clean')
  if(s.claim)ids.push('claim')
  const labels={pos:'손님 계산 '+s.served+'/'+shift.orders,
    stock:stockLabel(s),
    cold:'소비기한 확인',parcel:'택배 접수',clean:s.spill?'먼저 물기 닦기':'바닥 청소',pickup:'축제 픽업',claim:'소포 수령 확인'}
  return {labels,ids}
}

export function hud(s){
  const {ids,labels}=list(s),shift=s.duty
  const done=ids.filter(id=>isDone(s,id)).length
  const story=s.mode==='story',manager=s.mode==='manager'
  const title=story?s.day+'일차':manager?'점장 '+s.day+'일':shift.name
  const period=story?'입대 D−'+(101-s.day):shift.time
  const face=badge(portrait('apron'),'hero')
  const stamp='<div><strong>'+title+'</strong><small>'+icon(['sun','rain','moon'][s.shift])+period+'</small></div>'
  $('#shift').innerHTML=face+stamp
  const counter=$('#score')
  if(story){
    counter.innerHTML='<span class="trust-label">신뢰</span><span class="hearts" aria-hidden="true">'+
      Array.from({length:5},(_,i)=>'<i class="'+(i<s.trust?'full':'')+'">'+icon('heart')+'</i>').join('')+
      '</span><b>'+s.trust+'/5</b>'
  }else{
    counter.innerHTML=icon(manager?'wallet':'star')+'<strong>'+(manager?'매출 '+money(s.receipts.reduce((a,b)=>a+b.paid,0)):s.score.toLocaleString('ko-KR')+'점')+'</strong>'
  }
  const navTitle=icon('checkList')+'<strong>오늘의 업무</strong><span>'+done+'/'+ids.length+'</span>'+icon('down')
  tasks.innerHTML=button(navTitle,'fold','task-title')+
    (s.fold?'':'<section class="jobs">'+ids.map(id=>{
      const active=s.collecting?id==='claim':id==='stock'?['warehouse','stock'].includes(s.place):s.place==='cold'&&s.pickup?id==='pickup':id===s.place
      const check=isDone(s,id)
      return button('<i>'+icon(check?'check':taskIcon[id])+'</i><span><b>'+labels[id]+'</b>'+(id==='pos'?'<small id="queue"></small>':'')+'</span>'+icon('next'),'go-'+id,check?'done':active?'current':'')
    }).join('')+'</section>')
  tasks.querySelector('button').setAttribute('aria-expanded',String(!s.fold))
  statusQueue(s)
  updateInventory(s)
  document.body.dataset.mode=s.mode
  document.body.dataset.station=s.place
  document.body.classList.toggle('carrying',s.load.phase==='carrying')
  document.body.classList.toggle('mopping',s.place==='clean'&&s.sign&&s.wet)
  document.body.classList.toggle('asking',!!s.request&&s.place==='pos')
  speech.hidden=true
}

export function purchaseDetails(s){
  const {paid,kind,reserved,promo}=receipt(s)
  const prices=new Map()
  let subtotal=0
  for(const id of s.scanned){
    subtotal+=GOODS[id].price
    prices.set(id,(prices.get(id)??0)+1)
  }
  const rows=Array.from(prices,([id,n])=>'<li>'+portrait(id,'mini-goods')+
    '<span>'+GOODS[id].name+'<small>'+money(GOODS[id].price)+' × '+n+'</small></span><b>'+money(GOODS[id].price*n)+'</b></li>').join('')
  const offer=promo&&subtotal>paid?'<div class="coupon"><b>1+1 · '+GOODS[promo].name+'</b><b>−'+money(subtotal-paid)+'</b><small>증정품 '+(reserved?'보관':'지금 수령')+'</small></div>':''
  const who=profiles.find(p=>p.id===s.personas[s.served])
  return '<div class="customer-line">'+portrait(who.id)+'<span>'+who.name+' 님</span><b>상품 '+s.scanned.length+'개</b></div>'+
    '<ul class="sale-items">'+rows+'</ul><div class="sale-sums">'+offer+
    '<div class="due"><span>결제할 금액</span><strong>'+money(paid)+'</strong></div>'+
    (kind==='cash'?'<div><span>받은 돈</span><b>'+money(s.order.tender)+'</b></div><div><span>세어 둔 거스름돈</span><b>'+money(s.change)+'</b></div>':
      '<div><span>결제 수단</span><b>카드</b></div>')+
    '</div>'+primary('계산으로 돌아가기','resume')
}
function receiptButton(lead,amount,style){
  return '<button class="receipt-button '+style+'" data-action="details" aria-haspopup="dialog" title="구매 내역 보기">'+
    lead+'<strong>'+amount+'</strong><span class="detail-link">내역'+icon('next')+'</span></button>'
}
function payment(s){
  const amount=total(s.order)
  const summary='합계 '+money(amount)
  const policy=giftPolicy(s.order),later=s.order.gift==='later'
  const gift=policy?'<div class="gift"><b>'+GOODS[s.order.promo].name+' 1+1</b>'+
    (policy==='choice'?button('지금 수령','gift-now',later?'':'chosen')+button('보관','gift-later',later?'chosen':''):'<span>증정품 즉시 수령</span>')+'</div>':''
  if(tenderType(s)==='card')return '<div class="ticket card">'+gift+'<div class="card-pay">'+receiptButton(badge(icon('card')),summary,'card-details')+primary('카드 승인 확인','card')+'</div></div>'
  const pieces=n=>{
    const qty=s.coins.filter(v=>v===n).length
    return '<i data-amount="'+n+'"'+(qty?'':' hidden')+'>'+(qty?'×'+qty:'')+'</i>'
  }
  const undo='<button data-action="undo" aria-label="마지막 지폐나 동전 한 개 취소" title="한 개 취소"'+(s.coins.length?'':' disabled')+'>'+icon('undo')+'</button>'
  return '<div class="ticket till">'+receiptButton(icon('receipt'),summary+' · 받은 돈 '+money(s.order.tender),'till-heading')+gift+
    '<div class="row cash-drawer">'+[5000,1000,500,100].filter(n=>n<=s.order.tender).map(n=>
      button('<span>'+money(n)+'</span>'+pieces(n),'money-'+n,(n>500?'bill':'coin')+' money-'+n)).join('')+
    '</div><div class="row change">'+button('다시 세기','resetcash')+undo+primary('거스름돈 '+money(s.change)+' 건네기','cash')+'</div></div>'
}
function pos(s){
  if(!s.ready){
    const person=s.market.people[s.served]
    if(!person)return ''
    const blocked=person.blocked
    const status=blocked?GOODS[blocked].name+' 품절':person.phase==='unloading'?'계산대에 올리는 중':['line','joining'].includes(person.phase)?'계산대로 가는 중':'상품을 고르는 중'
    const items=person.basket.map(({sku})=>GOODS[sku].name).join(' · ')
    return '<div class="cart-note">'+note(names[s.personas[s.served]]+' · '+status,
      blocked?'상품을 채워 주면 다시 고르기 시작해요.':items||'손님이 담은 물건만 계산대에 올라와요.',count(person.basket.length,person.plan.items.length),portrait(s.personas[s.served]),'patron')+
      (blocked?primary('보충하러 가기','go-stock'):'')+'</div>'
  }
  if(s.request){
    const {event,answer}=s.request
    return note(event.title+' · '+event.target+'에 놓기',event.request[answer], '',icon('spark'),'request')
  }
  const n=s.read.size,max=s.order.items.length
  if(n===max)return payment(s)
  const price=total({items:s.scanned,promo:s.order.promo})
  return note('상품을 집어 스캐너로',n?'등록 '+money(price)+(s.order.promo?' · '+GOODS[s.order.promo].name+' 1+1':''):'상품을 끌거나 두 곳을 차례로 눌러요.',count(n,max),icon('scan'),'scanning')
}

export function dock(s,shop){
  const {load,place}=s
  if(shop.equipment.held){
    const {name,id}=shop.equipment.held
    const target={item:'빨간 스캐너',rack:'운반 상자',pack:'같은 상품의 빈칸',prop:s.request?.event.target,
      sign:'표시된 안전 구역',cold:s.pickup?'픽업 바구니':'판매 제외함',parcel:'접수함',claim:'수령 확인대'}[id.split('-')[0]]
    work.innerHTML='<div class="in-hand">'+note(name+' → '+target,'놓을 곳을 누르거나 끌어다 놓으세요.','',icon('move'))+button('내려놓기','cancel')+'</div>'
    return
  }
  if(load.phase==='carrying'){
    work.innerHTML='<div class="walk">'+note('진열대로 운반 중','화살표를 따라 걸어요. 상자 안에 '+load.slots.length+'개가 있어요.')+primary(shop.automatic?'잠깐 멈추기':'진열대까지 걷기','walk')+'</div>'
    return
  }
  if(!shop.focused){
    work.innerHTML=primary(STATIONS[place]+' 복귀','go-'+place)
    return
  }
  const {labels,ids}=list(s)
  if(s.collecting){
    work.innerHTML=note('손님 수령표　'+s.claim.token,'같은 코드의 소포를 확인대로 옮겨요.','',icon('checkList'))
    return
  }
  if(place==='stock'&&load.phase==='idle'&&alerts(s.market).length){
    work.innerHTML=primary(stockLabel(s)+' →','go-stock')
    return
  }
  if(isDone(s,place)&&!(place==='cold'&&s.pickup)){
    const waiting=s.market.people[s.served]?.blocked
    const id=waiting?'stock':ids.find(k=>!isDone(s,k))
    work.innerHTML=id?primary(labels[id]+' →','go-'+id):''
    return
  }
  if(place==='pos'){
    const alert=s.claim&&!s.claim.done&&!s.request&&s.read.size<s.order.items.length?
      button(s.served===1?'소포 손님 도착 · 계산 보류하고 확인':'기다리는 소포 손님 응대','go-claim','call'):''
    work.innerHTML=alert+pos(s)
  }
  else if(place==='warehouse'){
    const manifest=[...new Set(load.slots)].map(id=>GOODS[id].name+' '+remaining(load,id)+'개').join(' · ')
    work.innerHTML=load.phase==='ready'?primary('상자 들기　→','lift'):note(manifest,'창고 선반에서 집어 상자 안에 담아요.',count(load.packed.length,load.slots.length),portrait(load.sku,'mini-goods'))
  }else if(place==='stock'){
    const row=s.market.stock[load.sku]
    work.innerHTML=note(GOODS[load.sku].name+' 보충 · 매대 '+shelfCount(row)+'개','상자에서 꺼내 ＋ 칸에 채워요.',count(load.filled.filter(Boolean).length,load.slots.length),portrait(load.sku,'mini-goods'))
  }else if(place==='clean'){
    const n=Math.round(shop.cleaning.progress*100)
    work.innerHTML=s.sign?note('물기를 따라 밀대를 움직여요','여러 번 쓸어 닦아요. 방향키로도 닦을 수 있어요.','<span id="percent">'+n+'%</span>')+
      '<progress max="100" value="'+n+'" aria-label="청소 진행률"></progress>':note('안전 표지부터 놓아요','노란 표지를 집어 물기 옆 표시로 옮겨요.')
  }else if(place==='cold'){
    work.innerHTML=s.pickup?note('축제 픽업 #23 · '+GOODS[s.pickup].name,'주문한 상품을 픽업 바구니에 담아요.','',portrait(s.pickup,'mini-goods')):note('오늘은 '+dateLabel(s),'소비기한이 지난 우유를 판매 제외함에 넣어요.')
  }else if(place==='parcel')work.innerHTML=note('접수 번호　'+s.code,'운송장 번호가 같은 상자를 접수함에 넣어요.')
}

function stockLabel(s){
  if(s.load.phase==='carrying')return '상자 운반'
  if(s.load.phase==='shelving')return '상품 진열'
  if(s.load.sku)return GOODS[s.load.sku].name+' 검품'
  const sku=priorityStock(s.market)
  if(sku)return GOODS[sku].name+(shelfCount(s.market.stock[sku])?' 보충':' 품절')
  return s.done.includes('stock')?'재고 보충':'매대 재고'
}
export function updateInventory(s){
  const low=alerts(s.market)
  const b=$('#inventory')
  b.classList.toggle('urgent',!!low.length)
  b.innerHTML=icon('box')+'<span>재고</span>'+(low.length?'<b>'+low.length+'</b>':'')
  b.setAttribute('aria-label','매대 재고 확인'+(low.length?' · 부족 '+low.length+'종':''))
  const label=tasks.querySelector('[data-action="go-stock"]')
  if(label){
    label.querySelector('span b').textContent=stockLabel(s)
    label.classList.toggle('urgent',!!low.length)
    if(!isDone(s,'stock')){label.classList.remove('done');label.querySelector('i').innerHTML=icon('shelf')}
  }
}
export function inventoryList(s){
  const busy=s.load.phase!=='idle'
  return '<p>한 개 이하인 상품부터 골라 채워 주세요.</p>'+
    '<div class="stock-list">'+SKUS.map(sku=>{
      const row=s.market.stock[sku],n=shelfCount(row)
      const ready=!s.spill&&(!busy||s.load.sku===sku)&&n<CAPACITY&&row.back.length
      const badge=n===0?'품절':n<=LOW?'부족':n===CAPACITY?'가득':'보충'
      return '<button data-action="restock-'+sku+'" data-qty="'+n+'" data-back="'+row.back.length+'" '+
        (ready?'':'disabled')+'>'+portrait(sku,'mini-goods')+'<span>'+GOODS[sku].name+'<small>'+(BAYS[sku][0]<0?'간식':'냉장')+' · 창고 '+row.back.length+'개</small></span>'+
        '<b>'+count(n,CAPACITY)+'</b><em class="'+(n<=LOW?'short':'')+'">'+(s.load.sku===sku?'진행 중':badge)+'</em></button>'
    }).join('')+'</div>'+button('돌아가기','resume')
}
