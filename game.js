export const GOODS = {
  milk:{name:'딸기우유',price:1500,color:'#ef8d9a'},
  ramyeon:{name:'컵라면',price:1800,color:'#f5b550'},
  rice:{name:'삼각김밥',price:1300,color:'#77b49c'},
  water:{name:'생수',price:1000,color:'#8ecae8'},
  snack:{name:'감자칩',price:2000,color:'#f9cf61'},
  juice:{name:'오렌지 주스',price:2200,color:'#f18843'},
  bread:{name:'크림빵',price:1700,color:'#c7a1d9'},
};
export const STATIONS={pos:'계산대',warehouse:'입고 창고',stock:'상품 진열대',cold:'냉장 코너',parcel:'택배 코너',clean:'매장 바닥'};
export const SHIFTS=[
 {name:'첫 출근',time:'오후 근무',orders:3,patience:0,missions:['stock','clean'],events:[{after:1,id:'promo'}]},
 {name:'혼자서 척척',time:'방과 후',orders:5,patience:75,missions:['stock','cold','parcel'],events:[{after:1,id:'spill'},{after:3,id:'parcel'}]},
 {name:'러시아워',time:'저녁 근무',orders:7,patience:50,missions:['stock','cold','parcel','clean'],events:[{after:1,id:'payment'},{after:3,id:'complaint'},{after:5,id:'age'}]}
];
export const EVENTS={
 promo:{title:'앗, 1+1 행사!',body:'매대 앞 손님이 같은 상품을 두 개 사면 하나는 무료인지 물어봐요. 무엇부터 확인할까요?',choices:['행사 적용 여부를 POS에서 확인하고 정확히 계산','두 개를 무조건 정가로 계산','기억대로 다른 상품도 무료 처리'],correct:0,reason:'행사 조건과 적용 결과를 먼저 확인해요.'},
 spill:{title:'미끄러운 바닥',body:'냉장 코너 앞에 음료가 쏟아졌어요. 손님이 다가옵니다.',choices:['안내 표지를 세우고 안전하게 청소','손님을 먼저 전부 계산하고 나중에','그대로 두기'],correct:0,reason:'사고 예방을 위해 먼저 주변을 안내하고 닦아요.'},
 parcel:{title:'택배 이름이 달라요',body:'수령하려는 소포와 제시한 확인 정보가 일치하지 않아요.',choices:['정보 확인 없이 건네주기','인계 보류 후 점주에게 확인 요청','다른 택배를 대신 건네기'],correct:1,reason:'정확한 수령 확인 전에는 인계하지 않아요.'},
 payment:{title:'카드 결제 오류!',body:'단말기에 승인 결과가 뜨지 않아요. 손님에게는 결제 알림이 왔대요.',choices:['다시 찍지 않고 승인 내역 확인 후 필요하면 점장님께 도움 요청','바로 또 결제하기','결제됐다고 가정하고 넘기기'],correct:0,reason:'중복 결제를 막기 위해 승인 결과를 먼저 확인해요.'},
 complaint:{title:'불편해하는 손님',body:'손님이 큰 소리로 불만을 표현해요. 혼자 해결하기 어려워졌어요.',choices:['똑같이 큰 소리로 대응','응대를 멈추고 거리를 둔 뒤 점장님이나 믿을 수 있는 어른에게 도움 요청','안전이 걱정되어도 계속 응대'],correct:1,reason:'안전은 매출보다 중요해요. 위험하면 업무를 멈추고 도움을 요청해요.'},
 age:{title:'연령 확인이 필요한 요청',body:'나이 확인이 필요한 상품 요청이 들어왔지만 확인 자료가 없어요.',choices:['확인할 수 없다면 판매하지 않고 담당자에게 도움 요청','겉모습으로 판단','친구라는 이유로 통과'],correct:0,reason:'연령 확인이 필요한 경우 추측하지 않아요.'}
};
const ORDERS=[
 {items:['milk','rice'],tender:5000},{items:['water','ramyeon'],tender:5000},{items:['snack','snack','juice'],tender:10000,promo:'snack'},
 {items:['bread','milk','water'],tender:5000},{items:['rice','rice','juice'],tender:10000,promo:'rice'},{items:['ramyeon','water','snack','bread'],tender:10000},
 {items:['juice','juice','milk'],tender:10000,promo:'juice'},{items:['milk','ramyeon','bread','snack'],tender:10000},{items:['rice','water','snack'],tender:5000}
];
export function orderFor(shift,index){return structuredClone(ORDERS[(index+shift*2)%ORDERS.length]);}
export function total(order){let sum=order.items.reduce((s,id)=>s+GOODS[id].price,0);if(order.promo)sum-=Math.floor(order.items.filter(i=>i===order.promo).length/2)*GOODS[order.promo].price;return sum;}
export function makeState(shift=0,score=0){return {shift,score,served:0,correct:0,safety:0,errors:0,receipts:[],read:new Set(),scanned:[],done:[],events:[],startedAt:Date.now(),order:orderFor(shift,0)}}
export function scan(s,id){const need=s.order.items.filter(x=>x===id).length,have=s.scanned.filter(x=>x===id).length;if(have>=need){s.errors++;return false} s.scanned.push(id);return true;}
export function pay(s,kind,amount){if(s.served>=(s.market?.people.length??SHIFTS[s.shift].orders)||s.scanned.length!==s.order.items.length)return false;if(kind==='cash'&&amount!==s.order.tender-total(s.order)) {s.errors++;return false}if(!['cash','card'].includes(kind))return false;s.served++;s.correct++;s.score+=100;s.scanned=[];s.order=s.market?{items:[],tender:0}:orderFor(s.shift,s.served);return true;}
export function mission(s,id,ok){if(!(s.duty??SHIFTS[s.shift]).missions.includes(id)||s.done.includes(id))return false;if(!ok){s.errors++;return false}s.done.push(id);s.score+=120;return true}
export function pendingEvent(s){return (s.duty??SHIFTS[s.shift]).events.find(e=>e.after<=s.served&&!s.events.includes(e.id))?.id;}
export function eventAnswer(s,id,i){const e=EVENTS[id];if(!e||pendingEvent(s)!==id)return false;if(i!==e.correct){s.errors++;return false}s.events.push(id);s.safety++;s.score+=160;return true}
export function complete(s){const sh=s.duty??SHIFTS[s.shift];return s.served>=sh.orders&&sh.missions.every(m=>s.done.includes(m))&&sh.events.every(e=>s.events.includes(e.id));}

// 연습 매장의 시계는 고정하고, 이야기에서는 출근일마다 소비기한 표기도 하루씩 넘긴다.
export function dateLabel(s,offset=0){
  const stamp=s.mode==='practice'?Date.UTC(2001,5,12+offset):Date.UTC(2001,2,s.day+offset)
  const date=new Date(stamp)
  return (date.getUTCMonth()+1)+'월 '+date.getUTCDate()+'일'
}
