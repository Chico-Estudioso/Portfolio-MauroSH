/**
 * Freno de gasto: escucha los avisos del presupuesto (Pub/Sub) y desvincula la facturación
 * del proyecto al llegar al 90 % del presupuesto. En cada aviso comprueba en frío que podría
 * cortar (testIamPermissions), sin cortar nada. Ver docs/COSTES.md.
 */
import { GoogleAuth } from 'google-auth-library'
import { logger } from 'firebase-functions'
import { onMessagePublished } from 'firebase-functions/v2/pubsub'
import {
  clasificarFallo,
  decidir,
  estaArmado,
  explicarFallo,
  leerAviso,
  porcentaje,
  type TipoFallo,
} from './freno.js'

export {
  contarComentario,
  contarPublicacion,
  contarReaccion,
  reflejarMiembro,
} from './actividad.js'

const TEMA = 'avisos-de-presupuesto'
const BILLING = 'https://cloudbilling.googleapis.com/v1'
const RESOURCE_MANAGER = 'https://cloudresourcemanager.googleapis.com/v1'
/** Para desvincular hacen falta permisos en los dos lados: la cuenta de facturación y el proyecto */
const PERMISOS_CUENTA = ['billing.resourceAssociations.delete']
const PERMISOS_PROYECTO = ['resourcemanager.projects.deleteBillingAssignment']

const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] })

interface BillingInfo {
  billingAccountName?: string
  billingEnabled?: boolean
}

class FalloApi extends Error {
  constructor(
    readonly status: number | undefined,
    message: string,
  ) {
    super(message)
  }
}

async function llamar<T>(url: string, method: 'GET' | 'POST' | 'PUT', data?: object): Promise<T> {
  const client = await auth.getClient()
  try {
    const res = await client.request<T>({ url, method, data })
    return res.data
  } catch (err) {
    const e = err as { response?: { status?: number; data?: unknown }; message?: string }
    const detalle = e.response?.data ? JSON.stringify(e.response.data) : (e.message ?? String(err))
    throw new FalloApi(e.response?.status, detalle)
  }
}

/** Correo de la cuenta de servicio con la que corre la función (para decir a quién dar permiso) */
async function cuentaDeServicio(): Promise<string> {
  try {
    const res = await fetch(
      'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/email',
      { headers: { 'Metadata-Flavor': 'Google' } },
    )
    if (res.ok) return await res.text()
  } catch {
    // Fuera de Google Cloud (emulador): no hay servidor de metadatos
  }
  return '<número-del-proyecto>-compute@developer.gserviceaccount.com'
}

function tipoDe(err: unknown): TipoFallo {
  return err instanceof FalloApi
    ? clasificarFallo(err.status, err.message)
    : clasificarFallo(undefined, String(err))
}

export const freno = onMessagePublished(
  { topic: TEMA, region: 'europe-southwest1', retry: false, maxInstances: 1 },
  async (event) => {
    const proyecto = process.env.GCLOUD_PROJECT ?? process.env.GOOGLE_CLOUD_PROJECT ?? ''
    const json = Buffer.from(event.data.message.data, 'base64').toString('utf8')
    const aviso = leerAviso(json)
    if (!aviso) {
      logger.warn('Aviso de presupuesto con formato inesperado; no hago nada.', { json })
      return
    }

    const cuenta = await cuentaDeServicio()
    let info: BillingInfo
    try {
      info = await llamar<BillingInfo>(`${BILLING}/projects/${proyecto}/billingInfo`, 'GET')
    } catch (err) {
      const tipo = tipoDe(err)
      const titulo =
        tipo === 'desconocido'
          ? 'No he podido leer la facturación.'
          : 'EL FRENO NO PODRÁ CORTAR CUANDO HAGA FALTA.'
      logger.error(`${titulo} ${explicarFallo(tipo, cuenta, '(desconocida)')}`, {
        error: String(err),
      })
      return
    }

    if (!info.billingEnabled || !info.billingAccountName) {
      logger.info('La facturación ya está desvinculada: nada que hacer.', { aviso })
      return
    }
    const facturacion = info.billingAccountName

    // Comprobación en frío: ¿podría cortar? (no cambia nada)
    try {
      const [enCuenta, enProyecto] = await Promise.all([
        llamar<{ permissions?: string[] }>(`${BILLING}/${facturacion}:testIamPermissions`, 'POST', {
          permissions: PERMISOS_CUENTA,
        }),
        llamar<{ permissions?: string[] }>(
          `${RESOURCE_MANAGER}/projects/${proyecto}:testIamPermissions`,
          'POST',
          { permissions: PERMISOS_PROYECTO },
        ),
      ])
      const faltanCuenta = PERMISOS_CUENTA.filter((p) => !(enCuenta.permissions ?? []).includes(p))
      const faltanProyecto = PERMISOS_PROYECTO.filter(
        (p) => !(enProyecto.permissions ?? []).includes(p),
      )
      if (faltanCuenta.length > 0) {
        logger.error(
          `EL FRENO NO PODRÁ CORTAR CUANDO HAGA FALTA. ${explicarFallo('sin-permiso', cuenta, facturacion)}`,
          { faltan: faltanCuenta },
        )
      }
      if (faltanProyecto.length > 0) {
        logger.error(
          `EL FRENO NO PODRÁ CORTAR CUANDO HAGA FALTA. Falta en el IAM del proyecto ${proyecto} el rol «Administrador de facturación del proyecto» (roles/billing.projectManager) para ${cuenta}.`,
          { faltan: faltanProyecto },
        )
      }
      if (faltanCuenta.length === 0 && faltanProyecto.length === 0) {
        logger.info(
          `Freno comprobado: puede cortar (${cuenta} en ${facturacion}). Gasto ${String(aviso.gasto)} de ${String(aviso.presupuesto)} ${aviso.moneda} (${porcentaje(aviso)}).`,
        )
      }
    } catch (err) {
      const tipo = tipoDe(err)
      logger.error(
        `${tipo === 'desconocido' ? 'No he podido comprobar el freno.' : 'EL FRENO NO PODRÁ CORTAR CUANDO HAGA FALTA.'} ${explicarFallo(tipo, cuenta, facturacion)}`,
        { error: String(err) },
      )
    }

    const decision = decidir(aviso, estaArmado(process.env.FRENO_ACTIVO))
    if (decision === 'vigilar') return
    if (decision === 'desarmado') {
      logger.warn(
        `Gasto al ${porcentaje(aviso)} del presupuesto, pero el freno está DESARMADO (FRENO_ACTIVO=false). No corto.`,
      )
      return
    }

    logger.warn(
      `Gasto al ${porcentaje(aviso)} del presupuesto «${aviso.nombre}»: CORTO la facturación.`,
    )
    try {
      await llamar(`${BILLING}/projects/${proyecto}/billingInfo`, 'PUT', { billingAccountName: '' })
      logger.warn(
        'Facturación desvinculada. El proyecto vuelve al plan gratuito. Para reactivarla: consola de Google Cloud → Facturación → Vincular una cuenta de facturación.',
      )
    } catch (err) {
      logger.error(
        `EL FRENO NO HA PODIDO CORTAR. ${explicarFallo(tipoDe(err), cuenta, facturacion)}`,
        { error: String(err) },
      )
    }
  },
)
