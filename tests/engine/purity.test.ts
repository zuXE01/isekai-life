import { readdirSync,readFileSync } from 'node:fs'
import { it,expect } from 'vitest'
it('keeps engine logic independent of purchases, ads and the UI',()=>{
  for(const file of readdirSync('src/engine',{recursive:true,encoding:'utf8'})){
    if(!file.endsWith('.ts')) continue
    const source=readFileSync('src/engine/'+file,'utf8')
    expect(source,file).not.toMatch(/from ['"][^'"]*\/(platform|ui)\/|\bentitlements\b/)
  }
})
