import { createContext, useContext } from 'react'
import type { ListName } from './types'

/** Qué se está editando en el panel lateral */
export type EditTarget =
  | { kind: 'profile' }
  | { kind: 'list'; name: ListName }
  | { kind: 'site' }
  | { kind: 'texts' }
  | { kind: 'seo' }

export interface EditContextValue {
  /** Modo edición activo (solo admin) */
  editing: boolean
  open: (target: EditTarget) => void
}

export const EditContext = createContext<EditContextValue>({
  editing: false,
  open: () => undefined,
})

export function useEditMode(): EditContextValue {
  return useContext(EditContext)
}
