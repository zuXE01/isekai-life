import {rich} from './Rich'
import { AP_COST } from '../../engine/actions'
import Modal from './Modal'
import type { ReactNode } from 'react'
import type { Action, ActionOption } from '../../engine/actions'
import ActivityIcon, { type ActivityIconName } from './ActivityIcon'

export interface ActionGroup {
  title: string
  types: Action['type'][]
  icon?: ActivityIconName
  /** Decorative painting under the heading, as a path inside public/art. */
  art?: string
  footer?: ReactNode
}

interface Props {
  id: string
  title: string
  icon?: ActivityIconName
  groups: ActionGroup[]
  options: ActionOption[]
  onAct: (action: Action) => void
  onClose: () => void
  header?: ReactNode
  renderLabel?: (option: ActionOption) => ReactNode
  busy?: boolean
}

/** A bottom sheet of grouped actions; disabled options show their reason. */
export default function ActionSheet({ id, title, icon, groups, options, onAct, onClose, header, renderLabel, busy = false }: Props) {
  return (
    <Modal sheet label={id} close={onClose}>
      <div className="sheet" data-sheet={id} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2 id={id}>
            {icon && <ActivityIcon name={icon} size={32} />}
            {title}
          </h2>
          <button className="sheet-close" onClick={onClose}>Close</button>
        </div>
        {header}
        {groups.map((g) => {
          const items = options.filter((o) => g.types.includes(o.action.type))
          if (items.length === 0 && !g.footer) return null
          return (
            <section key={g.title} data-section={g.title} className="sheet-group">
              <h3>
                {g.icon && <ActivityIcon name={g.icon} />}
                {g.title}
              </h3>
              {g.art && <img className="section-landscape" src={`${import.meta.env.BASE_URL}art/${g.art}`} alt="" width={1080} height={360} loading="lazy" />}
              {items.map((o) => (
                <button
                  key={JSON.stringify(o.action)}
                  className="choice"
                  disabled={busy || !o.enabled}
                  onClick={() => onAct(o.action)}
                >
                  {renderLabel ? renderLabel(o) : rich(o.label)}
                  {id!=='train-title' && (AP_COST[o.action.type]??1)>0 && <small aria-hidden="true"> · {AP_COST[o.action.type]??1} AP</small>}
                  {o.reason && <span className="reason"> — {rich(o.reason)}</span>}
                </button>
              ))}
              {g.footer}
            </section>
          )
        })}
      </div>
    </Modal>
  )
}
