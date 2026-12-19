# PLAN.md — Journal online privado

Proyecto de Alberto · Diciembre 2026
Estado: Fase 6 completada (Pasos 20-26 hechos; Paso 27 opcional aplazado). Fase 7 completada (Pasos 28-30 hechos). Fase 8: Paso 32 hecho (19 dic 2026); Paso 31 (lanzamiento) pendiente por el usuario.

## Cómo usar este documento

Este documento es la base del proyecto. Cada paso tiene una línea de Estado. Cuando un paso se completa de verdad (su entregable existe y fue verificado), se marca como hecho y se tacha. El orden de los pasos se respeta al pie de la letra: no se saltan pasos ni se adelanta trabajo de fases posteriores. Si el plan necesita un cambio, se propone con su motivo y solo se modifica con aprobación.

## Decisiones resueltas

Estas decisiones bloqueaban pasos concretos. Quedaron resueltas el 16 dic 2026.

1. **Cifrado extremo a extremo: no por ahora.** RLS es la barrera de acceso; el contenido queda legible para Supabase. El esquema no se rehace si se migra después: se reescribe el contenido una vez y la búsqueda pasa al navegador. Motivo y ruta de migración en ARCHITECTURE.md.
2. **Frontend: React + Vite + TypeScript.** Build estático publicado en GitHub Pages; `HashRouter` para que recargar no dé 404.
3. **Login: contraseña larga.** Se escribe dentro de la app, funciona en modo standalone y el reset por correo sigue disponible al no haber cifrado. Sin enlace mágico.

Estado: ☑ cifrado · ☑ frontend · ☑ login

Decisiones pendientes en su paso: ver ARCHITECTURE.md («Pendiente de decidir en su paso»). Formato de guardado confirmado: Markdown (Paso 13).

## Decisión base de arquitectura

GitHub Pages solo sirve archivos estáticos. Por eso el frontend vive en GitHub Pages y un backend como servicio se encarga de la autenticación, la base de datos y los archivos. Se usa Supabase: auth lista, PostgreSQL, almacenamiento privado y Row Level Security (RLS). La clave pública del frontend es visible por diseño; lo que protege los datos no es esconderla sino las reglas RLS. Si RLS falla, el journal queda expuesto aunque haya login.

---

## Fase 0: Documentación y reglas de trabajo

### ~~Paso 0: Crear los cuatro archivos de control~~ — ✅ hecho (16 dic 2026)

Se crean en la raíz del repositorio antes de cualquier decisión técnica.

1. PLAN.md (plan maestro). Contiene este plan completo, con las 8 fases y los 32 pasos. Cada paso tiene su estado y se tacha al completarse.
2. ARCHITECTURE.md (mapa general). Resume cada módulo y qué archivos lo componen; explica cómo se conectan las partes; registra las decisiones tomadas y su motivo; se actualiza cada vez que se agrega o cambia un módulo.
3. ERRORS.md (registro de errores). Cada error lleva fecha, síntoma, causa raíz, solución aplicada y prevención. Ordenado por módulo o categoría. Precargado con los riesgos conocidos.
4. AGENTS.md (instrucciones para el asistente). Reglas de trabajo, seguridad y convenciones del proyecto.

Entregable: los cuatro archivos creados, aunque ERRORS.md empiece casi vacío.

Estado: ☑ hecho (16 dic 2026)

---

## Fase 1: Definición del producto

### ~~Paso 1: Definir qué es este journal~~ — ✅ hecho (16 dic 2026)

- Entradas diarias con fecha, título opcional y texto.
- Estado de ánimo (opcional) y etiquetas.
- Fotos adjuntas (opcional; cambia la arquitectura de almacenamiento).
- Búsqueda y calendario de navegación.
- Exportación de todos sus datos.
- Separar el MVP (escribir, guardar, leer, login) de lo que viene después.

Entregable: lista de funciones dividida en MVP y posteriores.

**MVP (núcleo; sin esto no hay journal):**
- Acceso: login por contraseña, sesión persistente, cerrar sesión y rutas protegidas.
- Escribir: entrada diaria con fecha (`entry_date`, día local, por defecto hoy), título opcional y texto.
- Guardar: en Supabase, con autoguardado de borrador e indicador claro (guardando / guardado / error).
- Editar y borrar entradas propias.
- Leer: línea de tiempo cronológica y vista de entrada.
- Base de seguridad y datos: RLS activo desde el inicio; el contenido nunca va a logs.

**Posteriores (no bloquean el MVP; cada uno se hace en su paso):**
- Ánimo (opcional) y etiquetas, con filtros por etiqueta o ánimo (Pasos 8 y 14).
- Calendario con días marcados (Paso 14).
- Búsqueda de texto (Paso 14).
- Fotos adjuntas (Paso 15).
- Exportación completa en Markdown o JSON (Paso 16).
- Recordatorios push (Paso 27).
- Cifrado extremo a extremo: descartado por ahora (decisión del 16 dic 2026).

Nota: el diseño (Fase 5), la PWA/standalone y el offline (Fase 6) y el pulido (Fase 7) aplican a todo el producto, no son funciones «posteriores»: el MVP también debe cumplir los criterios de aceptación de la Fase 6.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 2: Modelo de usuarios~~ — ✅ hecho (16 dic 2026)

- Decidir si es solo para ella. Si es así, se desactiva el registro público y su cuenta se crea manualmente, para que nadie más pueda registrarse aunque encuentre la URL.
- Recomendación: sí, solo para ella.
- Decisión: solo para ella. Registro público desactivado; su cuenta se crea manualmente desde el panel de Supabase. Sin invitaciones ni otros usuarios.

Entregable: decisión documentada en ARCHITECTURE.md.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 3: Experiencia de diseño~~ — ✅ hecho (16 dic 2026)

- Definir paleta, tipografía y tono (cálido, minimalista, nocturno).
- Definir qué sensación debe dar al abrirlo. Es un regalo personal, así que el diseño tiene peso real.
- Conversarlo con ella si es posible.
- Decisión: «cálido de cuaderno». Papel crema, tinta marrón y acento terracota; Fraunces en títulos, Inter en cuerpo; sensación íntima y tranquila, sin ruido de app corporativa.

Entregable: dirección visual escrita en ARCHITECTURE.md.

Estado: ☑ hecho (16 dic 2026)

---

## Fase 2: Stack tecnológico

### ~~Paso 4: Elección del frontend~~ — ✅ hecho (16 dic 2026)

- Vanilla: más simple de desplegar, ideal para aprender, difícil de mantener al crecer.
- Framework con Vite (React o Svelte): mejor organización, componentes reutilizables, manejo de estado y base para SaaS futuros. Se despliega compilando y publicando la carpeta de salida.
- Decisión registrada: React + Vite + TypeScript (ver ARCHITECTURE.md).

Entregable: stack elegido y registrado.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 5: Hosting y despliegue~~ — ✅ hecho (16 dic 2026)

- Repositorio en GitHub.
- GitHub Actions compila y publica en cada cambio a la rama principal.
- Configurar la ruta base (GitHub Pages sirve bajo /nombre-repo/); debe coincidir con el manifiesto, el service worker y los íconos de la Fase 6. Ruta prevista: `/journalcrisma/` (confirmar el nombre real del repositorio).
- Enrutamiento por hash o redirección con 404, porque GitHub Pages no soporta rutas del servidor al recargar.
- HTTPS obligatorio; dominio propio opcional.
- Resultado: repo público `Droweh/journalcrisma`, rama `main`, workflow `.github/workflows/deploy.yml`, base `/journalcrisma/` en `vite.config.ts`; página publicada en https://droweh.github.io/journalcrisma/ con HTTPS. Sin router todavía: `HashRouter` entra con las pantallas (Paso 12).

Entregable: una página de prueba publicada automáticamente.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 6: Servicios externos~~ — ✅ hecho (16 dic 2026)

- Crear el proyecto en Supabase y configurar el correo de autenticación.
- Las claves públicas van en variables de entorno del build; las secretas nunca entran al repositorio.
- Anotar el comportamiento del plan gratuito (pausa por inactividad).
- Resultado: proyecto `ejljkeqdevczmpabedlp` (https://ejljkeqdevczmpabedlp.supabase.co) con `@supabase/supabase-js` y la clave pública en variables del repo (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`); build local y página publicada verificados con Supabase conectado y sin claves secretas. Correo de autenticación activo con confirmación obligatoria. Pendientes manuales de panel anotados en `ARCHITECTURE.md` (desactivar registro público, Site URL y SMTP propio antes del lanzamiento).

Entregable: proyecto Supabase conectado a la página de prueba.

Estado: ☑ hecho (16 dic 2026)

---

## Fase 3: Seguridad y autenticación

### ~~Paso 7: Método de login~~ — ✅ hecho (16 dic 2026)

- Opciones: contraseña, código de un solo uso, enlace mágico, Google.
- El enlace mágico queda desaconsejado: en iOS abre Safari y no la app instalada, y la sesión queda en el lugar equivocado.
- Recomendado: contraseña o código de un solo uso escrito dentro de la app. Valorar autenticación en dos pasos.
- Decisión resuelta: contraseña larga. Este paso solo la registra formalmente.
- Resultado: correo + contraseña larga escrita dentro de la app (mínimo 12 caracteres, ideal frase de paso guardada en un gestor de contraseñas). Sin enlace mágico, sin Google y sin código de un solo uso en el MVP. Autenticación en dos pasos valorada y aplazada: Supabase soporta TOTP y puede añadirse después sin cambiar el esquema. Restablecimiento por correo cuando el SMTP propio esté configurado (Paso 31).

Entregable: método elegido y registrado.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 8: Diseño de la base de datos~~ — ✅ hecho (16 dic 2026)

- Tabla de entradas: dueño, fecha, título, contenido, ánimo, fechas de creación y edición.
- Dos fechas distintas: `entry_date` (día local elegido por ella; una entrada de las 23:30 no cae al día siguiente) y `created_at` (auditoría).
- Tablas de etiquetas y su relación con entradas.
- Tabla de adjuntos, si hay fotos.
- Cada fila lleva el identificador de su dueño.
- Búsqueda con `ilike` en el MVP; full-text en español solo si se vuelve lenta.
- Sin cifrado extremo a extremo: el contenido se guarda como texto y esto permite búsqueda y export directos.
- Resultado: esquema documentado en `ARCHITECTURE.md` (sección «Base de datos»): `entries`, `tags`, `entry_tags` y `attachments` (esta última se crea en el Paso 15 si hay fotos); `entry_date` es `date` local, timestamps `timestamptz`, `owner_id` en toda fila con integridad compuesta en las relaciones y RLS a activar en el Paso 9.

Entregable: esquema documentado en ARCHITECTURE.md.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 9: Row Level Security~~ — ✅ hecho (16 dic 2026)

- Activar RLS en todas las tablas.
- Regla: solo se lee, crea, edita o borra una fila si su dueño coincide con el usuario autenticado.
- Aplicar lo mismo al almacenamiento de imágenes (bucket privado, nunca público).
- Prueba obligatoria: con una segunda cuenta de prueba, comprobar que no puede ver nada de la primera.
- La cuenta de prueba se crea desde el panel de Supabase (el registro público no se usa) y se borra al terminar.
- Resultado: tablas `entries`, `tags` y `entry_tags` creadas con RLS activo y políticas solo para `authenticated` con `(select auth.uid()) = owner_id` (lectura, creación, edición y borrado); bucket privado `attachments` (5 MiB; JPEG/PNG/WebP) con políticas equivalentes por primera carpeta del usuario; prueba de aislamiento superada con dos cuentas temporales (la B no vio, editó, borró, subió ni firmó nada de la A; anon y URLs públicas denegados) y cuentas/objetos/filas de prueba borrados. El MCP no permitía crear usuarios de Auth: las cuentas temporales se crearon por SQL administrativo en `auth.users`/`auth.identities` (no se usó registro público) y se eliminaron al terminar.

Entregable: RLS activo y prueba de aislamiento superada.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 10: Sesiones y rutas protegidas~~ — ✅ hecho (16 dic 2026)

- Redirección al login si no hay sesión.
- Manejo de sesión expirada.
- Cerrar sesión limpia todo lo que haya en memoria o caché local.
- Resultado: `useAuth` usa `getSession()` + `onAuthStateChange` (sesión persistente y refresco automático); sin sesión se muestra el login y la vista protegida solo se renderiza autenticada; al perder la sesión se vuelve al login con el aviso «Tu sesión venció»; `signOut({ scope: 'local' })` limpia primero `localStorage`/`sessionStorage` y Cache Storage con prefijo `journalcrisma`, borra la sesión de Supabase y reinicia el estado en memoria. Flujo verificado en Chromium móvil (21/21 comprobaciones). Sin router todavía: `HashRouter` y mapa de pantallas en el Paso 12. (El Paso 29 ajustó el cierre para conservar la caché pública versionada de la cáscara y limpiar solo tokens y claves `journalcrisma:`.)

Entregable: flujo de acceso completo funcionando.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 11: Cifrado extremo a extremo~~ — ✅ hecho (16 dic 2026)

- Con RLS, otros usuarios no ven los datos, pero el administrador y Supabase técnicamente sí. Con cifrado en el navegador usando una frase secreta propia de ella, nadie más puede leerlos.
- Ventaja: privacidad total.
- Costo: si ella olvida la frase, los datos se pierden para siempre; no hay búsqueda del lado del servidor; mayor complejidad.
- Debe decidirse antes de construir el editor: agregarlo después obliga a migrar todo.
- Decisión resuelta: no. Al llegar aquí solo se registra el motivo y la ruta de migración en ARCHITECTURE.md.
- Resultado: decisión de no implementar cifrado extremo a extremo en el MVP registrada en `ARCHITECTURE.md` (sección «Cifrado extremo a extremo (Paso 11)»): motivo, riesgo aceptado (Supabase puede leer el contenido), alcance actual (HTTPS, RLS y bucket privado) y ruta de migración futura (frase secreta en el navegador, AES-GCM, búsqueda y filtros en cliente, adjuntos cifrados, exportación y reescritura única de filas). Sin cambios de código ni de esquema.

Entregable: decisión tomada y, si es sí, diseño del manejo de la frase y de la recuperación.

Estado: ☑ hecho (16 dic 2026)

---

## Fase 4: Funcionalidad principal

### ~~Paso 12: Estructura de la aplicación~~ — ✅ hecho (16 dic 2026)

- Pantallas: login, inicio (lista cronológica), editor, vista de entrada, calendario, búsqueda, ajustes.
- Definir el flujo entre ellas.
- Resultado: mapa de pantallas y flujo documentados en `ARCHITECTURE.md` («Mapa de pantallas (Paso 12)»): una pantalla pública (`#/login`) y seis protegidas (`#/`, `#/nueva` y `#/entrada/:id/editar`, `#/entrada/:id`, `#/calendario`, `#/buscar`, `#/ajustes`), guardia de sesión con destino pendiente, parámetros de estado en la query del hash, borradores locales con prefijo `journalcrisma:`, estructura de carpetas por módulo y justificación de `react-router` (`HashRouter`) para el Paso 13. Sin cambios de código funcional.

Entregable: mapa de pantallas en ARCHITECTURE.md.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 13: Editor de entradas~~ — ✅ hecho (16 dic 2026)

- Escritura cómoda con formato básico (negrita, listas, citas).
- Autoguardado de borradores.
- Indicador claro de guardado, guardando o error.
- Decidir el formato de guardado (texto plano, Markdown o rico), porque condiciona la exportación.
- Recomendación: Markdown. Exporta limpio y no encierra el texto en HTML propietario.
- Resultado: formato Markdown confirmado y documentado en `ARCHITECTURE.md`; `HashRouter` montado con `react-router-dom` (rutas `/login`, `/`, `/nueva`, `/entrada/:id/editar`), guardia de sesión con retorno al destino pedido y login en su propia pantalla. Editor con fecha local (hoy por defecto o `?fecha=`), título opcional, barra de formato (negrita `**…**`, lista `- `, cita `> `) y vista previa renderizada sin HTML inseguro; autoguardado con retraso de 700 ms, estados «Borrador local» / «Guardando…» / «Guardado» / «No se pudo guardar» con reintento, creación que sustituye la ruta por `#/entrada/:id/editar`, y borradores locales con prefijo `journalcrisma:draft:` que sobreviven a salidas tempranas y fallos de red y se borran al guardar o cerrar sesión. Inicio provisional con lista de entradas y estados de carga, vacío y error. Verificado en Chromium móvil contra Supabase real (38/38 comprobaciones); cuenta temporal eliminada y base limpia.

Entregable: crear y editar entradas sin perder texto.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 14: Lectura y navegación~~ — ✅ hecho (16 dic 2026)

- Línea de tiempo, calendario con días marcados, filtro por etiqueta o ánimo y búsqueda de texto.
- Resultado: inicio con tarjetas de fecha, título, extracto, ánimo y etiquetas que abren la vista `#/entrada/:id`; vista con fecha larga, Markdown seguro, ánimo, etiquetas, editar y borrar con confirmación; editor ampliado con ánimo (catálogo de seis) y etiquetas (reutiliza existentes, sin duplicados por mayúsculas); calendario mensual con navegación, días marcados y panel del día con «Escribir este día»; búsqueda de texto en título y contenido (`ilike` saneado) con filtros por etiqueta y ánimo persistidos en la URL; navegación inferior (Inicio, Calendario, Buscar, Ajustes) oculta en editor y vista; Ajustes provisional con correo y cierre de sesión; estados de carga, vacío, error y reintento en todas las pantallas. Verificado en Chromium móvil contra Supabase real (98/98 comprobaciones); cuenta temporal eliminada y base limpia.

Entregable: poder encontrar cualquier entrada.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 15: Adjuntos (opcional)~~ — ✅ hecho (16 dic 2026)

- Compresión previa en el navegador, límites de tamaño y URLs temporales firmadas. Nunca públicas.
- Resultado: tabla `attachments` con RLS activo y permisos solo para `authenticated` (migración `create_attachments_table`); fotos comprimidas en el navegador a JPEG (lado mayor 1600 px, calidad 0.82; entrada máxima 20 MB, salida máxima 5 MiB, hasta 10 fotos por entrada) y subidas al bucket privado `attachments` en la ruta `dueño/entrada/uuid.jpg`; el editor añade y quita fotos con confirmación tras el primer guardado, con estados de carga, error y reintento; la vista las muestra en una galería con URLs firmadas de 15 minutos (nunca públicas); al quitar una foto o borrar la entrada se eliminan primero los objetos del bucket y luego las filas (cascada). Verificado en Chromium móvil contra Supabase real (51/51 comprobaciones), incluida la compresión 1600×1200, límites, rechazo de archivos inválidos, fallo sin conexión, aislamiento con una segunda cuenta y limpieza total; cuentas temporales eliminadas y base y bucket vacíos.

Entregable: fotos adjuntas visibles solo para ella.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 16: Exportación y respaldo~~ — ✅ hecho (16 dic 2026)

- Botón para descargar todo el journal (Markdown o JSON). Sus datos deben ser realmente suyos.
- Resultado: sección «Exportar tu journal» en Ajustes con botones «Descargar Markdown» y «Descargar JSON»; `fetchJournalExport` lee por páginas (500 filas) todas las entradas, etiquetas, enlaces y metadatos de adjuntos del dueño (RLS), y la app genera los archivos en el navegador (sin servidores intermedios): Markdown cronológico con fecha, título opcional, ánimo, etiquetas, recuento de fotos y texto sin transformar; JSON versionado con campos completos, etiquetas, ánimo con etiqueta y metadatos de fotos, sin `owner_id`, rutas internas ni URLs. Las imágenes no se descargan como archivos (se indica en la interfaz). Estados «Preparando…», error genérico sin descarga parcial y reintento, y aviso con el número de entradas. Verificado en Chromium móvil contra Supabase real (48/48 comprobaciones) con 1005 entradas (prueba de paginación), tres cuentas (aislamiento entre A y B y diario vacío de C), fallos de red simulados en entradas y adjuntos, y limpieza total; cuentas temporales eliminadas y base y bucket vacíos.

Entregable: exportación completa verificada.

Estado: ☑ hecho (16 dic 2026)

---

## Fase 5: Diseño e interfaz

### ~~Paso 17: Sistema de diseño~~ — ✅ hecho (16 dic 2026)

- Variables de color, tipografía, espaciados y radios.
- Modo claro y oscuro.
- Componentes base reutilizables: botones, campos, tarjetas, modales.

- Resultado: tokens en `src/styles/tokens.css` (colores claro/oscuro con contraste AA y acento ajustado a `#A64B33`/`#D97A5B`, `--on-accent`, `--line-strong`, tipografía Fraunces/Inter, pesos, tamaños, espaciados, radios, sombras y anchos) importados desde `src/index.css`; tema `system`/`light`/`dark` con preferencia en `journalcrisma:theme` (sin clave si es `system`), aplicada antes de pintar con el script de `index.html` sobre `document.documentElement.dataset.theme`, sincronizada con `prefers-color-scheme` y limpiada al cerrar sesión; componentes base en `src/components/`: `Button`/`ButtonLink` (primario, secundario, peligro, discreto y compacto), `Field` (etiqueta, control y ayuda), `Card` (`div`/`section`/`article`/`li`) y `Modal` (portal, `role="dialog"`, `aria-modal`, foco inicial, trampa de Tab, Escape/fondo, bloqueo de scroll, estado ocupado y restauración de foco). Todas las pantallas usan los componentes base, las confirmaciones en línea de borrar entrada y quitar foto pasan a `Modal`, y Ajustes añade la sección «Apariencia» con el selector «Tema». Verificado en Chromium móvil contra Supabase real (97/97 comprobaciones): contraste AA de todos los pares en claro y oscuro, carga de Fraunces/Inter, conmutación system/light/dark, persistencia al recargar, seguimiento del sistema, limpieza al cerrar sesión, estilos de botones, campos y tarjetas, accesibilidad y comportamiento de los modales (foco, Tab, Escape, fondo y estado ocupado), borrado y quitar foto con modal, regresiones de login, editor, inicio, vista, calendario, búsqueda, Ajustes y exportación, sin desbordes horizontales ni errores de página; cuenta temporal y datos de prueba eliminados, bucket vacío.

Entregable: biblioteca de componentes coherente.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 18: Responsive con enfoque móvil primero~~ — ✅ hecho (16 dic 2026)

- Diseñar primero para pantalla pequeña y expandir hacia escritorio.
- Zonas táctiles cómodas y navegación inferior en móvil.
- Es la base sobre la que la Fase 6 refina el comportamiento en iPhone.

- Resultado: estilos reordenados con base móvil primero en `src/App.css` e `src/index.css` (sin cambios de estructura ni dependencias): relleno lateral de 16 px en móvil que pasa a 24 px desde 640 px; `text-size-adjust: 100%` para evitar el inflado de texto en iOS; cabecera con marca y «Nueva entrada» siempre en una fila desde 320 px (objetivos táctiles ≥44 px) y alineada con el contenido en páginas de 640 px; navegación inferior fija con 4 enlaces de 52 px y hueco reservado al final del contenido; separación de 8 px entre marca y acción; `overflow-wrap: anywhere` en textos de introducción para correos largos; etiqueta de quitar con área táctil ampliada a 44 px; campos de fecha y ánimo limitados al 100 % del ancho; editor con topbar que envuelve; tarjetas de vista y Ajustes con relleno compacto de 16 px en móvil; modal como hoja inferior en móvil con botones que reparten el ancho y centrado desde 640 px; calendario con días de ≥44 px y separación compacta en móvil (crece con `clamp`); filtros de búsqueda en una columna hasta 480 px y dos desde 480 px; acciones de exportación apiladas a ancho completo hasta 480 px; fotos del editor y galería en 2 columnas en móvil y rejilla adaptable desde 640 px. Verificado en Chromium contra el build de producción y Supabase real (261/261 comprobaciones) en 320×568, 360×640, 390×844, 768×1024, 1280×900 y 844×390: flujo móvil completo (login, inicio, editor con subida de fotos, vista, modal de borrado, calendario, búsqueda, Ajustes y cierre), sin desbordes horizontales en ninguna pantalla, página centrada con su ancho máximo (640/704/768 px según pantalla), cabecera alineada o centrada, controles visibles con altura ≥44 px, navegación inferior fija y táctil, rejillas y botones adaptables, correo largo sin desbordar a 320 px, sin errores de página ni datos sensibles en consola; cuenta temporal y datos de prueba eliminados, bucket vacío.

Entregable: todas las pantallas usables en móvil y escritorio.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 19: Detalles que lo hacen bonito~~ — ✅ hecho (16 dic 2026)

- Transiciones suaves, estados vacíos con personalidad, mensajes de error amables y pantalla de bienvenida cálida.
- Accesibilidad básica: contraste, tamaños de letra ajustables, navegación por teclado.

- Resultado: pulido visual y accesibilidad básica sin dependencias nuevas. Transiciones suaves (entrada de página, fondo y panel de modal, hover/elevación de tarjetas y botones) con duración y curva en tokens (`--duration-fast`, `--duration-base`, `--ease-soft`) y desactivadas por completo con `prefers-reduced-motion: reduce`; componente `EmptyState` con icono y textos cálidos en inicio y búsqueda, mensajes amables en editor, vista, calendario, borradores y errores («No pudimos…», «Tu cuaderno está en blanco.», «Este día está en blanco…»), y bienvenida de login con tarjeta, saludo y nota de privacidad. Accesibilidad: enlace «Saltar al contenido» en el layout protegido, foco visible por teclado y contraste AA revalidado en ambos temas (texto, acento, error y éxito entre 4,95:1 y 14,73:1); tamaño de letra ajustable en Ajustes («Normal», «Grande» 112,5 % y «Muy grande» 125 %) con clave `journalcrisma:font-size` aplicada antes de pintar mediante `data-font-size`, persistente al recargar y limpiada al cerrar sesión; en 320 px con «Muy grande» la navegación inferior reparte sus enlaces sin recortarse (`flex: 1 1 auto`, `min-width: 0`, `overflow-wrap: anywhere`). Verificado en Chromium contra el build de producción y Supabase real (76/76 comprobaciones) en escritorio 1280×900 y móvil 320×568: login cálido y error amable, primer Tab en Correo/Contraseña, enlace de salto y foco visible, estados vacíos de inicio/búsqueda/calendario/vista previa/entrada en blanco, error de inicio con «Reintentar», animaciones y transiciones activas con movimiento normal y desactivadas con movimiento reducido, modal con foco atrapado/Escape/retorno de foco, contraste AA claro y oscuro, tamaños de letra normal/grande/muy grande persistentes y limpiados, y sin desbordes horizontales en 320 px con «Muy grande» en login, inicio, vista, editor, calendario, búsqueda, Ajustes y modal; cuenta temporal y datos de prueba eliminados, bucket vacío.

Entregable: interfaz pulida y consistente.

Estado: ☑ hecho (16 dic 2026)

---

## Fase 6: App web móvil y compatibilidad con Safari

Objetivo: que al usar «Agregar a pantalla de inicio» funcione como una app sin instalación, sin pasar por ninguna tienda. Es una PWA, y en iOS tiene reglas propias que se diseñan desde el principio.

### ~~Paso 20: Línea base de compatibilidad~~ — ✅ hecho (16 dic 2026)

- Definir la versión mínima de iOS y confirmar la del iPhone de ella.
- Soportar también Android (Chrome) e iPad como secundarios.
- Configurar el build para transpilar a lo que Safari entiende y revisar cada función moderna contra tablas de compatibilidad.
- Lista de dispositivos de prueba reales; el iPhone real es lo ideal.

- Resultado: matriz de compatibilidad documentada en `ARCHITECTURE.md` («Compatibilidad (Paso 20)»). Objetivo principal iOS 16.4+ / Safari 16.4+ para el iPhone (PWA instalada), secundarios iPadOS 16.4+ y Android Chrome 111+, y Chromium actual en escritorio para desarrollo; iOS 16.4 coincide con la línea base amplia de Vite 8, cubre con margen todas las funciones modernas usadas (la más reciente exige Safari 15.4) y habilita el push opcional en apps instaladas (Paso 27). `vite.config.ts` fija `build.target` a `['chrome111', 'edge111', 'firefox114', 'safari16.4']` para que el transpilado de sintaxis (Oxc, sin polyfills) no dependa del valor por defecto de Vite. Auditoría de funciones modernas frente a tablas de compatibilidad: variables CSS, `env(safe-area-inset-*)`, `100dvh`, `clamp()`/`min()`/`max()`, `gap` en flexbox, Grid, `aspect-ratio`, `inset`, `overflow-wrap: anywhere`, `:focus-visible`, medios de preferencia, `color-scheme`, `text-size-adjust`, módulos ES, `fetch`/`async`, `matchMedia.addEventListener`, `crypto.randomUUID`, `Intl`, `localStorage`/Cache Storage, `Blob`/`download` y `canvas.toBlob`, todas compatibles con el objetivo. Dispositivos de prueba: PC Windows + Chromium (Playwright) disponibles para desarrollo; pendiente manual confirmar modelo y versión de iOS del iPhone real de ella (si fuera anterior a 16.4, revisar la línea base) y concretar equipos reales iPad/Android. Build, lint y prueba de humo en Chromium contra el build de producción (login 390×844 sin errores ni desbordes) correctos.

Entregable: matriz de compatibilidad documentada.

Estado: ☑ hecho (16 dic 2026)

### ~~Paso 21: Responsive total con las particularidades de Safari~~ — ✅ hecho (17 dic 2026)

- Altura de pantalla: usar unidades de viewport dinámico por la barra dinámica de Safari.
- Zonas seguras: respetar el notch y la barra inferior.
- Teclado virtual: el editor y el cursor deben seguir visibles.
- Zoom involuntario: tamaño mínimo de letra en campos.
- Táctil: objetivos de al menos 44 px, nada dependiente de hover, gestos que no choquen con los del sistema.
- Probar vertical y horizontal, desde iPhone SE hasta iPad, y modo claro y oscuro.

- Resultado: `index.html` añade `viewport-fit=cover` e `interactive-widget=resizes-content` al viewport sin desactivar el zoom; `.page-centered` y `.app-shell` usan `100dvh` para la altura dinámica de Safari. Zonas seguras con `env(safe-area-inset-*)` en `.page`, `.page-centered` (arriba), `.app-header` (arriba y lados), `.app-nav` (abajo), `.app-nav-inner` (lados), `.modal-backdrop` (los cuatro lados), `.skip-link` y márgenes de página; login y carga se centran con márgenes automáticos (`:first-child`/`:last-child`) en vez de `justify-content: center` para que en horizontal el contenido no se recorte arriba y siga siendo desplazable. Teclado virtual: hook global `useKeepActiveFieldVisible` (`src/lib/useKeepActiveFieldVisible.ts`) escucha `focusin` y `resize`/`visualViewport.resize` y desplaza la página para dejar visible el campo activo por encima del teclado; el textarea del editor limita su altura con `clamp(8rem, 40dvh, 17rem)` y `@media (max-height: 480px)` `clamp(7.5rem, 32dvh, 10rem)` para que quepa con el teclado abierto. Zoom involuntario: campos con `font-size: max(16px, var(--text-base))` y textarea `max(16px, 1.0625rem)`. Táctil: `touch-action: manipulation` en botones, enlaces, campos y selector de archivos; las reglas `:hover` quedan solo dentro de `(hover: hover)` (incluida la elevación de `.entry-card`); `.tag-remove` mantiene 44 px efectivos con `::after`; en el calendario las celdas miden ≥44 px desde 375 px de ancho (en 320 px quedan en ~38×46 px por la rejilla de 7 columnas, única excepción documentada); no hay gestos táctiles propios que choquen con los del sistema. Verificación en Chromium contra el build de producción y Supabase real (863/863 comprobaciones): login en 8 viewports × claro/oscuro; las 7 pantallas en 375×667, 667×375, 393×852, 852×393, 768×1024, 1024×768, 320×568 y 1280×900 × claro/oscuro (sin desbordes horizontales, controles dentro del viewport y ≥44 px, campos ≥16 px, última tarjeta visible por encima de la navegación fija, modales dentro del viewport, tap real de navegación, `tag-remove` con área efectiva de 44 px, «Muy grande» a 375 y 320 px sin desbordes); zonas seguras simuladas reescribiendo `env()` con notch y barra inferior (vertical 47/34 px, horizontal 44/21 px, iPad 24/20 px) comprobando login, cabecera, página, navegación y modal; teclado simulado encogiendo el viewport con el textarea del editor y el campo de login enfocados (ambos quedan visibles); sin reglas `:hover` fuera de `(hover: hover)` y `touch-action: manipulation` activo en táctil. Cuenta temporal y datos de prueba eliminados; bucket vacío. Pendiente manual: repetir las pruebas en el iPhone real (Safari/WebKit) cuando se confirme modelo y versión.

Entregable: sin elementos tapados, cortados ni zooms involuntarios.

Estado: ☑ hecho (17 dic 2026)

### ~~Paso 22: Identidad de app (manifiesto e íconos)~~ — ✅ hecho (17 dic 2026)

- Nombre, nombre corto, colores de tema y fondo, y visualización a pantalla completa.
- Íconos en todos los tamaños necesarios, incluido el de Apple para pantalla de inicio.
- Pantalla de arranque para evitar el destello blanco.
- Punto de inicio y alcance coherentes con la ruta base de GitHub Pages.

- Resultado: manifiesto en `public/manifest.webmanifest` con `name` «Journal privado», `short_name` y `apple-mobile-web-app-title` «Journal», `theme_color` y `background_color` `#F6F0E4`, `display: standalone`, `lang: es`, `id`/`start_url`/`scope` `/journalcrisma/` e íconos 192×192, 512×512 y 512×512 `maskable` (mismo motivo terracota con «J» que el favicon, PNG rasterizado con Chromium). `public/apple-touch-icon.png` de 180×180 opaco y enlazado en `index.html`, junto con el manifiesto y los meta `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-title` y `apple-mobile-web-app-status-bar-style`. Pantalla de arranque: fondo `#F6F0E4`/`#1E1A16` definido en estilo inline del `<head>` (antes de CSS y JS) y capa `#boot-splash` fija con el ícono y «Journal privado», que se retira cuando React monta la app (`useEffect` en `App.tsx`), evitando el destello blanco en claro y oscuro. Verificación (65/65 comprobaciones) en Chromium contra el build de producción: manifiesto servido y parseado por Chromium sin errores, campos y rutas bajo `/journalcrisma/` con `start_url` dentro de `scope`, todos los íconos servidos como `image/png` y con dimensiones exactas, `start_url` responde 200, splash visible mientras el JS está retenido (fondo correcto claro/oscuro, ícono 192 px cargado, nombre y `role=status`), sin destello blanco, retirada al montar React y login renderizado, sin errores de consola ni peticiones fallidas. Sin cuenta temporal ni datos de prueba.

Entregable: la app se agrega con su ícono y nombre correctos.

Estado: ☑ hecho (17 dic 2026)

### ~~Paso 23: Comportamiento como app standalone~~ — ✅ hecho (17 dic 2026)

- Sin barras de Safari: toda la navegación vive en la interfaz, con botón atrás propio.
- Los enlaces internos no la sacan de la app.
- Controlar el rebote al hacer scroll y el gesto de recargar.
- Estilo de la barra de estado coherente con el diseño.

- Resultado: el manifiesto declara `display: standalone` y los meta de iOS/Android permiten abrir sin barras de Safari; toda la navegación vive en la interfaz: navegación inferior con Inicio, Calendario, Buscar y Ajustes en las pantallas principales, marca y «Nueva entrada» en la cabecera, y botón propio «Volver» en vista de entrada, editor y entrada nueva (vuelve atrás con `navigate(-1)` y, si se abrió por enlace directo, cae al inicio). Los enlaces internos son `Link`/`NavLink`/`ButtonLink` de React Router con rutas hash, el enlace de salto intercepta el clic y ningún enlace de las pantallas sale de la app (las fotos firmadas son la única excepción externa). `src/index.css` añade `overscroll-behavior: none` a `html` y `body` para quitar el rebote elástico y el gesto de recargar al tirar hacia abajo. La barra de estado sigue al tema antes de pintar (`index.html`) y al cambiarlo en Ajustes o seguir al sistema (`src/lib/theme.ts`): `apple-mobile-web-app-status-bar-style` alterna `default` en claro y `black-translucent` en oscuro, y `theme-color` alterna `#F6F0E4`/`#1E1A16`; las zonas seguras superiores ya venían del Paso 21. Verificación en Chromium contra el build de producción y Supabase real (128/128 comprobaciones) en móvil táctil 390×844: pantalla de arranque con el JS retenido con `theme-color` y barra de estado correctos en claro y oscuro; navegación táctil completa por Inicio, vista, edición, vista, calendario, búsqueda y Ajustes con un marcador JS que confirma que no hubo recargas completas; enlaces internos con hash; `Volver` ≥44 px en vista/editor/nueva, restauración de la URL del calendario y del texto de búsqueda al volver, retorno al inicio desde enlaces directos a vista/editor, navegación inferior con 4 destinos ≥44 px dentro del viewport, `overscroll-behavior` `none` en `html` y `body`, y meta de barra de estado/tema actualizándose al alternar claro/oscuro/sistema; sin errores de consola. Cuenta temporal y datos de prueba eliminados; bucket vacío. Pendiente manual: comprobar el gesto de rebote/recarga y la barra de estado en el iPhone real.

Entregable: se siente como una app y no como una página web.

Estado: ☑ hecho (17 dic 2026)

### ~~Paso 24: Autenticación dentro de la app instalada (crítico)~~ — ✅ hecho (17 dic 2026)

- En iOS la app de la pantalla de inicio tiene un almacenamiento separado del de Safari: si inicia sesión en Safari y luego instala, deberá iniciar sesión de nuevo dentro de la app.
- Evitar el enlace mágico; usar contraseña o código de un solo uso escrito dentro de la app.
- Probar a fondo el login con Google en modo standalone antes de adoptarlo.
- Definir cuánto dura la sesión y qué pasa al expirar.
- Orden recomendado para ella: primero instalar el acceso directo y recién después iniciar sesión.

- Resultado: el login es solo correo + contraseña escrita dentro de la app (sin enlace mágico, OTP ni Google; Google no se adopta y no hay nada que probar en standalone). En iOS la app instalada usa almacenamiento propio, separado de Safari: la sesión iniciada en Safari no se traslada y hay que iniciar sesión dentro de la app instalada; el orden recomendado es instalar primero el acceso directo y después iniciar sesión (la guía visible llega en el Paso 26). Duración y expiración definidas: el access token dura 1 h y se renueva automáticamente con el refresh token rotativo guardado en `localStorage` del dispositivo (`persistSession` + `autoRefreshToken`), de modo que la sesión persiste al cerrar y reabrir la app; si tras un tiempo sin abrirla el access token venció pero el refresh token sigue vigente, al abrir se renueva solo y se conserva la ruta pedida. La sesión se mantiene hasta «Cerrar sesión» o hasta que Supabase rechace el refresh token (revocado/inválido); entonces la app redirige al login con «Tu sesión venció. Vuelve a iniciar sesión.» y, tras entrar de nuevo, vuelve a la ruta que se había pedido. La contraseña nunca se guarda en el dispositivo, en la URL ni en consola. Verificación en Chromium contra el build de producción y Supabase real (54/54 comprobaciones): login solo con correo/contraseña, registro público desactivado, sesión con access + refresh token (1 h), contraseña ausente de almacenamiento/URL/consola; un perfil persistente nuevo (equivalente al almacenamiento separado de la app instalada) arranca en login sin heredar la sesión de Safari y tras entrar mantiene la sesión al recargar una ruta profunda, en otra pestaña y al cerrar y reabrir el perfil (muestra la entrada y el correo en Ajustes); cerrar sesión borra la sesión y al reabrir sigue en login; con refresh token inválido al arrancar en frío redirige al login con el aviso y tras entrar vuelve al calendario pedido; con access token vencido y refresh válido al arrancar renueva el token y permanece en la entrada; sin errores inesperados. Cuenta temporal eliminada; base de datos limpia y bucket vacío. Pendiente manual: instalar en el iPhone real, iniciar sesión dentro de la app instalada y comprobar que la sesión persiste al cerrarla y reabrirla.

Entregable: la sesión persiste al cerrar y reabrir la app instalada.

Estado: ☑ hecho (17 dic 2026)

### ~~Paso 25: Service worker y funcionamiento sin conexión~~ — ✅ hecho (17 dic 2026)

- Guardar en caché la cáscara de la app para que cargue rápido y abra sin señal.
- Estrategia de actualización: versionado y aviso de «hay una versión nueva», para evitar el caché viejo.
- Borradores guardados localmente que se sincronizan al abrir la app con conexión, porque Safari no permite sincronización en segundo plano.
- Pedir almacenamiento persistente; la fuente de verdad es siempre la base de datos.
- Las apps de la pantalla de inicio están exentas de la limpieza automática de datos de Safari por inactividad.

- Resultado: service worker propio generado en el build por un plugin de `vite.config.ts` a partir de la plantilla `public/sw.js`: la versión es el hash SHA-256 (12 hex) del contenido del build y la precarga incluye `index.html`, JS/CSS con hash, manifiesto, íconos, favicon y Apple touch icon bajo `/journalcrisma/`; no cachea `sw.js` ni peticiones de Supabase o Google Fonts. Se registra solo en producción con scope `/journalcrisma/` y `updateViaCache: 'none'`; la caché versionada `journalcrisma-shell-<versión>` se llena al instalar con `cache: 'reload'` y se limpia la de versiones anteriores al activar. Las navegaciones van a red primero con la copia de `index.html` actualizada y respaldo sin conexión; los recursos propios van a caché primero con respaldo de red, sin interceptar peticiones externas ni métodos distintos de GET (`ignoreVary` en las búsquedas para servir la caché aunque el servidor añada `Vary: Origin`). Actualizaciones: si hay un service worker nuevo en espera aparece el aviso «Hay una versión nueva de Journal.» con botón «Actualizar» (≥44 px, `role=status`, `aria-live=polite`) que envía `SKIP_WAITING`, activa la versión nueva y recarga; si no se pulsa, al cerrar y reabrir la app se activa sola sin intervención; las comprobaciones se repiten al cargar, al volver la conexión y al pasar la app a primer plano. Sin conexión: `useAuth` restaura la sesión guardada al instante (`navigator.onLine === false`, con respaldo a los 5 s o si falla la red) aunque el access token haya vencido, porque auth-js reintenta la renovación unos 30 s; al recuperar conexión se renueva el token, se emite `SESSION_REFRESHED_EVENT` y las pantallas reintentan. El editor guarda borradores `journalcrisma:draft:new` y `journalcrisma:draft:<id>` con fecha, título, texto, ánimo y etiquetas; al fallar la carga de una entrada existente restaura su borrador local y al fallar el guardado avisa; el inicio muestra «Borradores guardados en este dispositivo» (también sin conexión) con enlaces al editor. `syncPendingDrafts` se ejecuta al abrir la app autenticada, al recuperar conexión y al volver a primer plano (nunca mientras se está en el editor; el editor espera la sincronización en curso para no duplicar), guarda en secuencia con `saveEntry`, mueve el borrador parcial a la entrada creada y solo borra el borrador si no cambió mientras tanto; inicio, calendario y búsqueda se recargan solos con `online`, `SESSION_REFRESHED_EVENT` y `DRAFTS_SYNCED_EVENT`. Se pide almacenamiento persistente con `navigator.storage.persist()` al iniciar sesión; la base de datos sigue siendo la fuente de verdad y no hay sincronización en segundo plano (Safari no la soporta). Las apps en pantalla de inicio de iOS están exentas de la limpieza de datos de Safari por inactividad (7 días); aun así el respaldo real son la base de datos y la exportación. Cerrar sesión limpia al instante token y claves `journalcrisma:` (el Paso 29 conserva la caché pública versionada de la cáscara para abrir sin conexión tras volver a entrar) incluso sin conexión y sin permitir que eventos tardíos reautentiquen. Verificación en Chromium con perfil persistente contra el build de producción y Supabase real (88/88 comprobaciones principales + 5/5 extra): service worker activo y controlando con scope y precarga correctos, sin URLs externas en caché; almacenamiento persistente solicitado y contraseña fuera de `localStorage`/consola; apertura sin conexión de la cáscara con estilos, recarga y arranque en frío; borrador nuevo y edición de entrada existente sin conexión, restauración al recargar, aviso de error y lista de borradores con enlace táctil ≥44 px; sincronización al volver la conexión y al reabrir la app (sin duplicados al abrir en `#/nueva`), etiquetas incluidas; arranque en frío sin conexión con token vencido, renovación automática al volver y sincronización; dos actualizaciones versionadas: aviso accesible, activación al pulsar con recarga y limpieza de caché vieja, y activación automática al reabrir sin tocar nada; cierre de sesión sin conexión rápido y sin reautenticación al reconectar; sin desbordes a 320 px, sin errores de página y sin contenido ni contraseña en consola. Cuenta temporal eliminada; solo queda la cuenta real con su entrada; bucket vacío. Pendiente manual: comprobar en el iPhone real la apertura sin conexión y la recepción de una actualización publicada.

Entregable: abre sin conexión y recibe actualizaciones sin intervención de ella.

Estado: ☑ hecho (17 dic 2026)

### ~~Paso 26: Guía de instalación dentro de la app~~ — ✅ hecho (17 dic 2026)

- iOS no muestra aviso de instalación: hay que enseñarlo con una pantalla amigable (Compartir, luego «Agregar a pantalla de inicio»).
- Detectar si ya está instalada para no mostrarla de nuevo.
- Versión para Android, que sí ofrece instalación directa.
- En iPhone, la vía más confiable es hacerlo desde Safari.

- Resultado: `src/lib/install.ts` detecta si la app ya está instalada (`display-mode: standalone`, `navigator.standalone` en iOS y marca local `journalcrisma:installed` al recibir `appinstalled`), la plataforma (iOS Safari, iOS en otro navegador —incluye CriOS/FxiOS/EdgiOS/OPiOS/GSA y navegadores integrados—, Android o escritorio, con iPadOS por UA de Mac y pantalla táctil) y captura `beforeinstallprompt` con `preventDefault` desde la carga del módulo; expone `usePwaInstall()` y `requestInstall()`, que usa el aviso una sola vez y, si se descarta o falla, deja los pasos manuales como respaldo. La ruta pública `#/instalar` (`src/features/install/InstallGuidePage.tsx`) funciona con o sin sesión y muestra una pantalla amigable según el caso: en iPhone/iPad Safari, tres pasos con ícono de Compartir (Compartir → «Agregar a pantalla de inicio» → «Agregar») y aviso de instalar primero e iniciar sesión dentro de la app (sesión propia, separada de Safari; requiere iOS/iPadOS 16.4+); en otros navegadores de iOS, la recomendación de abrir en Safari con el enlace visible, botón «Copiar enlace» (con aviso de copiado o de error para copiarlo a mano) y los pasos; en Android, botón «Instalar Journal» cuando hay `beforeinstallprompt` (con estado tras aceptar o descartar) o los pasos manuales del menú (⋮ → «Instalar app»/«Agregar a pantalla de inicio»); en escritorio, Chrome/Edge con botón directo si está disponible o pasos; y si ya está instalada, «Journal ya está instalado.» con «Abrir Journal» y sin pasos. El botón «Volver» regresa por el historial o cae al inicio/login. En el login, en móvil y si no está instalada, aparece la tarjeta «¿Lo estrenas en tu teléfono?» con «Cómo instalarlo» que recomienda instalarla antes de iniciar sesión; en Ajustes, la sección «Instalar en tu teléfono» con «Ver cómo instalarlo» se oculta cuando la app ya está instalada. Verificación en Chromium contra el build de producción y Supabase real (75/75 comprobaciones): iPhone/iPad Safari con aviso y tres pasos, iPhone Chrome remitido a Safari con copia correcta del enlace y error de copiado controlado, Android con y sin `beforeinstallprompt` (descarte y aceptación), `appinstalled`, recarga y ocultado de avisos, detección por `display-mode: standalone` y `navigator.standalone`, escritorio, sin desbordes a 320 px, guía disponible sin conexión desde la cáscara cacheada, flujo autenticado Ajustes ↔ guía y vuelta al inicio, contraseña fuera de `localStorage` y consola, sin errores de página ni de consola. Cuenta temporal eliminada; base con la cuenta real y su entrada; bucket vacío. Pendiente manual: instalar realmente desde Safari en el iPhone y probar el aviso directo en un Android real.

Entregable: ella puede instalarla sin ayuda.

Estado: ☑ hecho (17 dic 2026)

### Paso 27: Recordatorios (opcional, posterior al MVP)

- Las notificaciones push en iPhone solo funcionan para apps agregadas a la pantalla de inicio y en versiones recientes de iOS.
- Requieren permiso explícito y un servicio adicional de envío.
- No debe bloquear el lanzamiento.

Entregable: recordatorio suave de escribir, si se decide hacerlo.

Estado: ☐ pendiente (opcional; aplazado el 19 dic 2026: no bloquea el lanzamiento y se retoma después si se decide)

### Criterios de aceptación de la Fase 6

En un iPhone real:

1. Se agrega a la pantalla de inicio con su ícono y nombre correctos.
2. Abre a pantalla completa, sin barras de Safari y sin destello blanco.
3. El login funciona en la app instalada y la sesión persiste al cerrarla y reabrirla.
4. El teclado no tapa lo que escribe y no hay zoom involuntario.
5. Nada queda oculto bajo el notch ni la barra inferior.
6. Abre sin conexión (cáscara y borradores) y sincroniza al volver.
7. Tras publicar una actualización, la recibe sin que ella haga nada especial.

---

## Fase 7: Pulido y robustez

### ~~Paso 28: Manejo de errores y estados~~ — ✅ hecho (19 dic 2026)

- Qué ve ella si no hay internet, si falla el guardado o si caduca la sesión.
- Nada debe perderse silenciosamente.

- Resultado: `useOnlineStatus` (eventos `online`/`offline`) alimenta un aviso global «Sin conexión. Puedes seguir escribiendo: tus borradores se guardan en este dispositivo y se sincronizan al volver.» en la cáscara autenticada; en el login, sin red, se muestra «Sin conexión. Necesitas internet para iniciar sesión.» y el intento de entrar devuelve ese mismo mensaje. El inicio muestra siempre los borradores pendientes («Borradores guardados en este dispositivo», «Se sincronizarán con tu journal en cuanto sea posible.») aunque no haya error, y refresca la lista al cargar o reintentar; las pantallas conservan sus errores de carga con «Reintentar» y recuperación automática al volver la red donde aplica. En el editor, si falla el guardado el texto sigue en pantalla y en el borrador local, con «Reintentar» (solo cuando el fallo es reintentable; una fecha inválida pide corregirla) y reintento automático al volver `online` o renovar la sesión; si `localStorage` está bloqueado o lleno, `writeEntryDraft` devuelve `false`, se avisa mientras autoguarda («Este dispositivo no pudo guardar una copia local del borrador. No cierres esta pantalla hasta que aparezca «Guardado».») y el error sin red cambia a «No pudimos guardar y este dispositivo no pudo conservar una copia local. Tu texto sigue en esta pantalla: no la cierres…». Sesión caducada: si al arrancar hay un token guardado que auth-js rechaza, `useAuth` lo marca como sesión existente y muestra «Tu sesión venció. Vuelve a iniciar sesión.» en el login, conservando el destino pedido y el texto guardado al reautenticar. `ErrorBoundary` en `App.tsx` atrapa errores inesperados de render con «Algo salió mal al mostrar esta pantalla.», explicación de que lo guardado y el borrador siguen en el dispositivo y botón «Recargar», sin registrar contenido de entradas. Verificación en Chromium contra el build de producción y Supabase real (44/44): login sin conexión, banner global y recuperación automática de calendario y búsqueda, vista y exportación y borrado sin red con reintento, borradores nuevos y de edición sincronizados al volver y limpiados, inicio siempre mostrando pendientes, almacenamiento local bloqueado (aviso y error específico), sesión caducada con aviso y retorno a la ruta con el texto intacto, `ErrorBoundary` con recarga, y contraseña y contenido fuera de almacenamiento y consola. Cuenta temporal eliminada; base con la cuenta real y su entrada; bucket vacío.

Entregable: todos los fallos tienen un mensaje claro y una vía de recuperación.

Estado: ☑ hecho (19 dic 2026)

### ~~Paso 29: Pruebas~~ — ✅ hecho (19 dic 2026)

- Probar en distintos navegadores y en la matriz de dispositivos del Paso 20.
- Repetir la prueba de aislamiento de datos entre cuentas.
- Probar el flujo completo: login, escribir, cerrar sesión, volver, usar sin conexión, actualizar.

- Resultado: pruebas ejecutadas contra el build de producción y Supabase real con Playwright (Chromium, WebKit 27.2 y Edge 159) y dos cuentas temporales eliminadas al terminar (queda 1 usuario real con 1 entrada; 0 etiquetas, enlaces, adjuntos y objetos); detalle en `ARCHITECTURE.md` («Pruebas (Paso 29)»). Aislamiento REST/Storage entre cuentas 25/25. Flujo completo 52/52 (26 en Chromium y 26 en WebKit, 390×844 táctil): login, crear entrada con ánimo, etiqueta y Markdown, persistencia al recargar, línea de tiempo, vista, búsqueda por texto y etiqueta, día marcado en calendario, exportación Markdown, cerrar sesión con limpieza local, volver a entrar conservando la entrada, service worker con caché versionada sin aviso en la primera instalación, aviso global sin conexión, borrador local con error específico sin red, pendientes visibles en inicio, recarga sin conexión desde la cáscara con sesión y borrador, sincronización automática al volver sin duplicados, actualización del service worker con aviso «Hay una versión nueva de Journal.» / «Actualizar», caché nueva y vieja eliminada, cuenta B con diario vacío sin datos de A, consola sin contenido ni contraseñas y sin errores de página. Matriz de dispositivos 88/88 (WebKit iPhone 390×844 y iPad 820×1180 con UA iOS 16.4, Chromium Android 412×915, Chromium y Edge de escritorio 1280×900): login, creación y autoguardado, Markdown, calendario, búsqueda, Ajustes, cierre de sesión, sin desbordes horizontales en todas las pantallas, controles táctiles ≥44 px y consola limpia salvo el aviso benigno de `interactive-widget` en WebKit. Fallos nuevos registrados y corregidos en `ERRORS.md`: aviso de actualización en la primera instalación de WebKit (ahora solo se avisa si había un worker activo previo) y cierre de sesión que borraba la caché pública de la cáscara e impedía abrir sin conexión tras volver a entrar (ahora se conserva la caché y se limpian tokens y claves `journalcrisma:`). Pendiente manual en dispositivos reales: iPhone real (modelo y iOS ≥16.4, instalación desde Safari, sesión persistente, apertura sin conexión, actualización, teclado y zonas seguras), iPad real y aviso directo de instalación en Android real.

Entregable: lista de pruebas superadas, con los fallos registrados en ERRORS.md.

Estado: ☑ hecho (19 dic 2026)

### ~~Paso 30: Revisión de seguridad final~~ — ✅ hecho (19 dic 2026)

- Confirmar que ninguna clave secreta está en el repositorio ni en el historial de Git.
- Confirmar que el registro público está desactivado y que RLS está activo en todo.
- Revisar que logs y errores no expongan contenido de entradas.
- Confirmar que el repositorio no contiene datos reales.

- Resultado: lista de verificación completa en `ARCHITECTURE.md` («Revisión de seguridad final (Paso 30)»). 0 claves secretas en árbol e historial de Git (`.env.local` ignorado y solo con URL y clave pública; Actions solo con variables públicas y sin secretos; remoto sin credenciales). Registro público desactivado (`disable_signup: true`, intento de alta 422 `signup_disabled`), usuarios anónimos y proveedores externos desactivados. RLS activo en `entries`, `tags`, `entry_tags`, `attachments` y `storage.objects`, políticas solo para `authenticated` por `auth.uid()`, sin privilegios para `anon`/`public`; bucket privado (5 MiB; JPEG/PNG/WebP); anónimo sin acceso a REST ni Storage (el dueño firma, descarga y borra; el anónimo no). Logs unificados sin títulos, contenido, etiquetas, borradores ni contraseñas de prueba (solo metadatos esperados de Auth/Storage de cuentas temporales eliminadas); errores y consola genéricos, `ErrorBoundary` solo registra nombre y pila, Markdown como nodos React sin HTML crudo. 68 archivos rastreados, solo código/docs/config/íconos, sin `.env`, logs, volcados, respaldos ni imágenes de usuario; correo real fuera del historial. Limpieza final: 1 usuario real, 1 entrada, 0 etiquetas, 0 enlaces, 0 adjuntos y 0 objetos. Hallazgo: advisor de seguridad con 1 WARN (`auth_leaked_password_protection` desactivada) y rendimiento con 3 INFO de FK sin índice; activar «Leaked Password Protection» queda pendiente manual en el panel de Supabase antes del lanzamiento (el MCP no configura Auth). Sin cambios de código.

Entregable: lista de verificación de seguridad completa.

Estado: ☑ hecho (19 dic 2026)

---

## Fase 8: Lanzamiento y vida del proyecto

### Paso 31: Lanzamiento

- Crear su cuenta, entregarle el acceso y acompañarla en la primera sesión, siguiendo el orden: instalar primero, iniciar sesión después.

Entregable: ella usa el journal desde su pantalla de inicio.

Estado: ☐ pendiente

### ~~Paso 32: Mantenimiento~~ — ✅ hecho (19 dic 2026)

- Respaldos periódicos de la base de datos.
- Actualización de dependencias.
- Evitar la pausa del proyecto gratuito de Supabase por inactividad.
- Seguir alimentando ARCHITECTURE.md, ERRORS.md y PLAN.md.

- Resultado: rutina documentada en `ARCHITECTURE.md` («Mantenimiento (Paso 32)») con responsable (Alberto), calendario (uso normal, semanal, mensual, trimestral/anual y antes de cambios) y límites de seguridad (respaldos fuera del repositorio en carpeta privada). Respaldos mensuales con `supabase db dump` (roles, esquema `public` y datos con `--use-copy`), verificación de archivos, retención de 3 copias mensuales, copia aparte de las fotos del bucket y restauración de prueba en un proyecto temporal; actualización trimestral/mensual de dependencias con Node 24 (`npm audit`/`npm outdated`, `npm update` o versión concreta, `npm run lint`, `npm run build`, prueba de humo y verificación del workflow de Pages); prevención de la pausa gratuita por inactividad (uso frecuente, aviso por correo, visita al panel si pasan 4 días sin actividad, reanudar con «Resume project» hasta 1 año, sin pings anónimos ni debilitar RLS); y disciplina para alimentar `ARCHITECTURE.md`, `ERRORS.md`, `PLAN.md`, `AGENTS.md` y `README.md` sin datos reales. Línea base al documentar: Node 24.22.1, `npm audit` con 0 vulnerabilidades, `npm outdated` solo con TypeScript 7.1.2, CLI 3.7.0 verificada con `db dump --help`/`--dry-run`; el primer dump real y la prueba de restauración quedan para la ventana mensual tras el lanzamiento (este equipo no tiene Docker, CLI instalada ni contraseña de base). Sin cambios de código; Paso 31 (lanzamiento) queda a cargo del usuario.

Entregable: rutina de mantenimiento documentada.

Estado: ☑ hecho (19 dic 2026)

---

## Registro de cambios del plan

- **19 dic 2026:** Paso 32 completado (Paso 31 de lanzamiento sigue a cargo del usuario): rutina de mantenimiento documentada en `ARCHITECTURE.md` («Mantenimiento (Paso 32)») con calendario y responsable; respaldos con `supabase db dump` en carpeta privada fuera del repo (verificación, retención y fotos aparte), restauración de prueba en proyecto temporal; actualización de dependencias con Node 24 (lint, build, prueba de humo y verificación de Pages); prevención de la pausa gratuita por inactividad (uso frecuente, aviso por correo, visita al panel y «Resume project»), sin pings anónimos ni debilitar RLS; y actualización continua de `ARCHITECTURE.md`, `ERRORS.md`, `PLAN.md`, `AGENTS.md` y `README.md` sin datos reales. Línea base: `npm audit` 0 vulnerabilidades, `npm outdated` solo TypeScript 7.1.2; sin cambios de código; primer dump real tras el lanzamiento.
- **19 dic 2026:** Paso 30 completado: revisión de seguridad final sin cambios de código; claves secretas fuera del repo y del historial, registro público y anónimos desactivados, RLS activo en las 4 tablas y `storage.objects`, bucket privado, logs/errores sin contenido de entradas y repo sin datos reales (68 archivos); advisor con 1 WARN de protección de contraseñas filtradas desactivada y 3 INFO de FK sin índice; activar Leaked Password Protection queda pendiente manual en el panel antes del lanzamiento. Fase 7 completada; siguiente Paso 31.
- **19 dic 2026:** Paso 29 completado: pruebas en Chromium, WebKit 27.2 y Edge 159 contra el build de producción y Supabase real; aislamiento REST/Storage entre cuentas (25/25), flujo completo (52/52) y matriz de dispositivos (88/88); corregidos el aviso de actualización en la primera instalación de WebKit y la pérdida de la caché pública de la cáscara al cerrar sesión; pendiente manual en iPhone/iPad/Android reales. Fase 7 en curso; siguiente Paso 30.
- **19 dic 2026:** Paso 28 completado: manejo de errores y estados en toda la app con aviso global sin conexión (`useOnlineStatus`), aviso y error de login sin red, borradores pendientes siempre visibles en inicio, errores de carga con reintento y recuperación automática, editor con borrador local y aviso si el almacenamiento falla, reintento solo cuando aplica, sesión caducada con aviso tras token guardado rechazado y retorno a la ruta, y `ErrorBoundary` con «Recargar»; verificado en Chromium contra build de producción y Supabase real (44/44). Paso 27 (recordatorios) aplazado por decisión del 19 dic 2026: opcional y no bloquea el lanzamiento. Fase 7 en curso.
- **17 dic 2026:** Paso 26 completado: guía de instalación en `#/instalar` con pasos de iOS Safari (Compartir → «Agregar a pantalla de inicio» → «Agregar»), recomendación de abrir en Safari desde otros navegadores iOS con enlace copiable, instalación directa en Android con `beforeinstallprompt` y pasos de respaldo, detección de app instalada (`display-mode: standalone`, `navigator.standalone`, `appinstalled`) que oculta avisos/tarjeta, aviso en login para instalar antes de iniciar sesión y tarjeta en Ajustes; verificado en Chromium con build de producción y Supabase real (75/75). Fase 6 en curso; pendiente validación manual en iPhone/Android reales.
- **17 dic 2026:** Paso 25 completado: service worker generado en el build con versión por hash y precaché de la cáscara, estrategia red-primero para navegación y caché-primero para recursos propios sin tocar Supabase, aviso «Hay una versión nueva de Journal.» con «Actualizar» y activación automática al reabrir, borradores locales sincronizados al abrir/volver conexión/visibilidad sin duplicados, restauración de sesión sin conexión con token vencido, solicitud de almacenamiento persistente y limpieza de sesión/cachés al cerrar; verificado en Chromium con perfil persistente y Supabase real (88/88 + 5/5). Fase 6 en curso.
- **17 dic 2026:** Paso 24 completado: autenticación dentro de la app instalada con correo + contraseña (sin enlace mágico, OTP ni Google), almacenamiento propio de la app instalada, sesión persistente con access token de 1 h y refresh automático, expiración con aviso y retorno a la ruta pedida, y orden recomendado instalar primero y luego iniciar sesión; verificado en Chromium con perfil persistente y Supabase real (54/54). Fase 6 en curso.
- **17 dic 2026:** Paso 23 completado: comportamiento como app standalone con navegación propia (inferior + «Volver» con retorno seguro), enlaces internos por hash sin recargas, `overscroll-behavior: none` contra rebote y recarga gestual, y barra de estado/tema dinámica clara u oscura antes de pintar y al cambiar de tema; verificado en móvil táctil con Supabase real. Fase 6 en curso.
- **17 dic 2026:** Paso 22 completado: identidad de app con manifiesto (nombre «Journal privado», nombre corto «Journal», colores de tema y fondo, `standalone`, `start_url`/`scope` `/journalcrisma/`), íconos PNG 192/512 y maskable, Apple touch icon 180, pantalla de arranque sin destello blanco en claro/oscuro y verificación del manifiesto e íconos en Chromium. Fase 6 en curso.
- **17 dic 2026:** Paso 21 completado: viewport dinámico `100dvh`, zonas seguras `env(safe-area-inset-*)` con `viewport-fit=cover`, teclado virtual con `visualViewport` y textarea acotada en `dvh`, campos ≥16 px sin zoom involuntario, `touch-action: manipulation`, hover solo en `(hover: hover)`, login horizontal sin recortes y verificación en 8 viewports × claro/oscuro con zonas seguras y teclado simulados. Pendiente validación en iPhone real.
- **16 dic 2026:** Paso 20 completado: línea base de compatibilidad documentada (iOS/iPadOS 16.4+, Android Chrome 111+), `build.target` fijado para Safari 16.4/Chrome 111, auditoría de funciones modernas y lista de dispositivos con el iPhone real pendiente de confirmar. Fase 6 en curso.
- **16 dic 2026:** Paso 19 completado: transiciones suaves con respeto a `prefers-reduced-motion`, estados vacíos con personalidad, mensajes de error amables, bienvenida cálida en login, enlace de salto al contenido, foco visible por teclado y tamaño de letra ajustable persistente; contraste AA revalidado y verificación en escritorio y móvil de 320 px. Fase 5 cerrada.
- **16 dic 2026:** Paso 18 completado: interfaz responsive móvil primero verificada de 320 px a escritorio, con zonas táctiles cómodas, navegación inferior fija, modales en hoja inferior, rejillas y filtros adaptables y sin desbordes horizontales en todas las pantallas. Fase 5 en curso.
- **16 dic 2026:** Paso 17 completado: sistema de diseño con tokens claro/oscuro, tema system/light/dark persistente, tipografía Fraunces/Inter y componentes base Button, Field, Card y Modal; todas las pantallas migradas, confirmaciones en Modal y selector de tema en Ajustes. Fase 5 en curso.
- **16 dic 2026:** Paso 16 completado: exportación completa del journal en Markdown y JSON desde Ajustes, con lectura paginada de todas las filas propias, metadatos de fotos, estados de error sin descargas parciales y verificación con 1005 entradas y aislamiento entre cuentas. Fase 4 cerrada.
- **16 dic 2026:** Paso 15 completado: adjuntos opcionales con tabla `attachments` y RLS, compresión en el navegador, límites de tamaño, galería con URLs firmadas temporales, borrado de objetos del bucket y verificación de aislamiento.
- **16 dic 2026:** Paso 14 completado: línea de tiempo con ánimo y etiquetas, vista de entrada con borrado confirmado, editor con ánimo y etiquetas, calendario mensual con días marcados, búsqueda con filtros en URL y navegación inferior; verificado contra Supabase real en móvil.
- **16 dic 2026:** Paso 13 completado: Markdown confirmado como formato; editor con formato básico, vista previa, autoguardado con estados claros, borradores locales recuperables y rutas protegidas con HashRouter; verificado contra Supabase real en móvil.
- **16 dic 2026:** Paso 12 completado: mapa de pantallas, rutas hash, flujo de navegación, layout, estados y estructura de carpetas documentados en ARCHITECTURE.md; Fase 4 iniciada.
- **16 dic 2026:** Paso 11 completado: decisión de no cifrado extremo a extremo en el MVP, motivo, riesgo aceptado y ruta de migración futura documentados en ARCHITECTURE.md; Fase 3 cerrada.
- **16 dic 2026:** Paso 10 completado: sesión persistente con `useAuth`, login por contraseña, ruta protegida provisional, aviso de sesión expirada y cierre de sesión con limpieza total de estado y datos locales/cachés; flujo verificado en navegador móvil.
- **16 dic 2026:** Paso 9 completado: tablas con RLS activo y políticas por dueño, bucket privado `attachments` con reglas equivalentes, y prueba de aislamiento con dos cuentas temporales superada y limpiada.
- **16 dic 2026:** Paso 8 completado: esquema de `entries`, `tags`, `entry_tags` y `attachments` documentado en ARCHITECTURE.md; `entry_date` local y `created_at` separados, `owner_id` en toda fila.
- **16 dic 2026:** Paso 7 completado: login por correo + contraseña larga dentro de la app; sin enlace mágico, Google ni código de un solo uso en el MVP; 2FA aplazada.
- **16 dic 2026:** Paso 6 completado: proyecto Supabase conectado a la página de prueba con claves públicas en variables del build; plan gratuito y correo anotados en ARCHITECTURE.md.
- **16 dic 2026:** Paso 5 completado: repo público `Droweh/journalcrisma`, GitHub Actions y página de prueba publicada en https://droweh.github.io/journalcrisma/ con base `/journalcrisma/`.
- **16 dic 2026:** Paso 4 completado: frontend React + Vite + TypeScript registrado.
- **16 dic 2026:** Paso 3 completado: dirección visual «cálido de cuaderno» documentada en ARCHITECTURE.md.
- **16 dic 2026:** Paso 2 completado: journal solo para ella; registro público desactivado y cuenta única creada a mano en Supabase.
- **16 dic 2026:** paso 1 completado: alcance dividido en MVP (login, escribir, guardar, editar/borrar, leer) y posteriores (ánimo, etiquetas, filtros, calendario, búsqueda, fotos, exportación, recordatorios).
- **16 dic 2026:** decisiones de cifrado (no), frontend (React + Vite + TypeScript) y login (contraseña) resueltas. Se ajustan: Paso 8 (dos fechas y búsqueda con `ilike`), Paso 9 (cuenta de prueba desde el panel de Supabase), Paso 11 (alcance: solo registrar la decisión y la ruta de migración) y Paso 13 (recomendación de Markdown).
