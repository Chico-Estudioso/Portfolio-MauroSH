import { pdf } from '@react-pdf/renderer'
import { CvDocument } from './CvDocument'
import { cvFileName, type CvData } from './cvData'

/** Genera el PDF en el navegador y lo descarga. Este módulo solo se carga al pulsar. */
export async function downloadCv(data: CvData): Promise<void> {
  const blob = await pdf(<CvDocument {...data} />).toBlob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = cvFileName(data.profile.name, data.privateData !== null)
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)
}
