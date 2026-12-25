import type { Person } from '../../engine/types'

export default function FamilyTree({people}:{people:Pick<Person,'role'|'name'>[]}) {
  const rows=['parent','sibling','spouse','child'].map(role=>({
    role,names:people.filter(p=>p.role===role).map(p=>p.name)
  })).filter(row=>row.names.length)
  return rows.length ? <details className="family-tree"><summary>Family tree</summary>
    <dl>{rows.map(({role,names})=><div key={role}><dt>{role}</dt><dd>{names.join(', ')}</dd></div>)}</dl>
  </details> : null
}
