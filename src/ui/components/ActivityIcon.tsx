// 16x16 pixel icons in public/art/icons/activity (made by tools/art/activity-icons.cjs)
export type ActivityIconName =
  | 'train'
  | 'guild'
  | 'dungeon'
  | 'relationships'
  | 'shop'
  | 'magicStudy'
  | 'travel'
  | 'property'
  | 'business'

/** Decorative activity icon; the text beside it carries the meaning. Size should be a multiple of 16 to stay crisp. */
export default function ActivityIcon({ name, size = 16, className = '' }: { name: ActivityIconName; size?: number; className?: string }) {
  return (
    <img
      className={`activity-icon ${className}`.trim()}
      src={`${import.meta.env.BASE_URL}art/icons/activity/${name}.png`}
      alt=""
      width={size}
      height={size}
    />
  )
}
