# Minijuego: la puerta secreta

Puerta de entrada **visual** al blog secreto, solo en PC (hace falta la tecla Ctrl y ratón).
**No es seguridad**: aunque alguien lo salte, su cuenta nace pendiente y las reglas de
Firestore no le dejan leer nada hasta que el admin la aprueba en `/admin` → Miembros.

## Solución (todo con Ctrl pulsado)

1. Arrastra la **«o» de Mauro** encima de la **«o» de Serrano**: se forma un **8**.
2. Agarra el 8 por su **mitad de abajo** y arrástralo hacia la izquierda hasta pasar la
   **S** de Serrano: se vuelca y se convierte en **∞** (la llave). Ya puedes soltar Ctrl.
3. Arrastra el título **«Contacto»** al hueco vacío a la derecha del botón del correo:
   aparece una **cerradura con forma de ∞**.
4. Lleva la **llave ∞** desde el hero hasta la cerradura (la página se desplaza sola cerca
   del borde): aparecen **3 huecos**.
5. Arrastra el **«3»** del texto de «Sobre mí» al hueco 1.
6. Arrastra la **S** de Serrano al hueco 2.
7. Haz **33 clics** en tu foto y arrástrala hacia arriba: debajo aparece un **«4»**. Llévalo
   al hueco 3.
8. Con **3 · S · 4** aparece **«Entrar»** → `/secreto/entrar`, la única pantalla donde se
   puede crear cuenta.

## Fallos que reinician todo

- Llevar la llave a la cerradura cuando aún es un **8**.
- Levantar la foto con un número de clics distinto de **33** (solo cuentan los clics con Ctrl).
- Poner una pieza en el hueco que no es.
- **Soltar Ctrl a mitad de un movimiento** (con una pieza o la foto agarrada). Entre un paso y
  otro sí se puede soltar.

Soltar una pieza fuera de su sitio o no llegar a la S **no penaliza**: la pieza vuelve y se puede reintentar. Recargar la página también reinicia.

## Cómo se esconde

- Antes de pulsar Ctrl solo existe un detector de teclado (`useCtrlWatcher`). El HTML es el
  de siempre: sin `draggable`, sin botones ni `<span>` por letra.
- El código del puzzle (`Efectos`, `minigame.css`) se descarga al pulsar Ctrl.
- Las letras se miden con `Range` y se «esconden» con la API de Custom Highlight, sin tocar
  el DOM. Las piezas que se ven son una capa aparte.
- Solo se activa en la home, sin sesión y con ratón.

## Depende del contenido de la web

Si cambias desde el modo edición alguna de estas cosas, el puzzle no se podrá completar:

- el nombre debe contener «Mauro» y «Serrano»;
- «Sobre mí» debe tener un «3» suelto (ahora: «en 3 meses»);
- la home debe tener foto de perfil y la sección Contacto con el botón del correo.

## Archivos

- `puzzleMachine.ts` — lógica pura (pasos, fallos), con tests.
- `glyphs.ts` — localizar letras y elementos, medirlas y esconderlas.
- `Efectos.tsx` — arrastres, piezas, cerradura, huecos y botón final.
- `useCtrlWatcher.ts` — el detector de Ctrl.
- `gate.ts` — marca de «puzzle resuelto» en la pestaña (solo abre la pantalla de registro).
