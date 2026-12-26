import {settleBasket} from './market.js'
import {SHIFTS,GOODS,total,scan,pay,pendingEvent} from './game.js'

// 같은 상품도 실제 포장 하나마다 계산대 위의 자리가 다르다.
export function readBarcode(s,index){
  if((s.market&&!s.ready)||s.served>=(s.market?.people.length??SHIFTS[s.shift].orders) || !Number.isInteger(index) ||
    !s.order.items[index] || s.read.has(index))return false
  if(!scan(s,s.order.items[index]))return false
  s.read.add(index)
  return true
}

export function tenderType(s){
  return (s.shift+s.served)%2===0 ? 'cash':'card'
}

export function registerPayment(s,kind,change){
  if(kind!==tenderType(s)||s.read.size!==s.order.items.length||pendingEvent(s)==='payment')return false
  if(s.market&&(!s.ready||s.extra||s.market.people[s.served]?.phase!=='counter'))return false
  const ticket=receipt(s)
  if(!pay(s,kind,change))return false
  if(s.market)settleBasket(s,s.served-1,ticket)
  s.receipts.push(ticket)
  s.read.clear()
  return true
}

export function extraRequest(s,sku){
  if(s.market&&(!s.ready||sku!==s.extra))return false
  if(!s.shift||!GOODS[sku]||s.order.extra||s.read.size!==1||s.order.items.length>3)return false
  s.order.items.push(sku)
  s.order.extra=true
  if(s.market)s.extra=null
  if(total(s.order)>s.order.tender)s.order.tender=10000
  return true
}

export function shuffle(values,rng=Math.random){
  const result=values.slice()
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1))
    const tmp=result[i]
    result[i]=result[j]
    result[j]=tmp
  }
  return result
}

export function personasFor(shift,rng=Math.random){
  const cast=shuffle([0,1,2,3,4,5],rng)
  if(!shift){
    cast.splice(cast.indexOf(0),1)
    cast.unshift(0)
  }
  return [...cast,...cast]
}

export function remaining(load,sku){
  return load.slots.filter(id=>id===sku).length-load.packed.filter(id=>id===sku).length
}

export function pack(load,sku){
  if(load.phase!=='packing'||remaining(load,sku)<1)return false
  const row=load.market.stock[sku]
  if(!row.back.length)return false
  load.units.push(row.back.shift())
  load.market.revision++
  load.packed.push(sku)
  if(load.packed.length===load.slots.length)load.phase='ready'
  return true
}

export function lift(load){
  if(load.phase!=='ready')return false
  load.phase='carrying'
  return true
}

export function arrive(load){
  if(load.phase!=='carrying')return false
  load.phase='shelving'
  return true
}

export function place(load,index,slot){
  if(load.phase!=='shelving'||!Number.isInteger(index)||!Number.isInteger(slot)||
    !load.packed[index]||load.filled[slot]||load.packed[index]!==load.slots[slot])return false
  const row=load.market.stock[load.sku],gap=load.gaps[slot]
  if(row.cells[gap]!==null||!load.units[index])return false
  row.cells[gap]=load.units[index]
  load.units[index]=null
  row.filled++
  load.market.replenished++
  load.market.revision++
  load.filled[slot]=load.packed[index]
  load.packed[index]=null
  if(load.packed.every(id=>!id)){
    load.phase='done'
    load.market.restocks++
  }
  return true
}

// 이 가상 점포에서 증정품 보관을 허용하는 행사는 두 가지다.
export function giftPolicy(order){
  if(!order.promo)return null
  return ['snack','juice'].includes(order.promo)?'choice':'now'
}

export function chooseGift(s,choice){
  if(s.read.size!==s.order.items.length||giftPolicy(s.order)!=='choice'||
    !['now','later'].includes(choice))return false
  s.order.gift=choice
  return true
}

export function receipt(s){
  const packed=s.scanned.slice()
  const reserved=s.order.gift==='later'?s.order.promo:null
  if(reserved)packed.splice(packed.lastIndexOf(reserved),1)
  return {packed,reserved,paid:total(s.order),kind:tenderType(s),promo:s.order.promo}
}

export function requestParcel(s,rng=Math.random){
  if(s.shift!==2||s.served!==1||s.read.size!==2||s.claim)return false
  const labels=shuffle(['R31','R13','R33'],rng)
  s.claim={labels,token:labels[Math.floor(rng()*labels.length)],done:false}
  return true
}
export function collectParcel(s,code){
  if(!s.claim||s.claim.done||s.claim.token!==code)return false
  s.claim.done=true
  return true
}
