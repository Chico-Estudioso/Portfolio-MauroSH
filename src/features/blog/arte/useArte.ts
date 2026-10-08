import { useContext } from 'react'
import { ArteContext } from './ArteContext'

export function useArte() {
  return useContext(ArteContext)
}
