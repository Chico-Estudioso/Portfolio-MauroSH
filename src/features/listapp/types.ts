/**
 * Tipos de la copia de ListApp tal y como la guarda la app Android (`BackupJson`).
 * El campo `format` es `listapp-backup` y la versión actual es 7.
 */

export const LISTAPP_FORMAT = 'listapp-backup'
export const LISTAPP_VERSION = 7
/**
 * Límite en bytes UTF-8 del payload. Firestore admite como máximo 1 MiB por documento,
 * así que 1 MB de payload deja margen para `uid`, `updatedAt` y `updatedBy`.
 */
export const LISTAPP_PAYLOAD_LIMIT = 1_000_000

export type GoalPriority = 'LOW' | 'MEDIUM' | 'HIGH'
export type GoalRecurrence = 'NONE' | 'DAILY' | 'WEEKLY'
export type NoteColor = 'DEFAULT' | 'YELLOW' | 'PINK' | 'BLUE' | 'GREEN' | 'PURPLE'
export type AiProjectStatus = 'IDEA' | 'PLANNING' | 'IN_PROGRESS' | 'PAUSED' | 'DONE'

export interface ListAppSubtask {
  id: string
  title: string
  done: boolean
}

export interface ListAppGoal {
  id: string
  title: string
  category: string
  priority: GoalPriority
  dueDate: number | null
  completed: boolean
  createdAt: number
  subtasks: ListAppSubtask[]
  recurrence: GoalRecurrence
  tags: string[]
  order: number
  streak: number
  bestStreak: number
  lastCompletedAt: number | null
  completedAt: number | null
  reminderAt: number | null
  completionLog: number[]
}

export interface ListAppCheckItem {
  id: string
  text: string
  done: boolean
}

export interface ListAppAttachment {
  id: string
  name: string
  mimeType: string
  localPath: string
  sizeBytes: number
}

export interface ListAppNote {
  id: string
  title: string
  content: string
  createdAt: number
  updatedAt: number
  color: NoteColor
  pinned: boolean
  isChecklist: boolean
  checklist: ListAppCheckItem[]
  tags: string[]
  attachments: ListAppAttachment[]
  passwordHash?: string
  passwordSalt?: string
}

export interface ListAppStep {
  id: string
  title: string
  done: boolean
}

export interface ListAppTranscript {
  id: string
  text: string
  audio?: ListAppAttachment | null
  createdAt: number
}

export interface ListAppAiProject {
  id: string
  title: string
  description: string
  prompt: string
  status: AiProjectStatus
  createdAt: number
  updatedAt: number
  tags: string[]
  structureTemplateIds: string[]
  steps: ListAppStep[]
  ideas: string[]
  files: ListAppAttachment[]
  transcripts: ListAppTranscript[]
}

export interface ListAppSuggestion {
  id: string
  text: string
  createdAt: number
}

export interface ListAppRecipe {
  id: string
  title: string
  description: string
  servings: string
  prepTime: string
  cookTime: string
  difficulty: string
  tags: string[]
  ingredients: string[]
  steps: string[]
  recommendations: string[]
  suggestions: ListAppSuggestion[]
  favorite: boolean
  cookCount: number
  lastCookedAt: number | null
  coverImage?: ListAppAttachment | null
  stepPhotos?: unknown[]
  createdAt: number
  updatedAt: number
}

export interface ListAppGuide {
  id: string
  topic: string
  title: string
  summary: string
  content: string
  tags: string[]
  order: number
  sourceUrl: string
  createdAt: number
  updatedAt: number
}

export interface ListAppMealEntry {
  id: string
  date: string
  recipeId: string
}

export interface ListAppTemplate {
  id: string
  title: string
  content: string
  createdAt: number
  updatedAt: number
}

export interface ListAppBackup {
  format: string
  version: number
  exportedAt?: number
  goals: ListAppGoal[]
  notes: ListAppNote[]
  aiProjects: ListAppAiProject[]
  aiTemplates: ListAppTemplate[]
  recipes: ListAppRecipe[]
  mealPlan: ListAppMealEntry[]
  guides: ListAppGuide[]
}

export const GOAL_PRIORITIES: GoalPriority[] = ['LOW', 'MEDIUM', 'HIGH']
export const GOAL_PRIORITY_LABEL: Record<GoalPriority, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
}
export const GOAL_RECURRENCES: GoalRecurrence[] = ['NONE', 'DAILY', 'WEEKLY']
export const GOAL_RECURRENCE_LABEL: Record<GoalRecurrence, string> = {
  NONE: 'No se repite',
  DAILY: 'Cada día',
  WEEKLY: 'Cada semana',
}

export const NOTE_COLORS: NoteColor[] = ['DEFAULT', 'YELLOW', 'PINK', 'BLUE', 'GREEN', 'PURPLE']
export const NOTE_COLOR_LABEL: Record<NoteColor, string> = {
  DEFAULT: 'Neutra',
  YELLOW: 'Amarilla',
  PINK: 'Rosa',
  BLUE: 'Azul',
  GREEN: 'Verde',
  PURPLE: 'Morada',
}

export const AI_PROJECT_STATUSES: AiProjectStatus[] = [
  'IDEA',
  'PLANNING',
  'IN_PROGRESS',
  'PAUSED',
  'DONE',
]
export const AI_PROJECT_STATUS_LABEL: Record<AiProjectStatus, string> = {
  IDEA: 'Idea',
  PLANNING: 'Planificando',
  IN_PROGRESS: 'En curso',
  PAUSED: 'En pausa',
  DONE: 'Completado',
}
