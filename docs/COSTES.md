# Costes: el freno de gasto

El proyecto está en el **plan Blaze** (pago por uso) y Blaze **no trae tope**: si algo se
desboca (un listener en bucle, alguien leyendo desde fuera), el gasto sigue hasta que alguien
se da cuenta. El tope por servicio de Firebase **no cubre Firestore**. Por eso hay dos frenos:

| Freno                 | Qué hace                                             |
| --------------------- | ---------------------------------------------------- |
| Presupuesto (5 €/mes) | Manda **correo** al 50 %, 90 % y 100 %. No para nada |
| Función `freno`       | **Desvincula la facturación al llegar al 90 %**      |

Con 5 € de presupuesto, **el corte salta en 4,50 €**. Para que salte antes, basta con bajar el
importe del presupuesto (sin tocar código). Lo normal en este portfolio es gastar 0 €.

## Qué hay montado

| #   | Qué                                                                | Dónde                                                | Estado |
| --- | ------------------------------------------------------------------ | ---------------------------------------------------- | ------ |
| 1   | Presupuesto «Firebase Project portfolio-maurosh», 5 €, 50/90/100 % | Facturación → Presupuestos y alertas                 | ✅     |
| 2   | Tema Pub/Sub `avisos-de-presupuesto`, **conectado** al presupuesto | Dentro del presupuesto → Gestionar notificaciones    | ✅     |
| 3   | APIs `cloudbilling` y `cloudresourcemanager` activadas             | Biblioteca de APIs del proyecto                      | ✅     |
| 4   | Función `freno` (2.ª gen., `europe-southwest1`)                    | `npm run deploy:freno`                               | ✅     |
| 5   | Rol `roles/billing.admin` para la cuenta de servicio               | **Cuenta de facturación** «Proyectos Base» → Gestión | ✅     |
| 6   | Rol `roles/billing.projectManager` para la cuenta de servicio      | **IAM del proyecto** `portfolio-maurosh`             | ✅     |
| —   | Limpieza automática de imágenes de la función (1 día)              | Artifact Registry                                    | ✅     |

La cuenta de servicio con la que corre la función (2.ª generación = la de Compute Engine) es:

```
908606506769-compute@developer.gserviceaccount.com
```

### Pasos 5 y 6: los permisos

Dados el 7 de octubre de 2026 y comprobados: el aviso de prueba devolvió
`Freno comprobado: puede cortar`. Si alguna vez hay que repetirlos:

Hacen falta **los dos**: desvincular la facturación pide permiso en la cuenta de facturación
_y_ en el proyecto. Ser Editor del proyecto no basta (la propia función lo detectó).

**Paso 5 — en la cuenta de facturación** (no en el proyecto):

1. [Consola de facturación](https://console.cloud.google.com/billing) → elige **Proyectos Base**.
2. Menú izquierdo → **Gestión de la cuenta**. Si no ves el panel derecho, **Mostrar panel de
   información**.
3. **Agregar principal** → la cuenta de servicio de arriba → rol **Administrador de cuenta de
   facturación** → Guardar.

**Paso 6 — en el proyecto:**

1. [IAM del proyecto](https://console.cloud.google.com/iam-admin/iam?project=portfolio-maurosh)
   → **Conceder acceso**.
2. La misma cuenta de servicio → rol **Administrador de facturación del proyecto**
   (`Project Billing Manager`) → Guardar.

O desde una terminal con tu sesión de `gcloud`:

```sh
gcloud billing accounts add-iam-policy-binding 0174B0-0A7E96-451E6C \
  --member=serviceAccount:908606506769-compute@developer.gserviceaccount.com \
  --role=roles/billing.admin
gcloud projects add-iam-policy-binding portfolio-maurosh \
  --member=serviceAccount:908606506769-compute@developer.gserviceaccount.com \
  --role=roles/billing.projectManager
```

> La cuenta «Proyectos Base» tiene más proyectos colgando. El rol de administrador permite a
> esta cuenta de servicio tocar la facturación de todos ellos; solo la usa esta función, que
> únicamente desvincula **este** proyecto.

## Comprobar que funciona (sin romper nada)

Esperar no demuestra nada: con el gasto a 0 € pueden no llegar avisos en horas. Se manda uno a
mano, lejos del corte:

```sh
gcloud pubsub topics publish avisos-de-presupuesto --project portfolio-maurosh \
  --message='{"budgetDisplayName":"prueba","costAmount":0.6,"budgetAmount":5,"currencyCode":"EUR"}'
npm run logs:freno
```

O en la consola: **Pub/Sub → Temas → `avisos-de-presupuesto` → Mensajes → Publicar mensaje**.

| En los registros                               | Qué significa                                          |
| ---------------------------------------------- | ------------------------------------------------------ |
| `Freno comprobado: puede cortar …`             | **Todo bien**                                          |
| `EL FRENO NO PODRÁ CORTAR CUANDO HAGA FALTA …` | Falta un permiso: la línea dice cuál, a quién y dónde  |
| `No he podido …`                               | Fallo de red o de Google; se reintenta en el siguiente |
| _Nada_                                         | El mensaje no llega: revisa el activador en Functions  |

> ⚠️ **No pruebes con `costAmount` ≥ 4,5**: el freno está armado y cortaría de verdad.

La comprobación es **en frío** (`testIamPermissions`): pregunta a Google si _podría_ cortar, sin
cortar. Así un permiso mal dado se descubre un día cualquiera y no el día que hace falta.

Trampas del visor de registros del navegador: viene con un plazo de **minutos** (cámbialo a
«Últimas 24 horas») y el panel de Functions solo enseña el contador de solicitudes, no el
texto. `npm run logs:freno` no tiene ese problema.

## Qué pasa cuando salta

La función desvincula la cuenta de facturación: el proyecto vuelve al plan gratuito (Spark).
La web sigue en pie mientras quepa en sus cuotas. **Se vuelve a encender solo a mano**:
consola → **Facturación → Vincular una cuenta de facturación**. Antes, averigua qué disparó el
gasto.

## Desarmar sin retirar la función

Crea `functions/.env` (no se sube al repo) con `FRENO_ACTIVO=false` y ejecuta
`npm run deploy:freno`. Para rearmarlo, borra ese archivo (o ponlo a `true`) y vuelve a
desplegar. Sin ese archivo el freno **nace armado**.

## Qué podría disparar una factura aquí

- **Listeners en tiempo real** (`onSnapshot`) del portfolio y del blog: cada cambio cobra tantas
  lecturas como documentos. Son colecciones pequeñas; no hay que quitar los límites ni
  escuchar colecciones enteras que crezcan sin tope (p. ej. todos los comentarios).
- **Un bucle de escritura** (`useEffect` que escribe y se vuelve a disparar).
- **Archivos en `media`**: se leen enteros (hasta 8 trozos) con cada visita sin caché. Las
  imágenes se comprimen a ~10-200 KB para eso.
- **Reglas abiertas**: las reglas cierran todo lo no contemplado; mantenerlo así.
- **Imágenes de la función** en Artifact Registry: hay limpieza automática a 1 día.
- **Funciones de actividad** (`contarPublicacion`, `contarComentario`, `contarReaccion` y
  `reflejarMiembro`): cada post, comentario o reacción las dispara una vez, con unas pocas
  lecturas y escrituras. Para un blog de amigos son céntimos como mucho, y además están dentro
  de la cuota gratuita. Tienen `maxInstances: 2` y sin reintentos, así que un error no se repite
  en bucle.
