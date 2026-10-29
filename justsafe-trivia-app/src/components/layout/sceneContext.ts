import { createContext, useContext, useEffect } from 'react'
import type { CategoryId } from '@/types/question'

// The illustrated world behind the screen (V5.2). AppShell owns it and draws it full
// width, behind the header and the content column; a screen only says which category it
// belongs to. Presentation only: no game state lives here.
export type SceneSetter = (categoryId: CategoryId | null) => void

export const SceneContext = createContext<SceneSetter | null>(null)

// A screen shows its category's world while it is mounted, and clears it when it goes.
// No category (or outside AppShell): the plain paper ground.
export function useCategoryScene(categoryId: CategoryId | null | undefined) {
  const setScene = useContext(SceneContext)

  useEffect(() => {
    if (!setScene) return
    setScene(categoryId ?? null)
    return () => setScene(null)
  }, [setScene, categoryId])
}
