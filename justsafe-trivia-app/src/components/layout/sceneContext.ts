import { createContext, useContext, useEffect } from 'react'
import type { CategoryId } from '@/types/question'

// The illustrated world behind the screen (V5.2). AppShell owns it and draws it full
// width, behind the header and the content column; a screen only says which category it
// belongs to. Presentation only: no game state lives here.
// 'common': the shared JUSTSAFE map, before a category is known (the die, Choose).
export type Scene = CategoryId | 'common' | null
export type SceneSetter = (scene: Scene) => void

export const SceneContext = createContext<SceneSetter | null>(null)

// A screen shows its world while it is mounted, and clears it when it goes. No scene (or
// outside AppShell): the plain paper ground. `enabled: false`: the screen leaves the
// scene to a screen inside it (the die view to its "Choose"), so the result never
// depends on the order its effects run in.
export function useCategoryScene(scene: Scene | undefined, enabled = true) {
  const setScene = useContext(SceneContext)

  useEffect(() => {
    if (!setScene || !enabled) return
    setScene(scene ?? null)
    return () => setScene(null)
  }, [setScene, scene, enabled])
}
