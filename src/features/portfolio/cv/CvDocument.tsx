import { Document, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { EXPERIENCE_KIND_LABEL, SKILL_GROUPS, SKILL_GROUP_LABEL } from '../types'
import { formatRange, safeUrl } from '../utils/format'
import { contactLines, markdownToText, type CvData } from './cvData'

/*
 * El PDF no puede leer variables CSS: estos valores replican la paleta de
 * src/styles/tokens.css (morado oscuro para texto, morado principal de acento).
 */
const PDF_COLORS = {
  text: '#2A1B4D',
  muted: '#4B3A75',
  accent: '#B79CFF',
  surface: '#F3EEFF',
} as const

const s = StyleSheet.create({
  page: {
    flexDirection: 'row',
    fontFamily: 'Helvetica',
    fontSize: 9.5,
    color: PDF_COLORS.text,
    lineHeight: 1.4,
  },
  bar: { width: 10, backgroundColor: PDF_COLORS.accent },
  body: { flex: 1, paddingVertical: 32, paddingHorizontal: 36 },
  name: { fontFamily: 'Helvetica-Bold', fontSize: 22, lineHeight: 1.15, marginBottom: 4 },
  headline: { fontSize: 11.5, color: PDF_COLORS.muted, marginTop: 2 },
  contact: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, color: PDF_COLORS.muted },
  contactItem: { marginRight: 12 },
  section: { marginTop: 16 },
  sectionTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    borderBottomWidth: 1.5,
    borderBottomColor: PDF_COLORS.accent,
    paddingBottom: 2,
    marginBottom: 6,
  },
  entry: { marginBottom: 7 },
  entryHead: { flexDirection: 'row', justifyContent: 'space-between' },
  entryTitle: { fontFamily: 'Helvetica-Bold' },
  entryDate: { color: PDF_COLORS.muted },
  entrySub: { color: PDF_COLORS.muted },
  bullet: { flexDirection: 'row', marginLeft: 6 },
  bulletDot: { width: 8 },
  bulletText: { flex: 1 },
  skillRow: { flexDirection: 'row', marginBottom: 2 },
  skillGroup: { fontFamily: 'Helvetica-Bold', width: 80 },
  skillList: { flex: 1 },
  link: { color: PDF_COLORS.text },
  footer: {
    position: 'absolute',
    bottom: 16,
    left: 46,
    right: 36,
    fontSize: 7.5,
    color: PDF_COLORS.muted,
    textAlign: 'right',
  },
})

function Bullets({ items }: { items: string[] }) {
  return (
    <>
      {items.map((b, i) => (
        <View key={i} style={s.bullet}>
          <Text style={s.bulletDot}>•</Text>
          <Text style={s.bulletText}>{b}</Text>
        </View>
      ))}
    </>
  )
}

export function CvDocument(data: CvData) {
  const { profile, lists } = data
  const about = markdownToText(profile.about)

  return (
    <Document title={`CV · ${profile.name}`} author={profile.name} language="es">
      <Page size="A4" style={s.page}>
        <View style={s.bar} fixed />
        <View style={s.body}>
          <Text style={s.name}>{profile.name}</Text>
          {profile.headline ? <Text style={s.headline}>{profile.headline}</Text> : null}
          <View style={s.contact}>
            {contactLines(data).map((line) => {
              const url = /^https?:\/\//.test(line) ? safeUrl(line) : null
              return url ? (
                <Link key={line} src={url} style={[s.contactItem, s.link]}>
                  {line.replace(/^https?:\/\//, '')}
                </Link>
              ) : (
                <Text key={line} style={s.contactItem}>
                  {line}
                </Text>
              )
            })}
          </View>

          {about ? (
            <View style={s.section}>
              <Text style={s.sectionTitle}>Perfil</Text>
              <Text>{about}</Text>
            </View>
          ) : null}

          {lists.experience.length > 0 && (
            <View style={s.section}>
              <Text style={s.sectionTitle}>Experiencia</Text>
              {lists.experience.map((e) => (
                <View key={e.id} style={s.entry} wrap={false}>
                  <View style={s.entryHead}>
                    <Text style={s.entryTitle}>
                      {e.role}
                      {e.kind !== 'empleo' ? ` (${EXPERIENCE_KIND_LABEL[e.kind]})` : ''}
                    </Text>
                    <Text style={s.entryDate}>{formatRange(e.start, e.end)}</Text>
                  </View>
                  <Text style={s.entrySub}>
                    {[e.company, e.location].filter(Boolean).join(' · ')}
                  </Text>
                  <Bullets items={e.bullets} />
                </View>
              ))}
            </View>
          )}

          {lists.education.length > 0 && (
            <View style={s.section}>
              <Text style={s.sectionTitle}>Formación</Text>
              {lists.education.map((e) => (
                <View key={e.id} style={s.entry} wrap={false}>
                  <View style={s.entryHead}>
                    <Text style={s.entryTitle}>{e.title}</Text>
                    <Text style={s.entryDate}>{formatRange(e.start, e.end)}</Text>
                  </View>
                  <Text style={s.entrySub}>
                    {[e.center, e.location].filter(Boolean).join(' · ')}
                  </Text>
                  {e.thesis ? <Text>Proyecto final: {e.thesis}</Text> : null}
                </View>
              ))}
            </View>
          )}

          {lists.projects.length > 0 && (
            <View style={s.section}>
              <Text style={s.sectionTitle}>Proyectos</Text>
              {lists.projects.map((p) => (
                <View key={p.id} style={s.entry} wrap={false}>
                  <Text style={s.entryTitle}>
                    {p.title}
                    {p.stack.length > 0 ? `  ·  ${p.stack.join(', ')}` : ''}
                  </Text>
                  {p.description ? <Text>{p.description}</Text> : null}
                </View>
              ))}
            </View>
          )}

          {lists.skills.length > 0 && (
            <View style={s.section}>
              <Text style={s.sectionTitle}>Skills</Text>
              {SKILL_GROUPS.map((group) => {
                const names = lists.skills.filter((k) => k.group === group).map((k) => k.name)
                if (names.length === 0) return null
                return (
                  <View key={group} style={s.skillRow}>
                    <Text style={s.skillGroup}>{SKILL_GROUP_LABEL[group]}</Text>
                    <Text style={s.skillList}>{names.join(', ')}</Text>
                  </View>
                )
              })}
            </View>
          )}

          {lists.languages.length > 0 && (
            <View style={s.section}>
              <Text style={s.sectionTitle}>Idiomas</Text>
              <Text>
                {lists.languages
                  .map((l) => (l.level ? `${l.name} (${l.level})` : l.name))
                  .join(' · ')}
              </Text>
            </View>
          )}
        </View>
        <Text
          style={s.footer}
          fixed
          render={({ pageNumber, totalPages }) => `${String(pageNumber)} / ${String(totalPages)}`}
        />
      </Page>
    </Document>
  )
}
