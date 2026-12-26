import {profiles} from './people.js'
import {icon,portrait} from './ui.js'

// 우편함은 점수·급여·엔딩과 독립적이다. 근무가 끝났을 때 실제로 마친 일만 기록한다.
export const NOTE_KEY='our-town-market.notes.v1'
const letters=[
  {id:'stock',title:'다음 손님의 한 칸',icon:'shelf',sender:'owner',hint:'창고 물건을 매대에 채우고 퇴근해 보세요.',
    earned:s=>s.market.replenished>0,
    message:'교대하자마자 매대로 뛰어갔는데 벌써 꽉 찼더라. 나만 빼고 누가 순간이동 배웠어? 덕분에 밥부터 먹었어!'},
  {id:'clean',title:'아무도 안 넘어진 날',icon:'broom',sender:'apron',hint:'안전 표지를 세우고 바닥의 물기를 끝까지 닦아 보세요.',
    earned:s=>!s.wet&&!s.spill&&(s.done.includes('clean')||s.events.includes('spill')),
    message:'밀대랑 씨름한 지 한참. 손님들은 아무것도 모르고 지나갔다. 오늘의 대기록, 넘어진 사람 0명!'},
  {id:'cold',title:'숫자 하나의 차이',icon:'ice',sender:'apron',hint:'냉장 코너에서 소비기한이 지난 우유를 판매 제외함에 넣어 보세요.',
    earned:s=>s.done.includes('cold'),
    message:'딸기우유 셋이 똑같은 얼굴로 서 있었다. 딱 하나, 날짜가 달랐다. 오늘은 내가 냉장고 탐정.'},
  {id:'parcel',title:'닮은 상자 두 개',icon:'box',sender:'apron',hint:'소포를 찾으러 온 손님의 수령표와 상자 번호를 대조해 건네주세요.',
    earned:s=>!!s.claim?.done,
    message:'쌍둥이처럼 생긴 상자 사이에서 번호를 찾아냈다. 계산대로 돌아왔더니, 다행히 어디까지 찍었는지도 기억났다!'},
  {id:'payment',title:'두 번 울리지 않은 알림',icon:'card',hint:'카드 결제 오류가 났을 때 기존 승인 내역을 확인해 보세요.',
    earned:s=>s.events.includes('payment'),
    message:'화면이 멈췄을 때 돈이 두 번 빠질까 봐 조마조마했어요. 다시 찍기 전에 확인해 줘서 마음이 놓였어요.'},
  {id:'team',title:'나를 불러 줘서 고마워',icon:'people',sender:'owner',hint:'큰소리로 항의하는 손님을 혼자 감당하기 어렵다면 동료의 도움을 받아 보세요.',
    earned:s=>s.events.includes('complaint'),
    message:'민재야, 혼자 버티지 않고 나를 불러 줘서 고마워. 손님도, 여기서 일하는 너도 안전하게 집에 가야지.'}
]

export function mailbox(storage){
  const saved=new Map()
  const actor=id=>profiles.find(person=>person.id===id)
  try{
    const raw=JSON.parse(storage.getItem(NOTE_KEY)||'{}')
    for(const note of letters){
      const sender=raw[note.id]
      if(note.sender?sender===note.sender:Number.isInteger(sender)&&actor(sender))saved.set(note.id,sender)
    }
  }catch{/* 저장을 차단한 브라우저에서는 열려 있는 동안만 모은다. */}
  function entries(){
    return letters.map(({id,icon,title,message,hint})=>{
      const author=actor(saved.get(id))
      return {id,icon,title,message,hint,unlocked:!!author,from:author?.name,portrait:author?.id}
    })
  }
  function finish(s){
    const fresh=[]
    for(const note of letters){
      if(saved.has(note.id)||!note.earned(s))continue
      const sender=note.sender??s.personas[s.duty.events.find(e=>e.id==='payment')?.after]
      if(!actor(sender))continue
      saved.set(note.id,sender)
      fresh.push(note.id)
    }
    if(fresh.length)try{storage.setItem(NOTE_KEY,JSON.stringify(Object.fromEntries(saved)))}catch{/* 현재 창의 수첩은 유지 */}
    return fresh
  }
  return {entries,finish,get count(){return saved.size},get complete(){return saved.size===letters.length}}
}

export function inboxButton(mail){
  return '<button type="button" data-note="" class="open-mail">'+icon('mail')+'<span>우편함</span><b>'+mail.count+' / '+letters.length+'</b></button>'
}

export function newLetter(mail,s){
  const fresh=mail.finish(s)
  if(!fresh.length)return ''
  // 마지막 교대에서는 도움을 청한 결정이 먼저 보인다. 다른 우표도 모두 함께 도착한다.
  const id=fresh.includes('team')?'team':fresh[0]
  const note=mail.entries().find(n=>n.id===id)
  const label=mail.count===letters.length?'쪽지 6통 완성 · 축제 사진 열림':'새 쪽지 '+fresh.length+'통 · '+note.from
  return '<button type="button" class="delivery" data-note="'+id+'">'+portrait(note.portrait)+
    '<span><small>'+label+'</small><b>'+note.title+'</b></span>'+icon('mail')+icon('next')+'</button>'
}
