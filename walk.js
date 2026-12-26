// 통로 경계는 플레이어 반경을 더한 진열대와 카운터 바깥쪽이다.
const obstacles=[
  [-2.83,1.78,2.78,4.08],
  [-2.41,-.89,-2.75,.75],
  [.89,2.41,-2.75,.75]
]
export const destination=[-1.65,1.62]
export function clear(x,z){
  return x>=-4.45&&x<=3.83&&z>=-4.02&&z<=5.22&&
    obstacles.every(([left,right,back,front])=>x<=left||x>=right||z<=back||z>=front)
}

function straight(from,to){
  const [x,z]=from,[u,v]=to
  for(const [left,right,back,front] of obstacles){
    let enter=0,exit=1
    for(const [a,b,l,r] of [[x,u,left,right],[z,v,back,front]]){
      if(a===b){
        if(a<=l||a>=r)exit=0
      }else{
        const t=(l-a)/(b-a),w=(r-a)/(b-a)
        enter=Math.max(enter,Math.min(t,w))
        exit=Math.min(exit,Math.max(t,w))
      }
    }
    if(exit>enter)return false
  }
  return true
}

const corners=obstacles.flatMap(([l,r,b,f])=>[
  [l-.25,b-.28],[l-.25,f+.28],[r+.25,b-.28],[r+.25,f+.28]
])

// 수동으로 다른 통로에 들어갔다가도 가장 짧은 빈 통로를 다시 찾는다.
export function toShelf(x,z,side=-1){
  const points=[[x,z],...corners,[side*Math.abs(destination[0]),destination[1]]]
  const target=points.length-1
  const via=[],distance=points.map(()=>Infinity),seen=new Set()
  distance[0]=0
  while(seen.size<points.length){
    let u=-1
    for(let i=0;i<points.length;i++){
      if(!seen.has(i)&&(u<0||distance[i]<distance[u]))u=i
    }
    if(u===target)break
    seen.add(u)
    const [a,b]=points[u]
    points.forEach(([p,q],i)=>{
      if(seen.has(i)||!straight(points[u],points[i]))return
      const cost=distance[u]+Math.hypot(a-p,b-q)
      if(cost<distance[i]){distance[i]=cost;via[i]=u}
    })
  }
  if(!Number.isFinite(distance[target]))return []
  const result=[]
  for(let i=target;i>0;i=via[i])result.unshift(points[i])
  return result
}
