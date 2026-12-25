export const tinctures = {
  sable:'#15121c', azure:'#2747a8', gules:'#b8282f', vert:'#2f7d4a',
  purpure:'#6b3fa0', or:'#e8b532', argent:'#e9eef2',
} as const
export type Tincture = keyof typeof tinctures
function metal(t: Tincture) { return t === 'argent' || t === 'or' }
export const ruleOfTincture = (a: Tincture, b: Tincture) => metal(a) !== metal(b)
function luminance(t: Tincture) {
  const rgb = [1,3,5].map(i => parseInt(tinctures[t].slice(i,i+2),16)/255)
    .map(v => v <= 0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4)
  return rgb[0]*0.2126 + rgb[1]*0.7152 + rgb[2]*0.0722
}
export function contrast(a: Tincture, b: Tincture) {
  const x = luminance(a), y = luminance(b)
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)
}
export const TEXT_PAIRS: [Tincture,Tincture][] = [
  ['or','sable'], ['argent','sable'], ['argent','azure'], ['argent','gules'], ['argent','purpure'],
]
