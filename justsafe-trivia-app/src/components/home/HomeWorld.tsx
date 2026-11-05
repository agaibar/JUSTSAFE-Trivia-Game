import { useEffect, useState, type AnimationEvent, type CSSProperties, type PointerEvent } from 'react'
import { WORLDS } from '@/components/layout/worlds'
import TriviaDie from '@/components/trivia/TriviaDie'
import { dieFaces } from '@/core/trivia/die'
import { getCategories } from '@/services/contentService'
import type { Category, CategoryId } from '@/types/question'
import './home.css'

// The four worlds on the board, clockwise from the top left.
const BOARD: CategoryId[] = ['climate-justice', 'climate-science', 'extreme-weather', 'disinformation']
const EARTH_LAYERS = [1, 2, 3, 4]
// The route around the board: an ellipse with stops on it (viewBox 0–100).
const ROUTE = { cx: 50, cy: 50, rx: 37, ry: 35 }
const STOPS = [0, 55, 115, 180, 235, 300].map((deg) => {
  const rad = (deg * Math.PI) / 180
  return { x: ROUTE.cx + ROUTE.rx * Math.cos(rad), y: ROUTE.cy + ROUTE.ry * Math.sin(rad) }
})

// The Home illustration (V5.2): the JUSTSAFE world as a game board, made of the four
// existing category worlds, with the route of the game and the Trivia die at rest.
// Decorative: everything it shows is said in the text beside it. With a mouse, the die
// gives one short spin when the pointer reaches it (home.css); never a loop, never on
// touch, and not with reduced motion.
function HomeWorld() {
  // The die's faces carry the category names: read from the content, as the game does.
  const [categories, setCategories] = useState<Category[]>([])
  useEffect(() => {
    let active = true
    getCategories()
      .then((list) => active && setCategories(list))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  // The spin plays to its end even if the pointer leaves, so the die never snaps back.
  const [spinning, setSpinning] = useState(false)
  const startSpin = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSpinning(true)
    }
  }
  const endSpin = (event: AnimationEvent) => {
    if (event.animationName === 'home-die-spin') setSpinning(false)
  }

  return (
    <div aria-hidden="true" className="home-world">
      <div className="home-world-shadow" />
      <div className="home-world-board">
        {EARTH_LAYERS.map((layer) => (
          <div key={layer} className="home-world-earth" data-layer={layer} style={{ '--layer': layer } as CSSProperties} />
        ))}
        <div className="home-world-top">
          {BOARD.map((id) => (
            <div key={id} className="home-world-cell" style={{ '--cell': `var(--category-${id}-surface)` } as CSSProperties}>
              <img src={WORLDS[id].wide} alt="" />
            </div>
          ))}
          <svg className="home-world-map" viewBox="0 0 100 100">
            {/* A river crossing the board. */}
            <path d="M30 0 C 42 22, 18 42, 38 60 S 46 88, 40 100" fill="none" stroke="var(--ink)" strokeWidth="5" />
            <path
              d="M30 0 C 42 22, 18 42, 38 60 S 46 88, 40 100"
              fill="none"
              stroke="var(--category-extreme-weather-light)"
              strokeWidth="3"
            />
            {/* The route of the game, with its stops. */}
            <ellipse {...ROUTE} fill="none" stroke="var(--ink)" strokeWidth="3.4" />
            <ellipse {...ROUTE} fill="none" stroke="var(--ochre)" strokeWidth="2" />
            {STOPS.map((stop, i) => (
              <circle
                key={i}
                cx={stop.x}
                cy={stop.y}
                r="2.6"
                fill={i % 2 ? 'var(--card)' : 'var(--ochre)'}
                stroke="var(--ink)"
                strokeWidth="0.9"
              />
            ))}
            {/* The goal at the centre. */}
            <circle cx="50" cy="50" r="11" fill="var(--category-climate-science-light)" stroke="var(--ink)" strokeWidth="1.2" />
            <path d="M48 56 V 42" stroke="var(--ink)" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M48 42 L 56 45 L 48 48 Z" fill="var(--ochre)" stroke="var(--ink)" strokeWidth="0.8" />
          </svg>
        </div>
      </div>
      {categories.length > 0 && (
        <div className="home-world-die" data-spin={spinning} onPointerEnter={startSpin} onAnimationEnd={endSpin}>
          <TriviaDie
            faces={dieFaces(categories.map((c) => c.id))}
            categories={categories}
            settled={false}
            spin={spinning}
            onSpinEnd={() => setSpinning(false)}
            home
          />
        </div>
      )}
    </div>
  )
}

export default HomeWorld
