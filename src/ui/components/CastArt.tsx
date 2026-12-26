import { useState } from 'react'
import { castUrl } from '../castArt'

/** The full splash picture of a monster or character. Shows nothing if it cannot load. */
export default function CastArt({ id }: { id: string }) {
  const [failed, setFailed] = useState<string>()
  if (failed === id) return null
  return <img className="cast-art" src={castUrl(id)} width={180} height={240} alt="" loading="lazy" onError={() => setFailed(id)} />
}
