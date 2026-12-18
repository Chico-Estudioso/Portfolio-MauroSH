import {
  AI_PROJECT_STATUSES,
  GOAL_PRIORITIES,
  GOAL_RECURRENCES,
  LISTAPP_FORMAT,
  LISTAPP_VERSION,
  NOTE_COLORS,
  type AiProjectStatus,
  type GoalPriority,
  type GoalRecurrence,
  type ListAppAiProject,
  type ListAppAttachment,
  type ListAppBackup,
  type ListAppCheckItem,
  type ListAppGoal,
  type ListAppGuide,
  type ListAppMealEntry,
  type ListAppNote,
  type ListAppRecipe,
  type ListAppStep,
  type ListAppSubtask,
  type ListAppSuggestion,
  type ListAppTemplate,
  type ListAppTranscript,
  type NoteColor,
} from '../types'

type Raw = Record<string, unknown>

function isRaw(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function optNum(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function bool(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

function numbers(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is number => typeof item === 'number' && Number.isFinite(item))
}

function rawList(value: unknown): Raw[] {
  if (!Array.isArray(value)) return []
  return value.filter(isRaw)
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

export function newId(): string {
  try {
    return globalThis.crypto.randomUUID()
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  }
}

function idOf(raw: Raw): string {
  const id = str(raw.id)
  return id.trim() !== '' ? id : newId()
}

function parseSubtasks(value: unknown): ListAppSubtask[] {
  return rawList(value)
    .map((item) => ({
      id: idOf(item),
      title: str(item.title),
      done: bool(item.done),
    }))
    .filter((item) => item.title.trim() !== '')
}

function parseChecklist(value: unknown): ListAppCheckItem[] {
  return rawList(value)
    .map((item) => ({
      id: idOf(item),
      text: str(item.text),
      done: bool(item.done),
    }))
    .filter((item) => item.text.trim() !== '')
}

function parseAttachment(raw: Raw): ListAppAttachment {
  return {
    id: idOf(raw),
    name: str(raw.name, 'archivo'),
    mimeType: str(raw.mimeType, 'application/octet-stream'),
    localPath: str(raw.localPath),
    sizeBytes: num(raw.sizeBytes),
  }
}

function parseAttachments(value: unknown): ListAppAttachment[] {
  return rawList(value)
    .map(parseAttachment)
    .filter((item) => item.localPath.trim() !== '')
}

function parseGoal(raw: Raw, index: number): ListAppGoal {
  return {
    ...raw,
    id: idOf(raw),
    title: str(raw.title),
    category: str(raw.category, 'General'),
    priority: oneOf<GoalPriority>(raw.priority, GOAL_PRIORITIES, 'MEDIUM'),
    dueDate: optNum(raw.dueDate),
    completed: bool(raw.completed),
    createdAt: num(raw.createdAt),
    subtasks: parseSubtasks(raw.subtasks),
    recurrence: oneOf<GoalRecurrence>(raw.recurrence, GOAL_RECURRENCES, 'NONE'),
    tags: strings(raw.tags),
    order: num(raw.order, index),
    streak: num(raw.streak),
    bestStreak: num(raw.bestStreak),
    lastCompletedAt: optNum(raw.lastCompletedAt),
    completedAt: optNum(raw.completedAt),
    reminderAt: optNum(raw.reminderAt),
    completionLog: numbers(raw.completionLog),
  }
}

function parseNote(raw: Raw): ListAppNote {
  const note: ListAppNote = {
    ...raw,
    id: idOf(raw),
    title: str(raw.title),
    content: str(raw.content),
    createdAt: num(raw.createdAt),
    updatedAt: num(raw.updatedAt),
    color: oneOf<NoteColor>(raw.color, NOTE_COLORS, 'DEFAULT'),
    pinned: bool(raw.pinned),
    isChecklist: bool(raw.isChecklist),
    checklist: parseChecklist(raw.checklist),
    tags: strings(raw.tags),
    attachments: parseAttachments(raw.attachments),
  }
  if (typeof raw.passwordHash === 'string' && raw.passwordHash !== '') {
    note.passwordHash = raw.passwordHash
  }
  if (typeof raw.passwordSalt === 'string' && raw.passwordSalt !== '') {
    note.passwordSalt = raw.passwordSalt
  }
  return note
}

function parseSteps(value: unknown): ListAppStep[] {
  return rawList(value)
    .map((item) => ({
      id: idOf(item),
      title: str(item.title),
      done: bool(item.done),
    }))
    .filter((item) => item.title.trim() !== '')
}

function parseTranscripts(value: unknown): ListAppTranscript[] {
  return rawList(value).map((item) => {
    const transcript: ListAppTranscript = {
      id: idOf(item),
      text: str(item.text),
      createdAt: num(item.createdAt),
    }
    if (isRaw(item.audio) && str(item.audio.localPath).trim() !== '') {
      transcript.audio = parseAttachment(item.audio)
    }
    return transcript
  })
}

function parseProject(raw: Raw): ListAppAiProject {
  return {
    ...raw,
    id: idOf(raw),
    title: str(raw.title),
    description: str(raw.description),
    prompt: str(raw.prompt),
    status: oneOf<AiProjectStatus>(raw.status, AI_PROJECT_STATUSES, 'IDEA'),
    createdAt: num(raw.createdAt),
    updatedAt: num(raw.updatedAt),
    tags: strings(raw.tags),
    structureTemplateIds: strings(raw.structureTemplateIds),
    steps: parseSteps(raw.steps),
    ideas: strings(raw.ideas),
    files: parseAttachments(raw.files),
    transcripts: parseTranscripts(raw.transcripts),
  }
}

function parseSuggestions(value: unknown): ListAppSuggestion[] {
  return rawList(value)
    .map((item) => ({
      id: idOf(item),
      text: str(item.text),
      createdAt: num(item.createdAt),
    }))
    .filter((item) => item.text.trim() !== '')
}

function parseRecipe(raw: Raw): ListAppRecipe {
  const recipe: ListAppRecipe = {
    ...raw,
    id: idOf(raw),
    title: str(raw.title),
    description: str(raw.description),
    servings: str(raw.servings),
    prepTime: str(raw.prepTime),
    cookTime: str(raw.cookTime),
    difficulty: str(raw.difficulty),
    tags: strings(raw.tags),
    ingredients: strings(raw.ingredients),
    steps: strings(raw.steps),
    recommendations: strings(raw.recommendations),
    suggestions: parseSuggestions(raw.suggestions),
    favorite: bool(raw.favorite),
    cookCount: Math.max(0, num(raw.cookCount)),
    lastCookedAt: optNum(raw.lastCookedAt),
    createdAt: num(raw.createdAt),
    updatedAt: num(raw.updatedAt),
  }
  if (isRaw(raw.coverImage) && str(raw.coverImage.localPath).trim() !== '') {
    recipe.coverImage = parseAttachment(raw.coverImage)
  }
  if (Array.isArray(raw.stepPhotos)) {
    recipe.stepPhotos = raw.stepPhotos.filter(isRaw)
  }
  return recipe
}

function parseTemplate(raw: Raw): ListAppTemplate {
  return {
    ...raw,
    id: idOf(raw),
    title: str(raw.title),
    content: str(raw.content),
    createdAt: num(raw.createdAt),
    updatedAt: num(raw.updatedAt),
  }
}

function parseGuide(raw: Raw): ListAppGuide {
  return {
    ...raw,
    id: idOf(raw),
    topic: str(raw.topic),
    title: str(raw.title),
    summary: str(raw.summary),
    content: str(raw.content),
    tags: strings(raw.tags),
    order: num(raw.order),
    sourceUrl: str(raw.sourceUrl),
    createdAt: num(raw.createdAt),
    updatedAt: num(raw.updatedAt),
  }
}

function parseMealPlan(value: unknown): ListAppMealEntry[] {
  return rawList(value)
    .map((item) => ({
      id: idOf(item),
      date: str(item.date),
      recipeId: str(item.recipeId),
    }))
    .filter((item) => item.date.trim() !== '' && item.recipeId.trim() !== '')
}

export function emptyBackup(): ListAppBackup {
  return {
    format: LISTAPP_FORMAT,
    version: LISTAPP_VERSION,
    exportedAt: Date.now(),
    goals: [],
    notes: [],
    aiProjects: [],
    aiTemplates: [],
    recipes: [],
    mealPlan: [],
    guides: [],
  }
}

/**
 * Convierte el JSON exportado por la app (o un backup antiguo de solo objetivos) en un backup
 * normalizado. Conserva los campos desconocidos de cada elemento para no perder datos.
 */
export function parseBackup(raw: string): ListAppBackup {
  const trimmed = raw.trim()
  if (trimmed === '') throw new Error('El backup está vacío.')
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    throw new Error('El texto no es un JSON válido.')
  }

  if (Array.isArray(parsed)) {
    return {
      ...emptyBackup(),
      goals: rawList(parsed).map(parseGoal),
    }
  }
  if (!isRaw(parsed)) throw new Error('El backup de ListApp no tiene el formato esperado.')

  return {
    format: str(parsed.format, LISTAPP_FORMAT),
    version: num(parsed.version, LISTAPP_VERSION),
    exportedAt: optNum(parsed.exportedAt) ?? undefined,
    goals: rawList(parsed.goals).map(parseGoal),
    notes: rawList(parsed.notes).map(parseNote),
    aiProjects: rawList(parsed.aiProjects).map(parseProject),
    aiTemplates: rawList(parsed.aiTemplates).map(parseTemplate),
    recipes: rawList(parsed.recipes).map(parseRecipe),
    mealPlan: parseMealPlan(parsed.mealPlan),
    guides: rawList(parsed.guides).map(parseGuide),
  }
}

/** JSON listo para guardar o exportar, con la marca de tiempo de exportación actual. */
export function serializeBackup(backup: ListAppBackup): string {
  return JSON.stringify(
    {
      ...backup,
      format: LISTAPP_FORMAT,
      version: LISTAPP_VERSION,
      exportedAt: Date.now(),
    },
    null,
    2,
  )
}

export function parseTags(text: string): string[] {
  return text
    .split(',')
    .map((tag) => tag.trim().replace(/^#/, ''))
    .filter((tag) => tag !== '')
}

export function tagsToText(tags: string[]): string {
  return tags.join(', ')
}

export function parseLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
}
