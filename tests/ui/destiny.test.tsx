// @vitest-environment jsdom
import {afterEach,it,expect,vi} from 'vitest'
import {render,screen,fireEvent,within,cleanup} from '@testing-library/react'
import {loadContent} from '../../src/content'
import {newGame} from '../../src/engine/life'
import LifeScreen from '../../src/ui/screens/LifeScreen'

const c=loadContent()
afterEach(cleanup)
function play(){
 const game=newGame(10,c,undefined,'human')
 game.world.history=[{year:19,title:'The border war',icon:'guild',text:'The road is unsafe.'}]
 game.world.year=20
 Object.assign(game.life,{age:20,health:75,actionPoints:8,gold:500,focusJob:'swordsman',jobs:[{jobId:'swordsman',level:4}],inventory:[{uid:'i7',itemId:'healing_draught',years:0}]})
 const act=vi.fn()
 render(<LifeScreen game={game} content={c} onAgeUp={vi.fn()} onAct={act} onChoose={vi.fn()}/>)
 return act
}
const click=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))
it('keeps the history and all eleven journal pages available',()=>{
 play()
 click('Journal')
 expect(screen.getByText('The border war')).toBeTruthy()
 const panel=screen.getByRole('dialog',{name:'Journal'})
 const nav=within(panel).getByRole('navigation')
 const buttons=within(nav).getAllByRole('button')
 expect(buttons).toHaveLength(11)
 for(const b of buttons){
   fireEvent.click(b)
   expect(b.getAttribute('aria-pressed')).toBe('true')
 }
})
it('uses a supply from its inventory row without a duplicate action',()=>{
 const act=play()
 click('Gear')
 const use=screen.getByRole('button',{name:/Use Healing Draught/i})
 expect(use.closest('li')).toBeTruthy()
 fireEvent.click(use)
 expect(act).toHaveBeenCalledWith({type:'use_item',uid:'i7'})
})
it('lets a class gain XP directly from Powers',()=>{
 const act=play()
 click('Powers')
 click('Classes')
 click(/Train as Swordsman/)
 expect(act).toHaveBeenCalledWith({type:'train_class'})
})
it('can filter a long training menu to one path',()=>{
 play()
 click('Train')
 fireEvent.change(screen.getByRole('searchbox'),{target:{value:'Blade Sovereign'}})
 expect(screen.getByText(/Discover Blade Sovereign/)).toBeTruthy()
 expect(screen.queryByText(/Discover Chronicler/)).toBeNull()
})
