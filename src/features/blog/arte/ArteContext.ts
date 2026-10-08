import { createContext } from 'react'
import { EMPTY_ARTE, type Arte } from './types'

/** Arte propio del blog (lo reparte BlogLayout con una sola escucha) */
export const ArteContext = createContext<Arte>(EMPTY_ARTE)
