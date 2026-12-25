// Run from project root with node --import tsx tools/weapon-icons.mjs
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdirSync, readFileSync } from 'node:fs'
import { arsenal } from '../src/content/arsenal.ts'
import { worldIcon } from './world-icons.mjs'

const P = createRequire(import.meta.url)(join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'skills/codixel/core/pixel.js'))
const ref = P.load('public/art/icons/stats/strength.png')
const dir = 'public/art/icons/weapons'
mkdirSync(dir, {recursive:true})
const legacy = JSON.parse(readFileSync('src/content/items.json')).filter(i => i.slot === 'weapon')
const colors = {
  F:'a6afbb', E:'68be97', D:'54c2e5', C:'628aff', B:'bc78ff', A:'ff6773',
  S:'ffb02e', SS:'29f6ea', SSS:'ff68d5', 'SSS+':'cbf5ff', World:'ffe461',
}
const rgb = hex => hex.match(/../g).map(x => parseInt(x,16))
const ink = rgb('20182d'), white = rgb('fffef0'), gold = rgb('f6b945')
const hashes = new Set()
function standardIcon(item, index) {
  const rank = item.weaponRank ?? item.minRank
  const level = Object.keys(colors).indexOf(rank)
  const hue = rgb(colors[rank])
  const gem = rgb(['ef535e','31e4ff','9cf458','ee75ff','ff9040','6d7aff','24ffb8'][index%7])
  const mid = P.mix(hue,gem,item.weaponRank ? .14 : .33)
  const hi = P.mix(mid,white,.65), dark = P.mix(mid,ink,.56)
  const trim = level >= 5 ? gold : rgb('ca8840')
  const b = new P.Buf(14,14)
  const l = (...args) => b.line(...args)
  const dot = (...args) => b.pset(...args)
  const box = (x,y,w,h,c) => b.rect(x,y,x+w,y+h,c)
  const jewel = (x,y) => {
    l(x-2,y,x,y-2,hi); l(x,y-2,x+2,y,mid)
    l(x-2,y,x,y+2,mid); l(x,y+2,x+2,y,dark)
    l(x-1,y,x+1,y,gem); l(x,y-1,x,y+1,gem); dot(x,y-1,white)
  }
  const shaft = () => {
    l(0,13,11,2,dark); l(1,13,12,2,rgb('844232')); l(1,12,11,2,trim)
    dot(1,12,gem); dot(0,12,hi)
  }
  const type = item.weaponType
  const variant = index < 200 && index % 20 >= 13
  if (['sword','greatsword','dagger'].includes(type)) {
    // Sample the existing diagonal blade and replace its hilt and bevels.
    for (let y=0;y<14;y++) for (let x=0;x<14;x++)
      if (x>5 && y<8 && ref.get(x+1,y+1) && type==='sword') dot(x,y,dark)
    shaft()
    const start = type==='dagger' ? 6 : 4
    const end = type==='dagger' ? 11 : 13
    if(type==='greatsword') {
      l(4,7,11,0,hi); l(6,9,13,2,dark)
    }
    l(start,12-start,end-1,13-end,hi)
    l(start,13-start,end,13-end,mid)
    l(start+1,13-start,end,14-end,dark)
    l(end-3,15-end,end-1,13-end,white)
    l(start-3,11-start,start+2,16-start,dark)
    l(start-2,11-start,start+2,15-start,trim)
    dot(start,13-start,gem)
    if(variant) {
      l(1,10,4,13,trim); l(4,13,6,11,trim)
      dot(3,11,gem)
    }
    if(level>=5) {dot(start-1,11-start,gold);dot(start+2,14-start,gold)}
  } else if(type==='bow'||type==='crossbow') {
    l(0,4,9,13,hi)
    l(0,4,6,3,mid); l(6,3,10,7,mid); l(10,7,9,13,mid)
    l(1,5,6,4,dark); l(9,8,8,12,dark)
    if(type==='crossbow') {
      shaft()
      l(1,13,7,7,dark);l(2,13,8,7,trim)
      l(3,6,7,10,mid)
    }
    if(variant) {l(0,4,1,1,trim);l(9,13,12,12,trim)}
    l(2,11,12,1,trim); l(10,1,12,1,hi); l(12,1,12,3,mid)
    dot(8,5,gem); dot(4,3,white)
  } else if(type==='grimoire') {
    box(2,1,10,12,dark); box(3,10,9,2,hi); box(2,0,10,10,mid)
    box(4,1,7,8,dark); l(3,0,3,9,trim); l(2,0,11,0,hi)
    jewel(7,5); box(8,10,2,4,gem); dot(11,9,gold)
  } else if(type==='gauntlets') {
    box(2,4,9,6,dark); box(3,9,7,4,mid); box(2,11,9,2,trim)
    for(let i=0;i<4;i++){
      const x=2+i*2, y=[2,0,1,2][i]
      box(x,y,2,6,dark);box(x,y,1,5,mid);dot(x,y,hi)
    }
    l(9,8,12,5,mid,2);l(10,6,12,4,hi);jewel(6,8)
  } else if(type==='whip') {
    l(0,13,5,8,trim,2); l(4,7,6,9,hi)
    l(5,8,2,5,mid);l(2,5,2,2,hi);l(2,2,9,1,hi)
    l(9,1,12,4,mid);l(12,4,12,9,mid);l(12,9,9,12,dark)
    l(9,12,8,10,gem); dot(3,10,gem)
  } else {
    shaft()
    if(type==='spear'){
      l(8,3,13,0,hi);l(8,4,13,0,mid);l(9,5,13,0,dark)
      l(7,4,9,6,trim);dot(8,5,gem)
    } else if(type==='scythe'){
      l(0,8,3,3,hi);l(3,3,8,1,hi);l(8,1,13,3,mid)
      l(2,6,7,2,mid);l(6,3,12,4,dark);dot(10,3,gem)
    } else if(type==='hammer'||type==='axe'){
      for(let x=1;x<14;x++) for(let y=0;y<12;y++){
        const u=x+y-12, v=x-y-4
        const w=type==='hammer'? 4 : Math.abs(u)-1
        if(Math.abs(u)>7 || v>4 || v < -w || (variant && u<0)) continue
        dot(x,y,u<=-6 || v===-w ? hi : u>=5 || v>2 ? dark : mid)
      }
      if(variant) l(7,6,13,0,hi)
      l(6,6,10,2,trim);dot(8,4,gem)
    } else {
      if(type==='staff'){
        l(6,1,6,5,trim);l(6,5,8,7,trim);l(8,7,12,7,trim)
        l(7,0,9,0,hi);l(13,4,13,6,mid)
      }
      jewel(10,3)
      if(variant) {l(5,5,8,8,trim);dot(6,6,gem)}
    }
  }
  if(level>=6) {dot(3,1,hi);dot(2,2,mid)}
  if(level>=8) {dot(11,11,white);dot(10,12,mid);dot(12,10,mid)}
  return b
}
function draw(item, index) {
  const b = item.weaponRank === 'World' ? worldIcon(P,item.weaponType) : standardIcon(item,index)
  const out=P.outline(b,ink,{corners:false})
  const key=Buffer.from(P.png(out)).toString('base64')
  if(hashes.has(key)) throw Error(item.id)
  hashes.add(key)
  P.save(out,dir+'/'+item.id+'.png')
  return out
}
const icons = [...arsenal,...legacy].map(draw)
const world = icons.filter((_,i) => arsenal[i]?.weaponRank === 'World')
P.save(P.sheet(world,{cols:5,scale:9,gap:12}),'art/previews/world-weapons.png')
P.save(P.sheet(icons,{cols:20,scale:3,gap:6,bg:[31,34,48]}),'art/previews/weapons.png')
console.log(hashes.size,'distinct icons')

