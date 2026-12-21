import { expect, it } from 'vitest'
import { makeLife, makeState } from '../helpers/fixtures'
import { loadContent } from '../../src/content'
import { simulateLives } from '../../tools/sim'
import { armsFor } from '../../src/ui/heraldry/arms'
import { ruleOfTincture } from '../../src/ui/kit/tincture'

const content = loadContent()
const line = makeState().bloodline
it('starts plain and records achievements', () => {
  const life = makeLife({raceId:'human', jobs:[], class:'commoner', skills:[]})
  expect(armsFor(life,line,content)).toMatchObject({field:'azure',division:'plain',charges:[]})
  life.jobs = [{jobId:'mage',level:3}]
  life.guild = {guildId:'guild',rank:'A',reputation:100}
  life.home = 'house'
  life.inventory.push({uid:'a',itemId:'blade',years:1,soulName:'Ash'})
  life.flags.saint = true
  const arms = armsFor(life,{...line,generation:2},content)
  expect(arms).toMatchObject({ordinary:'chief',bordure:'or',label:2,crown:true})
  expect(arms.charges.map(c=>c.id)).toEqual(['magic','tower','sword','star'])
})
it('obeys tincture and placement limits for a thousand finished lives', () => {
  let count = 0
  simulateLives(1000,1,content,{onFinish:({life,bloodline})=>{
    const arms = armsFor(life,bloodline,content)
    expect(arms).toEqual(armsFor(life,bloodline,content))
    expect(arms.charges.length).toBeLessThanOrEqual(6)
    for(const c of arms.charges) {
      expect(ruleOfTincture(arms.field,c.tincture)).toBe(true)
      if(arms.spouseField) expect(ruleOfTincture(arms.spouseField,c.tincture)).toBe(true)
    }
    count++
  }})
  expect(count).toBe(1000)
},180000)
