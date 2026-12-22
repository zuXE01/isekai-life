export const features=['Skin','Eyes','Eye colour','Eyebrows','Mouth','Hair colour','Hair style','Marking','Accessory']
export const counts=[16,12,16,10,10,20,24,12,20]
export function face(seed:string){
  let n=17
  for(const c of seed)n=Math.imul(n^c.charCodeAt(0),16777619)
  return counts.map((limit,i)=>{
    n=(Math.imul(1664525,n)+1013904223)>>>0
    return i>=7 && n%3 ? 0 : (n>>>8)%limit
  })
}
const skins=['','ffdbb6','f5bb8e','e39868','cc8056','ac674a','91513e','723f32','533030','fdd2ca','d8ab97','e6be92','e0ac69','eb967d','ad8879','70463f']
const tones=['17182e','67434b','a14635','e28c33','f6cf69','3da592','648abc','614eaa','bd5787','c7c3ce','824e30','ae7449','84b857','72cbdf','c64055','ffaabc','342438','d8ae81','3f6679','f6e3c0']
export function inheritedFace(seed:string,parent:number[]){
  return face(seed).map((v,i)=>[0,2,5].includes(i)?parent[i]:v)
}
export function stylePixels(data:Uint8ClampedArray,look:number[],race:string,age:number){
  const [skin,eyes,iris,brows,mouth,hair,cut,mark,jewel]=look
  const slime=race==='slime'
  const ink='17182e'
  const offset=(x:number,y:number)=>(y*24+x)*4
  function dot(x:number,y:number,col:string,scale=1){
    const i=offset(x,y),rgb=parseInt(col,16)
    for(let j=0;j<3;j++)data[i+j]=((rgb>>(16-j*8))&255)*scale
  }
  const sample=(x:number,y:number)=>data.slice(offset(x,y),offset(x,y)+3).join()
  const skinKey=sample(11,race==='dwarf'?13:14),hairKey=sample(11,6)
  const tint=age>=60?'b6afbf':tones[hair]
  for(let y=2;y<=18;y++)for(let x=2;x<22;x++){
    const key=sample(x,y)
    if(!slime && skin && key===skinKey && skinKey!=='23,24,46')dot(x,y,race==='goblin'?tones[skin]:skins[skin])
    if(!slime && key===hairKey && hairKey!=='23,24,46' && (hair||age>=60))dot(x,y,tint)
  }
  if(slime && skin)for(let y=5;y<21;y++)for(let x=3;x<21;x++){
    if(sample(x,y)===skinKey)dot(x,y,tones[skin],1.2)
  }
  if(!slime && cut){
    const start=5+cut%12
    for(let i=0;i<3;i++)for(let j=0;j<=cut%4;j++)dot(start+i,7+j+(i===1?1:0),tint,i===0?0.8:1)
    if(cut>=12)for(let i=8;i<=15;i++)dot(5,i,tint)
  }
  for(const side of [0,1]){
    const x=side?15:9,y=slime?13:11
    for(let i=0;i<2;i++){
      dot(x+i,y+1,tones[iris],0.8)
      dot(x+i,y+2,tones[iris])
      dot(x+i,y,ink)
    }
    dot(x+eyes%2,y+1,'fff8df')
    if(eyes%3)dot(x+(side?2:-1),y+eyes%3-1,ink)
    if(eyes>=6)dot(x,y+2,ink)
    if(brows)for(let i=0;i<3;i++)dot(x-1+i,y-2+(i===(side?0:2)?brows%3-1:0),brows>=5?tint:ink)
  }
  const my=slime?16:15
  if(mouth){
    for(let i=0;i<2+mouth%3;i++)dot(11+i,my,mouth>6?'913f57':ink)
    dot(10,my+(mouth%3)-1,ink)
    if(mouth>=4)dot(13,my+1,'fbd6b0')
  }
  if(mark)for(let j=0;j<1+mark%3;j++)dot(mark<6?7:17,13+j,mark%2?'ab474d':'f8c877')
  if(jewel){dot(19,15,tones[jewel]);dot(19,16,'fff4b2');if(jewel%2)dot(19,17,tones[jewel])}
}
