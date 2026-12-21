import { expect,it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { resolveChoice } from '../../src/engine/resolve'

const content=loadContent()
it('gives each secret its own scenes, with a reveal only at the end of either route',()=>{
  const prose=new Set<string>()
  for(const secret of content.secrets){
    const arc=content.arcs.find(a=>a.id===secret.revealArc)!
    for(const index of [0,1]){
      let game=newGame(11,content)
      game.life.secret={id:secret.id,revealed:false}
      game.life.arcs=[{id:arc.id,beat:0,nextAt:0,branch:{}}]
      for(const [i,beat] of arc.beats.entries()){
        const card=content.eventsById.get(beat.event)!
        if(!index){
          expect(prose.has(card.text)).toBe(false)
          prose.add(card.text)
        }
        const result=resolveChoice({...game,pending:[beat.event]},content,index)
        game=result.state
        expect(game.life.secret?.revealed).toBe(i===arc.beats.length-1)
        expect(result.logs.length).toBeGreaterThan(0)
      }
    }
  }
})
it('closes interrupted arcs with individual memories',()=>{
  const fades=content.events.filter(e=>e.id.endsWith('_fade'))
  expect(new Set(fades.map(e=>e.text)).size).toBe(fades.length)
})

it('lets the player leave a story and hear its coda ten years later without completing the mystery',()=>{
  for(const arc of content.arcs){
    const fade=arc.id+'_fade'
    if(!content.eventsById.has(fade)) continue
    const game=newGame(14,content)
    game.life.age=20
    game.life.arcs=[{id:arc.id,beat:0,nextAt:20,branch:{}}]
    game.pending=[arc.beats[0].event]
    const event=content.eventsById.get(game.pending[0])!
    const choice=event.choices.findIndex(c=>c.id==='walk_away')
    expect(choice,arc.id).toBeGreaterThanOrEqual(0)
    const result=resolveChoice(game,content,choice).state
    expect(result.life.arcs[0]).toMatchObject({ended:true,branch:{outcome:'faded'}})
    expect(result.seeds).toContainEqual(expect.objectContaining({event:fade,from:30,to:30,carry:'life'}))
    expect(result.bloodline.mystery).toEqual(game.bloodline.mystery)
  }
})
