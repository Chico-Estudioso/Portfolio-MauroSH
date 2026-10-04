/**
 * Vuelca los datos reales de docs/CONTENT.md a Firestore (perfil, experiencia, formación,
 * proyectos, skills e idiomas). Lo que en CONTENT.md es TODO se deja VACÍO: nunca se inventa.
 *
 * Uso:
 *   npm run seed:portfolio -- --emulator   # emulador local
 *   npm run seed:portfolio                 # producción (credenciales: ver set-admin.ts)
 *   ... --force                            # sobrescribe documentos que ya existan
 *
 * Por defecto NO pisa nada que ya exista, para no perder ediciones hechas desde la web.
 */
import { parseArgs } from 'node:util'
import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const PROJECT_ID = 'portfolio-maurosh'

const { values } = parseArgs({
  options: {
    emulator: { type: 'boolean', default: false },
    force: { type: 'boolean', default: false },
  },
})

if (process.env.CI) {
  console.error('✖ Este script es solo para uso local.')
  process.exit(1)
}

if (values.emulator) process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
else delete process.env.FIRESTORE_EMULATOR_HOST

initializeApp({
  projectId: PROJECT_ID,
  ...(values.emulator ? {} : { credential: applicationDefault() }),
})
const db = getFirestore()

type Data = Record<string, unknown>

const profile: Data = {
  name: 'Mauro Serrano Hevia',
  headline: 'Programador IA, web y multiplataforma',
  about: [
    'Desarrollador de aplicaciones web con formación en **IA y Big Data**.',
    '',
    'Implementé un modelo de Machine Learning con Scikit-learn que mejoró la predictibilidad de ventas en un 20%. Experiencia en pruebas automatizadas en entornos profesionales (NTT DATA) con Python, JavaScript y herramientas de datos.',
    '',
    'Construyo soluciones modernas, escalables y eficientes. Realicé una web completa de forma individual en 3 meses para un comercio local.',
  ].join('\n'),
  email: 'mserranohevia@gmail.com',
  github: 'https://github.com/Chico-Estudioso',
  linkedin: '', // TODO en CONTENT.md
  location: '', // TODO en CONTENT.md
  photoUrl: '', // TODO en CONTENT.md
}

const experience: [string, Data][] = [
  [
    'ntt-data',
    {
      role: 'Testing y programación',
      company: 'NTT DATA',
      location: 'España',
      start: '2024-10',
      end: '2025-01',
      kind: 'practicas',
      bullets: [
        'Scripts de testing automatizado en entornos controlados.',
        'Selenium y Postman para testeo y validación de APIs.',
      ],
    },
  ],
  [
    'stemdo',
    {
      role: 'Desarrollador web',
      company: 'STEMDO',
      location: 'Talavera de la Reina',
      start: '2026', // TODO: meses
      end: '',
      kind: 'empleo',
      bullets: [
        'E-commerce con pasarela de pago y vista de administración.',
        'Diseñado junto a 2 compañeros en 1 mes.',
      ],
    },
  ],
]

const CENTER = { center: 'IES Augustóbriga', location: 'Navalmoral de la Mata' }

const education: [string, Data][] = [
  [
    'daw',
    {
      title: 'CFGS Desarrollo de Aplicaciones Web (DAW)',
      ...CENTER,
      start: '2022-09', // CONFIRMAR fechas
      end: '2024-06',
      thesis: 'Tienda online',
    },
  ],
  [
    'ia-big-data',
    {
      title: 'Grado de Especialización en IA y Big Data',
      ...CENTER,
      start: '2024-09',
      end: '2025-06',
      thesis: '',
    },
  ],
  [
    'dam',
    {
      title: 'CFGS Desarrollo de Aplicaciones Multiplataforma (DAM)',
      ...CENTER,
      start: '2025', // TODO: meses
      end: '2026',
      thesis: 'Aplicación de gestión para la central nuclear de Almaraz',
    },
  ],
]

const project = (title: string, description: string, stack: string[] = []): Data => ({
  title,
  description,
  stack,
  url: '',
  repoUrl: '',
  imageUrl: '',
  featured: false,
})

const projects: [string, Data][] = [
  ['recomendador', project('Sistema de recomendación de productos', 'Filtrado colaborativo.')],
  [
    'clinica-podologica',
    project('Web de clínica podológica', 'Front y back desde cero para un comercio local.'),
  ],
  [
    'almaraz',
    project(
      'Gestión central nuclear de Almaraz (TFG DAM)',
      'Registro de permisos de incendios para los bomberos de la central, en colaboración con un compañero.',
    ),
  ],
  ['tienda-online', project('Tienda online (TFG DAW)', '')],
  [
    'mod-hunter-x-hunter',
    project('Mod de Hunter x Hunter para Minecraft', 'Mod para NeoForge 1.21.4.', [
      'Java',
      'GeckoLib',
    ]),
  ],
  ['lockapp', project('Lockapp', 'App social para registrar y verificar runs de Pokémon Locke.')],
]

const SKILLS: Record<string, { primary: string[]; secondary: string[] }> = {
  lenguajes: {
    primary: ['Python', 'JavaScript', 'SQL', 'HTML', 'CSS'],
    secondary: ['Java', 'TypeScript', 'C#'],
  },
  frameworks: {
    primary: ['React', 'Node.js', 'TensorFlow', 'Express'],
    secondary: ['Angular', '.NET'],
  },
  datos: { primary: ['Pandas', 'Scikit-learn', 'Spark', 'Big Data'], secondary: [] },
  herramientas: {
    primary: ['Git', 'Docker', 'Postman', 'Jupyter', 'PostgreSQL'],
    secondary: ['Selenium', 'Firebase', 'Gradle'],
  },
}

const skills: [string, Data][] = Object.entries(SKILLS).flatMap(([group, { primary, secondary }]) =>
  [...primary.map((n) => [n, true] as const), ...secondary.map((n) => [n, false] as const)].map(
    ([name, isPrimary]): [string, Data] => [
      `${group}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      { name, group, primary: isPrimary },
    ],
  ),
)

const languages: [string, Data][] = [
  ['espanol', { name: 'Español', level: 'Nativo' }],
  ['ingles', { name: 'Inglés', level: 'Avanzado' }],
  ['frances', { name: 'Francés', level: 'Intermedio' }],
]

const meta = { updatedAt: FieldValue.serverTimestamp(), updatedBy: 'seed' }

let written = 0
let skipped = 0

async function put(path: string, data: Data) {
  const ref = db.doc(path)
  if (!values.force && (await ref.get()).exists) {
    skipped++
    return
  }
  await ref.set({ ...data, ...meta })
  written++
}

await put('profile/main', profile)
await put('settings/site', { hiddenSections: [] })
for (const [name, items] of Object.entries({
  experience,
  education,
  projects,
  skills,
  languages,
})) {
  for (const [index, [id, data]] of items.entries()) {
    await put(`${name}/${id}`, { ...data, order: index, visible: true })
  }
}

const target = values.emulator ? 'emulador' : `producción (${PROJECT_ID})`
console.log(
  `✔ Portfolio sembrado en ${target}: ${String(written)} escritos, ${String(skipped)} ya existían (no se tocan; usa --force para sobrescribir).`,
)
