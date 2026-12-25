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
// Coordinates measured on the painted portraits, in percent of the image.
const landmarks:Record<string,number[]> = {
  human_m:[52,42,64], human_f:[54,46,64], elf_m:[52,42,64], elf_f:[52,46,64],
  dwarf_m:[52,36,53], dwarf_f:[54,42,57], wolfkin_m:[53,43,64], wolfkin_f:[55,49,66],
  catkin_m:[52,44,65], catkin_f:[55,49,66], slime_m:[52,48,65], slime_f:[54,49,65],
  goblin_m:[53,40,59], goblin_f:[55,45,62],
}
function rgb(hex:string){
  return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
}
export function stylePixels(data:Uint8ClampedArray,look:number[],id:string,age:number){
  const [skin,eyes,iris,brows,mouth,hair,cut,mark,jewel]=look
  const [cx,ey,my]=landmarks[id]
  const slime=id.startsWith('slime'), goblin=id.startsWith('goblin')
  const tint=rgb(age>=60?'c5bcca':tones[hair])
  const complexion=rgb((slime||goblin?tones:skins)[skin]||'ffffff')
  const eye=rgb(tones[iris]), gem=rgb(tones[jewel])
  const source=data.slice(), size=Math.sqrt(data.length/4)
  const clamp=(n:number)=>Math.max(0,Math.min(1,n))
  const index=(v:number)=>Math.round(clamp(v/100)* (size-1))
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const x=col*100/(size-1)-cx,y=row*100/(size-1)
    const dx=Math.abs(x)-12,dy=y-ey
    let u=x,v=y
    // Taper changes to zero at the edge of each feature.
    if(Math.abs(dx)<11 && Math.abs(dy)<7 && eyes){
      const weight=(1-Math.abs(dx)/11)*(1-Math.abs(dy)/7)
      v+=weight*((eyes%4-1.5)*.35*dy+(Math.floor(eyes/4)-1)*dx*.38)
    }
    if(brows && Math.abs(dx)<12 && dy< -3 && dy> -14)
      v+=(1-Math.abs(dy+8)/6)*(1-Math.abs(dx)/12)*((brows%5-2)*.24*dx+(brows>=5?2:-1))
    if(mouth && Math.abs(x)<13 && Math.abs(y-my)<6){
      const weight=(1-Math.abs(x)/13)*(1-Math.abs(y-my)/6)
      v+=weight*((mouth%5-2)*Math.abs(x)*.43+(mouth>=5?-.55:.5)*(y-my))
    }
    if(cut && y<ey-9){
      const weight=Math.sin(Math.PI*y/(ey-9))*clamp(1-Math.abs(x)/42)
      u+=weight*(cut%6-2.5)*4
      v+=weight*(Math.floor(cut/6)-1.5)*4
    }
    const i=(row*size+col)*4,j=(index(v)*size+index(u+cx))*4
    const r=source[j],g=source[j+1],b=source[j+2]
    const face=Math.abs(x)<24 && y>15 && y<79
    let dye:number[]|undefined,amount=0,brightness=1
    if(Math.abs(dx)<5 && Math.abs(dy)<5 && g>r+10 && b>r+12){
      dye=eye; amount=.88; brightness=g/146
    }else if(slime && g>r+15 && b>r+15){
      dye=y<ey-6?tint:complexion
      amount=(y<ey-6 || skin) ? .72 : 0; brightness=g/175
    }else if(b>r+5 && b>g && (y<66 || id.startsWith('dwarf')&&y<85)){
      dye=tint; amount=clamp((b-r)/30)*.86; brightness=(r+g+b)/276
    }else if(face && skin && r>g && g>b && (goblin?g>r*.78:g<r*.94)){
      dye=complexion; amount=clamp((g-b)/25)*.92; brightness=r/(goblin?201:245)
    }
    if(mark && Math.abs(x-(mark<6?-16:16))<3 && Math.abs(dy-9)<4){
      const d=x-(mark<6?-16:16)
      if(Math.abs(d-(dy-9)*.4)<.65 || (mark%3===1 && Math.abs(d+(dy-9)*.4)<.65) || (mark%3===2 && Math.abs(d)+Math.abs(dy-9)<2)){
        dye=mark%2?[145,50,51]:[255,211,117]; amount=.85; brightness=1
      }
    }
    if(jewel && Math.abs(x-26)+Math.abs(dy-15)*.65<2.9){
      dye=gem; amount=1; brightness=x<26?1.4:.8
      if(Math.abs(x-26)+Math.abs(dy-15)*.65>2)dye=[246,194,100]
    }
    for(let k=0;k<3;k++)data[i+k]=dye?source[j+k]*(1-amount)+dye[k]*brightness*amount:source[j+k]
    data[i+3]=source[j+3]
  }
}
