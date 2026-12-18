import { describe, expect, it } from 'vitest'
import { emptyBackup, parseBackup, parseLines, parseTags, serializeBackup } from './backup'

describe('backup de ListApp', () => {
  it('normaliza un backup completo y conserva sus datos', () => {
    const raw = JSON.stringify({
      format: 'listapp-backup',
      version: 7,
      goals: [
        {
          id: 'g1',
          title: 'Terminar informe',
          category: 'Trabajo',
          priority: 'HIGH',
          tags: ['urgente'],
          order: 2,
          subtasks: [{ id: 's1', title: 'Introducción', done: true }],
        },
      ],
      notes: [
        {
          id: 'n1',
          title: 'Ideas',
          content: 'Probar la web',
          pinned: true,
          color: 'BLUE',
          checklist: [{ id: 'c1', text: 'Comprar pan', done: false }],
        },
      ],
      aiProjects: [
        {
          id: 'p1',
          title: 'Juego',
          status: 'IN_PROGRESS',
          steps: [{ id: 'st1', title: 'Diseño', done: false }],
          transcripts: [{ id: 't1', text: 'Hola' }],
        },
      ],
      aiTemplates: [{ id: 'tpl1', title: 'Plantilla', content: 'Prompt base' }],
      recipes: [
        {
          id: 'r1',
          title: 'Tortilla',
          ingredients: ['Huevos', 'Patata'],
          steps: ['Batir', 'Freír'],
          favorite: true,
          cookCount: 3,
        },
      ],
      mealPlan: [{ id: 'm1', date: '2026-12-18', recipeId: 'r1' }],
      guides: [{ id: 'gu1', topic: 'Juegos', title: 'Guía', content: '# Hola', order: 1 }],
    })

    const backup = parseBackup(raw)
    expect(backup.goals).toHaveLength(1)
    expect(backup.goals[0]?.priority).toBe('HIGH')
    expect(backup.goals[0]?.subtasks[0]?.done).toBe(true)
    expect(backup.notes[0]?.pinned).toBe(true)
    expect(backup.notes[0]?.color).toBe('BLUE')
    expect(backup.aiProjects[0]?.status).toBe('IN_PROGRESS')
    expect(backup.aiTemplates[0]?.content).toBe('Prompt base')
    expect(backup.recipes[0]?.ingredients).toEqual(['Huevos', 'Patata'])
    expect(backup.recipes[0]?.cookCount).toBe(3)
    expect(backup.mealPlan[0]?.recipeId).toBe('r1')
    expect(backup.guides[0]?.topic).toBe('Juegos')
  })

  it('acepta un array antiguo como objetivos y valores desconocidos con reserva', () => {
    const backup = parseBackup(JSON.stringify([{ id: 'g1', title: 'Objetivo' }]))
    expect(backup.goals).toHaveLength(1)
    expect(backup.goals[0]?.priority).toBe('MEDIUM')
    expect(backup.goals[0]?.recurrence).toBe('NONE')
    expect(backup.notes).toEqual([])
  })

  it('rechaza texto vacío o JSON inválido', () => {
    expect(() => parseBackup('   ')).toThrow('vacío')
    expect(() => parseBackup('{no es json')).toThrow('JSON')
  })

  it('serializa con el formato y la versión actuales', () => {
    const roundTrip = parseBackup(serializeBackup(emptyBackup()))
    expect(roundTrip.format).toBe('listapp-backup')
    expect(roundTrip.version).toBe(7)
  })

  it('utilidades de etiquetas y líneas', () => {
    expect(parseTags('uno, #dos, , tres ')).toEqual(['uno', 'dos', 'tres'])
    expect(parseLines('uno\n\n dos \r\ntres')).toEqual(['uno', 'dos', 'tres'])
  })
})
