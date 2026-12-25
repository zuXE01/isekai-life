import type { GameState } from '../../engine/types'

interface Props {
  news: GameState['news']
}

export default function NewsStrip({ news }: Props) {
  const recent = news.slice(-3).reverse()
  if (recent.length === 0) return null
  return (
    <section className="news-strip" aria-label="Recent news">
      <h2>Word Around the World</h2>
      <ul>
        {recent.map((item, index) => (
          <li key={`${item.year}:${item.text}:${index}`}>
            <span className="news-year">Year {item.year}</span>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
