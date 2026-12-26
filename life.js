import {icon,logo,storeMark,portrait} from './ui.js'
import {album} from './people.js'
import {inboxButton} from './notes.js'
import {cinema} from './cinema.js'
import {DAILY_PAY,CHOICES,ENDINGS,CAREER_KEY,createCareer,parseCareer,finishDay,spend,restart,unlocked,managerDay} from './career.js'
import {GOODS,SHIFTS,orderFor,total} from './game.js'
import {openMarket,SKUS,CAPACITY,initialStock,shelfCount} from './market.js'
import {surprisesFor} from './surprises.js'
import {play} from './sound.js'

const funds=n=>n.toLocaleString('ko-KR')+'원'
const taskNames={clean:'바닥 청소',cold:'소비기한 확인',parcel:'택배 접수'}
const chapters=[
  [1,'오늘부터 일하러 갑니다','“딸기우유가 두 개 남았어. 손님이 가져가면 비어 있는 칸부터 채워 줄래?”'],
  [5,'첫 주의 끝','매일 같은 시각에 딸기우유를 사 가는 손님을 기억하게 됐다.'],
  [10,'두 손 가득','하나 더 달라는 말에도 이젠 당황하지 않는다.'],
  [15,'소나기','비가 오면 입구부터 살핀다. 우산 끝에서 작은 물웅덩이가 생기니까.'],
  [20,'계산대 너머','영수증 끝에 적힌 시간만 봐도 누가 올지 짐작이 간다.'],
  [25,'내 이름으로 찍힌 돈','첫 월급날이다. 어제 잠들기 전에 통장을 세 번이나 열어 봤다.'],
  [30,'작은 선물','친구가 축제에 쓸 배지를 고르러 온다고 했다.'],
  [35,'두 번째 명찰','닳은 명찰을 바꿨다. 첫 명찰은 가방 안쪽 주머니에 넣어 뒀다.'],
  [40,'여름의 문턱','공기가 더워지면 생수부터 빠진다. 어제보다 한 줄 더 채워 두자.'],
  [45,'늦은 저녁','점장님이 퇴근길에 삼각김밥 하나를 건네셨다. "너도 저녁은 먹고 일해야지."'],
  [50,'반쯤 온 길','달력의 절반이 지워졌다. 입대하는 날보다 먼저 다음 월급날을 세게 된다.'],
  [55,'기억하는 얼굴들','비 오는 날 우산을 찾던 손님이 오늘은 내게 우산을 빌려줬다.'],
  [60,'내 손으로 채운 매대','진열대에 빈자리가 보여도 당황하지 않는다. 어느 상자에 무엇이 들었는지 다 아니까.'],
  [65,'초저녁의 불빛','축제 전구가 켜졌다. 유리창에 앞치마를 두른 내 모습도 비친다.'],
  [70,'퇴근길 산책','처음에는 최단 거리로만 다녔던 골목이다. 요즘은 일부러 천천히 돌아간다.'],
  [75,'스물다섯 번의 아침','앞으로의 선택은 어쩌면 내가 이 가게를 어떻게 기억할지 정해 줄 것 같다.'],
  [76,'마지막 장','이제부터 네 번의 지출 선택이 나의 결말을 정한다. 동점이라면 마지막 선택이 남는다.'],
  [80,'통장과 수첩 사이','모아 둔 돈도, 배운 것들도 내일의 나에게 건넬 선물이다.'],
  [85,'헤어질 연습','늘 보던 손님이 언제까지 일하느냐고 물었다. 쑥스러워서 날짜만 말했다.'],
  [90,'짧아지는 달력','점장님은 내일도 똑같이 인사를 하자고 하셨다.'],
  [95,'가장 오래 남을 것','마지막 지출을 결정할 시간이다. 어떤 하루를 더 기억하고 싶을까?'],
  [100,'마지막 야간 근무','내일은 입대하는 날. 오늘은 마지막 손님을 천천히 배웅하고 싶다.']
]

const script=[
  ['letter','민재 · 스무 살','고등학교를 졸업한 다음 날, 내 앞으로 봉투 하나가 왔다.'],
  ['letter','민재','입대까지 딱 100일. 달력에 동그라미를 치고 나니, 처음으로 그 사이가 보였다.'],
  ['dusk','민재','매일 지나치던 편의점 유리에 구인 공고가 붙어 있었다. 나는 버스 한 대를 그냥 보냈다.'],
  ['dusk','점장님','“백 일이라… 그동안 같이 일해 볼래? 첫 손님부터 차근차근 해 보자.”'],
  ['dusk','민재','그렇게 내 첫 아르바이트가 시작됐다. 입대 전날까지, 내 손으로 번 돈은 어디에 쓰게 될까?']
]
const themes={save:'savings',friends:'people',study:'book',rest:'cup'}
const dialogue=text=>'<span class="say" aria-label="'+text+'">'+[...text].map((ch,i)=>'<span aria-hidden="true" style="--i:'+i+'">'+ch+'</span>').join('')+'</span>'
const b=(id,text,style='',locked=false)=>'<button type="button" class="'+style+'" data-life="'+id+'" '+(locked?'disabled':'')+'>'+text+'</button>'
const go=(id,text)=>b(id,'<span>'+text+'</span>'+icon('right'),'go')
const home=()=>b('title',icon('home')+'타이틀로','plain')
const line=(label,value)=>'<div class="ledger-line"><span>'+label+'</span><b>'+value+'</b></div>'

// 하루는 한 번의 짧은 현장 근무다. 평일에는 한 손님, 장날과 주말에는 더 많은 손님이 온다.
export function dailyDuty(day,manager=false,guests=4,featured=''){
  if(![2,4,6].includes(guests))guests=4
  const shift=manager?2:day<=4?0:(day%5===0||day>=40&&day%2===0)?2:day%3===0?1:0
  const orders=manager?guests:day%10===0?3:day%5===0||day%7===0?2:1
  const plans=Array.from({length:orders},(_,i)=>orderFor(day===1?0:shift,day-1+i))
  const display=manager&&['milk','bread','snack'].includes(featured)
  if(display)for(const plan of plans){
    if(plan.items.length<4&&!plan.items.includes(featured)){
      plan.items.push(featured)
      if(total(plan)>plan.tender)plan.tender=10000
    }
  }
  const missions=manager?(guests===6?['cold','parcel','clean']:guests===4?['parcel']:[]):[]
  if(!manager){
    const id=[null,null,'clean','cold','parcel',null,'cold'][day%7]
    if(id)missions.push(id)
  }
  const events=[]
  if(orders>=2){
    const id=manager?'payment':day%10===0?'payment':day%3===0?'spill':'promo'
    // 카드 확인 사건은 두 번째가 카드 결제인 근무만 사용한다.
    events.push({after:1,id:id==='payment'&&shift%2?'parcel':id})
    if(id==='spill'&&missions.includes('clean'))missions.splice(missions.indexOf('clean'),1)
  }
  if(orders>=3)events.push({after:2,id:['age','complaint','parcel'][Math.floor(day/10)%3]})
  const deck=surprisesFor(shift).slice(0,manager?Math.min(orders-1,2):day%4===0||orders>=2?1:0)
  for(const entry of deck)entry.after=Math.min(orders-1,entry.after)
  if(deck.length>1&&deck[0].after===deck[1].after)deck[1].after=1
  const duty={...SHIFTS[shift],missions,orders,events}
  return {shift,day,plans,duty,deck,displayCost:display?400:0,withPickup:manager?guests===6:day%12===0}
}

const storageKey=CAREER_KEY+'.stock'
export function inventorySnapshot(market){
  return Object.fromEntries(SKUS.map(sku=>{
    const r=market.stock[sku]
    return [sku,{cells:[...r.cells],back:[...r.back]}]
  }))
}
export function restoreInventory(market,snapshot,day){
  if(!snapshot)return
  for(const sku of SKUS){
    const saved=snapshot[sku]
    if(!Array.isArray(saved?.cells)||saved.cells.length!==CAPACITY||!Array.isArray(saved.back))return
    const units=[...saved.cells.filter(v=>v!==null),...saved.back]
    if(units.some(n=>!Number.isSafeInteger(n)||n<1||n>1e9)||new Set(units).size!==units.length||units.length>32)return
  }
  for(const sku of SKUS){
    const row=market.stock[sku],saved=snapshot[sku]
    row.cells=saved.cells.slice();row.back=saved.back.slice()
    // 아침 배송은 창고까지만 들어온다. 판매 칸은 전날의 빈칸 그대로 둔다.
    const demand=market.people.reduce((n,p)=>n+p.plan.items.filter(id=>id===sku).length,0)
    const short=shelfCount(row)+row.back.length<demand+CAPACITY
    if(day%5===1||row.back.length<CAPACITY||short){
      let unit=Math.max(0,...row.back,...row.cells.filter(Boolean))
      while(row.back.length<10)row.back.push(++unit)
    }
    row.initial=row.back.length+shelfCount(row)
  }
}
export function makeLife(start,mail){
  const root=document.getElementById('novel'),game=document.getElementById('arcade')
  let theatre
  try{theatre=cinema(root)}catch(error){
    console.warn('WebGL 2를 초기화할 수 없습니다.',error)
    return null
  }
  const cast=album(root,theatre,present,mail)
  const guideLink=document.getElementById('play-guide')
  const music=new Audio()
  music.preload='none'
  music.src='art/letters.mp3'
  const volume=.39
  music.volume=volume
  let fade=0
  let audio=true,c=null,started=false,screen='',scene=0,today=null,report=null
  let shelves={},warning='',canSave=true,guests=4,featured='',menuIndex=0
  function read(){
    try{
      const raw=localStorage.getItem(CAREER_KEY)
      const saved=parseCareer(raw)
      if(saved){c=saved;started=true}
      else if(raw)warning='이전 기록을 읽을 수 없어 새로 시작합니다.'
      const data=JSON.parse(localStorage.getItem(storageKey)||'{}')
      if(data&&typeof data==='object'&&!Array.isArray(data))shelves=data
    }catch{
      canSave=false
      warning='이 브라우저에서는 기록이 현재 창에서만 유지됩니다.'
    }
    c??=createCareer()
  }
  read()
  function save(){
    started=true
    if(!canSave)return
    try{
      localStorage.setItem(CAREER_KEY,JSON.stringify(c))
      localStorage.setItem(storageKey,JSON.stringify(shelves))
    }catch{
      canSave=false
      warning='저장 공간을 확인하세요. 현재 창에서는 계속할 수 있어요.'
    }
  }
  function theme(){
    clearInterval(fade)
    fade=0;music.volume=volume
    if(audio){music.currentTime=0;music.play().catch(()=>{})}
  }
  function fadeOut(){
    if(music.paused||fade)return
    const from=performance.now()
    fade=setInterval(()=>{
      const t=Math.min(1,(performance.now()-from)/700)
      music.volume=volume*(1-t)
      if(t>=1){clearInterval(fade);fade=0;music.pause()}
    },40)
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)music.pause()
    else if(audio&&['intro','epilogue','ending'].includes(screen)&&!music.ended)music.play().catch(()=>{})
  })
  function present(id,back,html){
    if(!['intro','epilogue','ending','memory'].includes(id))fadeOut()
    screen=id
    root.classList.remove('picture')
    game.inert=true
    game.hidden=true
    root.hidden=false
    root.dataset.view=id
    root.dataset.back=back
    root.innerHTML='<div class="silhouette" aria-hidden="true"></div><div class="scene-inner">'+html+'</div>'+
      (warning?'<div class="save-note">'+warning+'</div>':'')
    theatre.play(back,id,scene)
    if(id==='title')selectMenu(0)
    root.scrollTop=0
    root.focus({preventScroll:true})
  }
  function leave(){
    theatre?.stop()
    music.pause()
    root.hidden=true
    game.hidden=false
    game.inert=false
    screen=''
  }
  function selectMenu(index,focus=false){
    const entries=Array.from(root.querySelectorAll('.title-menu button:enabled'))
    menuIndex=(index+entries.length)%entries.length
    entries.forEach((entry,i)=>entry.classList.toggle('selected',i===menuIndex))
    const next=entries[menuIndex]
    if(focus&&next instanceof HTMLElement)next.focus({preventScroll:true})
  }
  function title(){
    fadeOut()
    const resume=!started?'이야기 시작':c.phase==='ending'?'마지막 이야기':c.phase==='fired'?'근무 기록':'이어하기'
    const open=unlocked(c)
    const entry=(id,pic,label,meta,locked=false)=>b(id,icon(pic)+'<span>'+label+'</span><small>'+meta+'</small>'+icon('next'),'menu-entry',locked)
    present('title','dusk','<div class="title-side"><div class="brand">'+storeMark+'직업 체험 시리즈 <strong>1탄</strong></div>'+
      '<h1 aria-label="입대까지 100일"><span class="wordmark-name">입대까지 100일</span>'+logo+'</h1>'+
      '<div class="title-menu" role="group" aria-label="게임 모드">'+
      entry('story',started?'book':'play',resume,started?c.day+'일차':'')+
      entry('practice','basket','매장 연습','3교대')+
      entry('gallery','book','엔딩 수첩',c.ends.length+' / 4')+
      entry('manager',open?'key':'lock','점장 자유 모드',open?'3년 후':'엔딩 4개 필요',!open)+'</div></div>'+
      '<div class="title-tools">'+b('cast',icon('people')+'동네 사람들','listen cast-button')+b('listen',icon('tune')+'<span>주제곡 듣기</span>','listen song-button')+'</div>'+
      '<div class="corner">'+inboxButton(mail)+b('rider',icon('play')+'2탄 예고','preview-link')+
      '<span class="key-guide"><kbd>↑</kbd><kbd>↓</kbd> 이동　<kbd>Enter</kbd> 선택</span>'+
      (started&&canSave?'<span class="saved">'+icon('check')+' 자동 저장됨</span>':'')+'</div>')
    if(guideLink){
      guideLink.innerHTML=icon('book')+'게임 방법'
      root.querySelector('.corner').prepend(guideLink)
    }
  }
  const audioButton=()=>b('music',icon(audio?'volume':'muted')+(audio?'음악 켜짐':'음악 꺼짐'),'music')
  function intro(){
    const [background,speaker,text]=script[scene]
    const face=portrait(speaker==='점장님'?'owner':scene<2?'shirt':'street')
    const pages=script.map((_,i)=>'<i class="'+(i<=scene?'lit':'')+'"></i>').join('')
    present('intro',background,'<div class="scene-top">'+audioButton()+b('skip','건너뛰기 '+icon('skip'),'skip')+'</div>'+
      '<button class="story-text" data-life="page"><span class="who">'+face+speaker+'</span>'+dialogue(text)+
      '<span class="next-line" aria-label="'+(scene+1)+' / '+script.length+'">'+pages+icon('down')+'</span></button>')
  }
  function stats(){
    return '<div class="life-stats"><span>'+icon('heart')+'신뢰 <b>'+c.trust+' / 5</b></span><span>'+icon('wallet')+'지갑 <b>'+funds(c.cash)+'</b></span><span>'+icon('savings')+'적금 <b>'+funds(c.savings)+'</b></span></div>'
  }
  function pad(heading,title,body,actions){
    return '<article class="paper"><div class="paper-top">'+storeMark+heading+'</div><h2>'+title+'</h2>'+body+
      '<footer>'+actions+'</footer></article>'
  }
  function brief(){
    const day=c.day
    const data=dailyDuty(day)
    const milestone=chapters.find(row=>row[0]===day)
    const title=milestone?.[1]??['저녁 무렵의 골목','오후의 작은 약속','새로 들어온 상자','손님을 맞는 시간'][day%4]
    const jobIcons={cold:'ice',parcel:'box',clean:'broom'}
    const jobs=[icon('people')+'손님 '+data.duty.orders+'명',...data.duty.missions.map(id=>icon(jobIcons[id])+taskNames[id]),...(data.withPickup?[icon('bag')+'픽업']:[])]
    const lead=milestone?.[2]??(data.deck.length?'오늘은 손님이 조금 특별한 부탁을 할 것 같다.':'어제 비워진 칸이 어디였더라? 먼저 매대를 살펴보자.')
    const lesson=day===1?'<p class="tip">'+icon('spark')+'상품을 끌거나 상품과 목적지를 차례로 눌러요.</p>':''
    const branch=day>=76?'<small class="chapter-hint">마지막 네 번의 지출로 결말이 정해져요. 동점이면 최근 선택을 따릅니다.</small>':''
    present('brief','letter',pad('근무 '+day+'일차　·　입대 D−'+(101-day),title,
      '<div class="calendar-line" aria-label="100일 중 '+day+'일"><i style="width:'+day+'%"></i></div>'+
      '<p class="diary">'+lead+'</p><div class="job-strip">'+jobs.map(job=>'<span>'+job+'</span>').join('')+'</div>'+lesson+
      stats()+branch+
      line((Math.ceil(day/25)*25)+'일차 예상 월급',funds(25*DAILY_PAY+c.bonus))+
      '<small class="pay-add">누적 기본급 '+funds(c.pending)+' · 수당 +'+funds(c.bonus)+'</small>'+
      '<small class="policy">게임 일급 40,000원 · 실수 3회 이상 신뢰 −1 · 신뢰 0이면 해고</small>',
      go('duty','출근하기')+b('absence','무단결근','plain risk')+home()))
  }
  function openDay(manager=false){
    const day=manager?c.shop.days+1:c.day
    const config=dailyDuty(day,manager,guests,featured)
    const mode=manager?'manager':'story'
    const market=openMarket(config.shift,config.plans,day===1?initialStock(0):{})
    const load=shelves[mode]
    if(day>1&&load?.day===day)restoreInventory(market,load.rows,day)
    today={...config,mode,market,trust:c.trust}
    report=null
    leave()
    start(config.shift,0,today)
  }

  function choice(){
    const cycle=(Math.floor(c.day/25)+1)*25
    const message=c.day>=76?'가장 많이 고른 항목이 결말을 정해요. 동점이면 마지막 선택이 우선이에요.':'이 게임에서는 지출에 따라 다음 월급에 수당이 붙어요.'
    const votes=c.day>=76?'<div class="progress-votes">'+CHOICES.map(x=>x.name+' '+c.log.slice(c.checkpoint.log.length).filter(step=>step===x.id).length).join('　')+'</div>':''
    present('choice','letter',pad('퇴근 후　·　'+c.day+'일차','오늘 번 돈은 어디에 쓸까?',
      stats()+'<p>'+message+'</p>'+votes+line(cycle+'일차 예상 월급',funds(25*DAILY_PAY+c.bonus))+
      '<div class="choices">'+CHOICES.map(x=>b('spend-'+x.id,'<span class="theme-icon">'+icon(themes[x.id])+'</span><strong>'+x.label+'</strong><b>−'+funds(x.cost)+'</b><small>'+(x.id==='rest'?'신뢰 +2 · ':x.id==='save'?'적금 적립 · ':'')+'수당 +'+funds(x.bonus)+'</small><small class="preview-pay">예상 '+funds(25*DAILY_PAY+c.bonus+x.bonus)+'</small>','option',x.cost>c.cash)).join('')+'</div>',home()))
  }
  function gallery(){
    present('gallery','dusk',pad('엔딩 수첩　·　'+c.ends.length+' / 4','백 일 동안 남긴 것들',
      '<div class="records">'+ENDINGS.map((e,i)=>{
        const seen=c.ends.includes(e.id)
        const art=seen?'<img alt="" src="art/view-'+e.id+'.jpg">':'<i>'+icon(themes[e.id])+'</i>'
        return b('memory-'+e.id,art+'<span>0'+(i+1)+'　'+CHOICES[i].name+'</span><b>'+(seen?e.title:'아직 펼치지 않은 장')+'</b>'+icon(seen?'play':'lock'),'record',!seen)
      }).join('')+'</div>'+
      '<p>76일차부터 고른 지출 중 가장 많은 항목이 엔딩을 정해요. 네 결말을 모으면 3년 후의 가게가 열려요.</p>',home()))
  }
  function endingScene(id,replay=false){
    const e=ENDINGS.find(entry=>entry.id===id)
    if(!e||!c.ends.includes(id))return
    theme()
    const controls=replay?go('gallery','수첩으로 돌아가기'):
      (unlocked(c)?go('manager','3년 후의 나'):'')+
      b('retry75','76일차부터 다시')+b('again','1일차부터 다시','plain')+home()
    present(replay?'memory':'ending',id,
      '<div class="scene-top">'+audioButton()+b('angle',icon('camera')+'시점 변경','angle')+b('photo-'+id,icon('move')+'장면 둘러보기','skip')+b('gallery','엔딩 수첩 '+c.ends.length+' / 4','skip')+'</div>'+
      '<div class="story-text finale"><span class="who">입대 전날　·　'+e.title+'</span>'+dialogue(e.body)+
      '<footer>'+controls+'</footer></div>')
  }
  function finale(){
    if(c.phase==='ending')return endingScene(c.ending)
    present('fired','dusk',pad(c.day+'일차　·　이번 도전 종료','해고 통보',
      '<p>신뢰가 0이 되어 이번 근무는 끝났다. 다음에는 실수한 날이 있어도 차근차근 다시 신뢰를 쌓아 보자.</p>'+
      stats()+line('마지막 정산',funds(c.lastPay))+'<small>해고는 수집 대상이 아니에요. 모은 결말은 남습니다.</small>',
      (c.checkpoint?b('retry75','76일차부터 다시'):'')+go('again','1일차부터 다시')+home()))
  }
  function shopChoices(){
    return '<div class="shop-choices"><label>오늘 받을 손님<select id="guests">'+[2,4,6].map(n=>
      '<option value="'+n+'" '+(n===guests?'selected':'')+'>'+n+'명 · '+({2:'계산 위주',4:'택배 접수',6:'축제와 픽업'})[n]+'</option>').join('')+
      '</select></label><label>추천 판매<select id="featured">'+['','milk','bread','snack'].map(id=>
        '<option value="'+id+'" '+(id===featured?'selected':'')+'>'+(id?GOODS[id].name+' · 400원':'추천 안 함')+'</option>').join('')+
      '</select></label>'+go('open-shop','영업 시작')+'</div>'
  }
  function manager(){
    if(!unlocked(c))return title()
    theme()
    present('epilogue','manager','<div class="scene-top">'+audioButton()+home()+'</div>'+
      '<div class="story-text"><span class="who">3년 후　·　민재 점장</span><span class="say">'+(c.shop.days?
        '영업 '+(c.shop.days+1)+'일째. 어제까지의 순이익은 '+funds(c.shop.profit)+'. 오늘도 문을 열어 볼까.':
        '군 복무를 마치고 이 골목으로 돌아왔다. 첫 명찰 옆에, 성실하게 일하며 모은 돈으로 마련한 가게 열쇠를 놓았다.')+'</span>'+
      shopChoices()+'</div>')
  }
  function resume(){
    if(c.phase==='choice')choice()
    else if(c.phase==='work')brief()
    else finale()
  }

  function end(s,delivery){
    if(today?.market!==s.market||report)return
    const day=s.day
    const sales=s.receipts.reduce((n,ticket)=>n+ticket.paid,0)
    const manager=s.mode==='manager'
    const units=s.receipts.reduce((n,ticket)=>n+ticket.packed.length,0)
    const journal='<span class="report-line">'+icon('people')+'손님 '+s.served+'명</span><span class="report-line">'+icon('basket')+'판매 '+units+'개</span><span class="report-line">'+icon('shelf')+'보충 '+s.market.replenished+'개</span>'
    if(manager){
      const cost=s.receipts.flatMap(t=>t.packed).reduce((n,id)=>n+Math.round(GOODS[id].price*.55),0)
      const profit=managerDay(c,day,{sales,cost:cost+today.displayCost})
      if(profit===null)return
      report={profit}
      shelves.manager={day:day+1,rows:inventorySnapshot(s.market)}
      save()
      present('profit','manager',pad('점장 영업일지　·　'+day+'일차','오늘의 순이익 '+funds(profit),
        '<div class="daily-summary">'+journal+'</div>'+line('매출',funds(sales))+line('상품 원가',funds(cost))+line('추천 판매 비용',funds(today.displayCost))+
        line('누적 순이익',funds(c.shop.profit))+'<small>가상 원가는 상품 정가의 55%예요. 영업일 제한은 없어요.</small>'+delivery,
        shopChoices()+home()))
      return
    }
    const bonus=c.bonus
    report=finishDay(c,day,{errors:s.workErrors,served:s.served})
    if(!report)return
    shelves.story={day:day+1,rows:inventorySnapshot(s.market)}
    save()
    if(c.phase==='fired')return finale()
    const salary=report.pay?line('기본급',funds(report.pay-bonus))+line('지출 선택 수당',funds(bonus))+
      line('통장에 들어온 월급',funds(report.pay)):line('오늘 쌓인 기본급',funds(report.earned))+line('다음 급여 누적',funds(c.pending+c.bonus))
    present('report','dusk',pad('퇴근　·　'+day+' / 100일',report.pay?'월급이 들어왔다':'오늘도 수고했어요',
      '<div class="daily-summary">'+journal+'</div>'+stats()+salary+
      (report.warning?'<p>일반 실수 3회 이상으로 신뢰가 1 내려갔어요. 내일은 차근차근 다시 해 봐요.</p>':
       report.trustDelta?'<p>성실한 근무로 신뢰가 1 회복됐어요.</p>':delivery?'':'<p>내일을 위해 앞치마를 정리했다.</p>')+delivery,
      go('continue',c.phase==='ending'?'입대 전날 밤':c.phase==='choice'?'지출 선택':'다음 날')+home()))
  }
  function back(){
    fadeOut()
    today=null;report=null
    title()
  }
  function click(id){
    if(id==='angle'){theatre?.angle();return}
    if(id.startsWith('photo-')&&c.ends.includes(id.slice(6))){
      root.classList.toggle('picture')
      const picture=root.classList.contains('picture')
      if(!picture&&root.dataset.angle==='close')theatre?.angle()
      root.querySelector('[data-life^="photo-"]').innerHTML=picture?icon('back')+'대사 보기':icon('move')+'장면 둘러보기'
      return
    }
    if(id==='listen'){
      if(music.paused){audio=true;theme()}else music.pause()
      return
    }
    if(id==='music'){
      audio=!audio
      if(audio)theme()
      else music.pause()
      root.querySelector('.music').innerHTML=icon(audio?'volume':'muted')+(audio?'음악 켜짐':'음악 꺼짐')
      return
    }
    play('grab')
    if((screen==='cast'||screen==='group')&&id!=='title')return cast.click(id)
    switch(id){
      case 'rider':
        present('rider','rider','<div class="scene-top">'+b('title',icon('back')+'타이틀로','skip')+'</div>'+
          '<div class="preview-copy"><span>직업 체험 시리즈 2탄 · 미리보기</span><h2>배달 라이더 체험</h2>'+
          '<p>“포장 나왔어요!” 이번에는 가게 밖에서 만나요.</p></div>')
        break
      case 'cast':cast.open();break
      case 'title':back();break
      case 'story':
        if(started)resume()
        else {scene=0;theme();intro()}
        break
      case 'page':
        if(++scene<script.length){intro();break}
        save();brief();break
      case 'skip':save();brief();break
      case 'continue':resume();break
      case 'duty':if(c.phase==='work')openDay();break
      case 'absence':
        present('absence','letter',pad('결근 확인','오늘 출근하지 않을까요?',
          '<p>무단결근하면 신뢰가 2 내려가고 오늘의 급여를 받지 못합니다. 날짜는 넘어가지 않아요. 그냥 쉬려면 타이틀로 돌아가세요.</p>'+stats(),
          go('continue','출근 준비로')+b('confirm-absence','무단결근 확정','plain')+home()))
        break
      case 'confirm-absence':
        finishDay(c,c.day,{absent:true,served:0});save();resume();break
      case 'again':
      case 'retry75':{
        const branch=id==='retry75'
        if(!restart(c,branch))return
        shelves.story=branch?shelves.branch:null
        save();brief();break
      }
      case 'gallery':gallery();break
      case 'practice':leave();today=null;start(0,0);break
      case 'manager':manager();break
      case 'open-shop':
        if(unlocked(c)){
          const queue=document.getElementById('guests'),sku=document.getElementById('featured')
          if(!(queue instanceof HTMLSelectElement&&sku instanceof HTMLSelectElement))return
          guests=Number(queue.value)
          featured=sku.value
          openDay(true)
        }
        break
      default:
        if(id.startsWith('memory-'))return endingScene(id.slice(7),true)
        if(id.startsWith('spend-')&&spend(c,id.slice(6))){
          if(c.day===76)shelves.branch=shelves.story
          save();brief()
        }
    }
  }
  function themeLabel(){
    const button=root.querySelector('.song-button')
    if(!button)return
    button.classList.toggle('listening',!music.paused)
    button.querySelector('span').textContent=music.paused?'주제곡 듣기':'주제곡 멈추기'
  }
  music.addEventListener('play',themeLabel)
  music.addEventListener('pause',themeLabel)
  function selectEntry(e){
    if(screen!=='title'||!(e.target instanceof Element))return
    const button=e.target.closest('.menu-entry:enabled')
    if(!button)return
    const index=Array.from(root.querySelectorAll('.menu-entry:enabled')).indexOf(button)
    if(index>=0&&index!==menuIndex)selectMenu(index)
  }
  root.addEventListener('pointerover',selectEntry)
  root.addEventListener('focusin',selectEntry)
  root.addEventListener('click',e=>{
    if(!(e.target instanceof Element))return
    const el=e.target.closest('button[data-life]')
    if(!(el instanceof HTMLButtonElement))return
    if(el&&root.contains(el)&&!el.disabled)click(el.dataset.life)
  })
  root.addEventListener('keydown',e=>{
    if(e.repeat||root.hidden)return
    if(screen==='cast'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      cast.step(e.key==='ArrowLeft'?-1:1)
      play('grab')
      return
    }
    if(screen==='cast'&&e.target===root&&['Enter',' '].includes(e.key)){
      e.preventDefault()
      click('hello')
      return
    }
    if(screen==='title'&&['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault()
      selectMenu(menuIndex+(e.key==='ArrowUp'?-1:1),true)
      play('grab')
      return
    }
    if(screen==='title'&&e.target===root&&['Enter',' '].includes(e.key)){
      e.preventDefault()
      root.querySelector('.menu-entry.selected')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))
      return
    }
    if(['Enter',' '].includes(e.key)&&screen==='intro'&&e.target===root){
      e.preventDefault();click('page')
    }
    if(e.key==='Escape'&&root.classList.contains('picture'))root.querySelector('button[data-life^="photo-"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))
    else if(e.key==='Escape'&&screen==='group')cast.open(true)
    else if(e.key==='Escape'&&screen!=='title')back()
  })
  title()
  return {visible:()=>!root.hidden,end,back}
}
