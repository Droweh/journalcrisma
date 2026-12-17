# ARCHITECTURE.md — Journal online privado

Mapa general del proyecto. Se actualiza cada vez que se agrega o cambia un módulo.

Estado: Fase 6 en curso (Paso 25 hecho). Proyecto Supabase con auth por contraseña, login y sesión persistente funcionando, tablas con RLS activo (`entries`, `tags`, `entry_tags` y `attachments`), bucket privado de adjuntos, pruebas de aislamiento superadas, decisión de cifrado documentada, journal completo en uso (línea de tiempo, editor con ánimo, etiquetas y fotos, vista con borrado y galería, calendario, búsqueda, ajustes con exportación en Markdown/JSON, tema y tamaño de letra) con sistema de diseño base (tokens claro/oscuro y componentes reutilizables), interfaz responsive móvil primero verificada de 320 px a escritorio, pulido accesible (transiciones con movimiento reducible, estados vacíos, errores amables, salto al contenido y foco visible), línea base de compatibilidad iOS/iPadOS 16.4+ y Android Chrome 111+ con matriz documentada, responsive Safari con viewport dinámico, zonas seguras, teclado virtual y táctil sin hover, identidad de app con manifiesto, íconos y pantalla de arranque, comportamiento standalone con navegación propia, sin rebote ni recarga gestual y barra de estado coherente con el tema, sesión persistente y con refresco automático dentro de la app instalada (almacenamiento separado de Safari), y service worker con caché versionada de la cáscara, aviso de versión nueva, borradores locales sincronizados al volver la conexión, sesión sin conexión y almacenamiento persistente. Siguiente: Fase 6, guía de instalación dentro de la app (Paso 26).

## Servicios externos (Paso 6)

- **Proyecto Supabase:** `ejljkeqdevczmpabedlp` · https://ejljkeqdevczmpabedlp.supabase.co (plan gratuito).
- **Claves del frontend:** URL y clave pública (`sb_publishable_…`) inyectadas en el build como variables del repositorio `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (definidas en GitHub Actions). En local se copian a `.env.local` (ignorado por Git); `.env.example` documenta las variables. La `service_role` y cualquier `sb_secret_…` nunca salen del panel ni entran al repo.
- **Verificación actual:** la página publicada carga el cliente con la URL y la clave pública e invoca `GET {url}/auth/v1/settings` con `apikey`; CORS admite `https://droweh.github.io` y responde 200. El build local y el workflow de Pages pasan sin errores.
- **Correo de autenticación:** proveedor Email activo y confirmación de correo obligatoria (`mailer_autoconfirm: false`); proveedores externos desactivados. El SMTP integrado de Supabase solo entrega a direcciones del equipo del proyecto y tiene límite bajo, así que no sirve para el restablecimiento de contraseña de ella: configurar SMTP propio (p. ej. Resend) antes del lanzamiento (Paso 31).
- **Pendientes manuales en el panel (el MCP/OAuth actual no tiene permisos de configuración de Auth):**
  1. ~~Desactivar registro público~~ — ✅ hecho (16 dic 2026); verificado con `/auth/v1/settings` (`disable_signup: true`).
  2. ~~Fijar Site URL y URL de redirección a `https://droweh.github.io/journalcrisma/`~~ — ✅ hecho (16 dic 2026), confirmado por el usuario (no verificable con el token del MCP).
  3. Configurar SMTP propio: Authentication → Email (Notifications) → SMTP Settings (antes del lanzamiento, Paso 31).
- **Plan gratuito (pausa por inactividad):** Supabase pausa proyectos gratuitos con poca actividad durante 7 días; avisa por correo aproximadamente una semana antes y se reactiva desde el panel hasta 1 año después de la pausa. Unas pocas peticiones al día suelen evitarlo; el plan de pago no se pausa. Revisar en el mantenimiento (Paso 32).

## Despliegue

- **Repositorio:** https://github.com/Droweh/journalcrisma (público, rama `main`).
- **URL publicada:** https://droweh.github.io/journalcrisma/ (HTTPS forzado por Pages; sin dominio propio).
- **Ruta base:** `/journalcrisma/` en `vite.config.ts`. Debe repetirse en `start_url`/`scope` del manifiesto, scope del service worker e íconos (Fase 6).
- **Automatización:** `.github/workflows/deploy.yml` se dispara en cada push a `main` (y a mano): `npm ci` → `npm run build` → publica `dist/` con `actions/deploy-pages`. Node 24 en CI.
- **Enrutamiento:** `HashRouter` de `react-router-dom@7.18.8` (dependencia añadida en el Paso 13 por la decisión de `HashRouter`) montado con `/login`, `/`, `/nueva`, `/entrada/:id`, `/entrada/:id/editar`, `/calendario`, `/buscar` y `/ajustes`. El mapa completo y el flujo están en «Mapa de pantallas (Paso 12)»; el hash evita el 404 de Pages al recargar.
- **Secretos:** ninguno en el repositorio. La URL y la clave pública de Supabase van en variables del repositorio (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) que el workflow inyecta al compilar; `.env.local` es solo local y está ignorado.

## Resumen

Journal privado de un solo usuario, pensado como regalo para una persona: el registro público está desactivado y su cuenta se crea a mano en Supabase. Es una SPA en React + Vite + TypeScript publicada como archivos estáticos en GitHub Pages. Supabase aporta autenticación por contraseña, PostgreSQL y almacenamiento privado de archivos. No hay backend propio: el navegador habla directo con Supabase usando la clave pública (`anon`), y Row Level Security decide qué filas y archivos puede tocar.

## Módulos y archivos

| Módulo | Responsabilidad | Archivos previstos | Estado |
|---|---|---|---|
| App | Montaje de React, router `HashRouter`, layout protegido con salto al contenido, navegación inferior, aplicación del tema y tamaño de letra, estilos responsive y pulido, ajuste del campo activo con el teclado virtual, comportamiento standalone, aviso de versión nueva y sincronización de borradores al abrir/volver la conexión | `index.html`, `src/main.tsx`, `src/App.tsx`, `src/app/AppRoutes.tsx`, `src/lib/fontSize.ts`, `src/lib/useKeepActiveFieldVisible.ts`, `src/lib/events.ts`, `src/components/UpdateNotice.tsx`, `src/index.css`, `src/App.css` | Hecho (Pasos 13–14, 17–19, 21, 23 y 25) |
| Cliente Supabase | Crear el cliente con la URL y la clave pública; sesión persistente y refresco automático | `src/lib/supabase.ts` | Hecho (Paso 10) |
| Auth | Login con contraseña, sesión persistente y con refresco automático en la app instalada, expiración, restauración sin conexión y cierre con limpieza local inmediata; bienvenida cálida | `src/features/auth/useAuth.ts`, `src/features/auth/LoginForm.tsx`, `src/features/auth/LoginPage.tsx` | Hecho (Pasos 10, 13, 19, 24 y 25) |
| Entradas | Línea de tiempo, editor con ánimo, etiquetas y autoguardado, vista con borrado, datos, borradores locales y sincronización pendiente sin conexión | `src/features/entries/entriesApi.ts`, `drafts.ts`, `moods.ts`, `EntryCard.tsx`, `EntryEditorPage.tsx`, `EntryViewPage.tsx`, `MarkdownContent.tsx`, `TimelinePage.tsx` | Hecho (Pasos 13–14, 19 y 25) |
| Fechas | Fecha local `YYYY-MM-DD`, meses, cuadrícula de calendario y formato legible en español | `src/lib/dates.ts` | Hecho (Paso 14) |
| Calendario | Calendario mensual con días marcados y entradas del día | `src/features/calendar/CalendarPage.tsx` | Hecho (Paso 14) |
| Búsqueda | Búsqueda de texto y filtros por etiqueta o ánimo en la URL | `src/features/search/SearchPage.tsx` | Hecho (Paso 14) |
| Ajustes | Cuenta, apariencia (tema y tamaño de letra), exportación, instalación, recordatorios y cierre de sesión | `src/features/settings/SettingsPage.tsx`, `src/features/settings/useTheme.ts`, `src/features/settings/useFontSize.ts` | En curso: correo, cierre, exportación, tema y tamaño de letra (Pasos 14, 16, 17 y 19); instalación y recordatorios en Pasos 26–27 |
| Adjuntos | Compresión en el navegador, subida al bucket privado, galería con URLs firmadas de 15 min y borrado de objetos | `src/features/attachments/compressImage.ts`, `attachmentsApi.ts`, `AttachmentManager.tsx`, `AttachmentGallery.tsx` | Hecho (Paso 15) |
| Exportación | Descarga completa del diario en Markdown y JSON, paginada y solo del dueño | `src/features/export/exportApi.ts`, `exportFormat.ts` | Hecho (Paso 16) |
| Sistema de diseño | Tokens claro/oscuro y movimiento, tema persistente, tamaño de letra y componentes base (botones, campos, tarjetas, modales, estados vacíos) | `src/styles/tokens.css`, `src/lib/theme.ts`, `src/components/Button.tsx`, `Field.tsx`, `Card.tsx`, `Modal.tsx`, `EmptyState.tsx` | Hecho (Pasos 17 y 19) |
| App móvil / PWA | Manifiesto, íconos, pantalla de arranque, comportamiento standalone, service worker con caché versionada, aviso de actualización, almacenamiento persistente e instalación | `public/manifest.webmanifest`, `public/icons/`, `public/apple-touch-icon.png`, `public/sw.js`, `index.html`, `src/lib/pwa.ts`, `src/components/UpdateNotice.tsx`, `vite.config.ts` | En curso: identidad (Paso 22), standalone (Paso 23) y service worker sin conexión (Paso 25); instalación en Paso 26 |
| Despliegue | Build transpilado a Safari 16.4+/Chrome 111+, generación de `sw.js` versionado y publicación en GitHub Pages | `vite.config.ts`, `public/sw.js`, `.github/workflows/deploy.yml` | Hecho (Pasos 20 y 25) |
| Documentación | Plan, arquitectura, errores y reglas | `PLAN.md`, `ARCHITECTURE.md`, `ERRORS.md`, `AGENTS.md` | En uso |

### Estructura de carpetas (Paso 12)

```text
src/
  app/                 # router, layout protegido y navegación (AppRoutes.tsx)
  components/          # componentes reutilizables: Button, Field, Card, Modal, EmptyState (Pasos 17 y 19) y UpdateNotice (Paso 25)
  features/
    auth/              # login, sesión, página de login, restauración sin conexión y cierre (Pasos 10, 13 y 25)
    entries/           # línea de tiempo, editor, vista, tarjetas, ánimos, datos, borradores y sincronización (Pasos 13–14 y 25)
    calendar/          # calendario mensual y entradas por día (Paso 14)
    search/            # búsqueda y filtros (Paso 14)
    settings/          # ajustes, tema y tamaño de letra (correo, cierre, exportación, tema y tamaño; instalación en Pasos 26–27)
    attachments/       # fotos: compresión, API, gestor del editor y galería (Paso 15)
    export/            # lectura paginada y generación de Markdown/JSON (Paso 16)
  lib/                 # cliente Supabase y utilidades (dates.ts, theme.ts, fontSize.ts, useKeepActiveFieldVisible.ts, events.ts, pwa.ts, fechas, PWA)
  styles/              # tokens de diseño claro/oscuro y movimiento (tokens.css, Pasos 17 y 19)
```

Las carpetas previstas se crean cuando su paso las necesita. `src/App.tsx` es la raíz; `src/app/AppRoutes.tsx` define las rutas, la guardia de sesión, la cabecera y la navegación inferior.

## Cómo se conectan las partes

1. El navegador carga la SPA estática desde GitHub Pages.
2. La SPA crea el cliente de Supabase con la URL del proyecto y la clave pública (`publishable`, variables de entorno del build).
3. Login: contraseña → Supabase Auth devuelve una sesión (JWT + refresh token); el refresh token queda en el almacenamiento del navegador o de la app instalada.
4. Cada consulta o escritura viaja a PostgREST/Storage con el JWT; RLS comprueba `auth.uid() = owner_id` antes de devolver o aceptar la fila.
5. Los adjuntos viven en un bucket privado; se muestran con URLs firmadas de vida corta.
6. La exportación lee por páginas todas las filas del dueño (entradas, etiquetas y metadatos de fotos) y genera Markdown o JSON en el navegador; las imágenes no se incluyen como archivos.
7. El service worker cachea la cáscara de la app; los borradores locales se sincronizan al recuperar conexión. La base de datos es la fuente de verdad.

El contenido de las entradas nunca se escribe en logs.

## Decisiones tomadas

| Fecha | Decisión | Motivo |
|---|---|---|
| 16 dic 2026 | GitHub Pages + Supabase | Pages solo sirve estático; Supabase da auth, Postgres, storage y RLS sin backend propio. |
| 16 dic 2026 | React + Vite + TypeScript | Ecosistema de componentes, editores y PWA; build estático simple de publicar. |
| 16 dic 2026 | HashRouter | Pages no reescribe rutas al recargar; el hash evita el 404. |
| 16 dic 2026 | Login por contraseña larga (Paso 7) | Funciona dentro de la app instalada, sin depender del correo ni saltar a Safari. Sin enlace mágico, Google ni OTP en el MVP; 2FA aplazada. El reset por correo sigue disponible cuando el SMTP esté configurado. |
| 16 dic 2026 | Sin cifrado extremo a extremo por ahora (Paso 11) | RLS impide el acceso de otros usuarios; se prioriza búsqueda en servidor, reset y export simple. Riesgo aceptado: Supabase técnicamente puede leer el contenido. Motivo, alcance y ruta de migración en «Cifrado extremo a extremo (Paso 11)». |
| 16 dic 2026 | Fechas `entry_date` + `created_at` | `entry_date` es el día local elegido (una entrada de las 23:30 no cae al día siguiente); `created_at` es auditoría. |
| 16 dic 2026 | Búsqueda con `ilike` en el MVP | Volumen de un journal personal; full-text en español solo si se vuelve lento. |
| 16 dic 2026 | Markdown como formato de guardado (confirmado en Paso 13) | Exporta limpio y no encierra el texto en HTML propietario. Se guarda el texto Markdown tal cual en `entries.content`; el render básico es seguro en React (sin `dangerouslySetInnerHTML`). |
| 16 dic 2026 | Journal solo para ella | Registro público desactivado; cuenta única creada manualmente desde el panel de Supabase. Nadie más puede registrarse aunque encuentre la URL. |
| 16 dic 2026 | Dirección visual «cálido de cuaderno» | Papel crema, tinta marrón y acento terracota; Fraunces para títulos e Inter para cuerpo; sensación íntima y tranquila. Detalle en «Dirección visual». |
| 16 dic 2026 | Repo público `Droweh/journalcrisma` con GitHub Actions | Pages gratuito exige repo público; el repo solo contiene código y configuración, nunca claves ni datos reales. Ruta base `/journalcrisma/`. |
| 16 dic 2026 | Proyecto Supabase `ejljkeqdevczmpabedlp` con clave pública `publishable` | Auth por correo/contraseña, PostgreSQL y Storage con RLS sin backend propio. La clave pública se inyecta en build; las secretas (`service_role`/`sb_secret_…`) nunca entran al repo. |
| 16 dic 2026 | RLS por dueño y bucket privado `attachments` (Paso 9) | Solo `authenticated` con `(select auth.uid()) = owner_id` accede a filas y archivos propios; sin acceso anónimo ni URLs públicas. |
| 16 dic 2026 | Sesión persistente y logout local con limpieza total (Paso 10) | `persistSession` y `autoRefreshToken` activos; `signOut({ scope: 'local' })` cierra aunque falle la red y se limpian sesión, estado y claves/cachés `journalcrisma` antes de volver al login. |
| 16 dic 2026 | Mapa de pantallas y rutas hash (Paso 12) | Una pantalla pública (login) y seis protegidas (inicio, editor, vista, calendario, búsqueda, ajustes); rutas y flujo en «Mapa de pantallas (Paso 12)». |
| 16 dic 2026 | `react-router-dom` para `HashRouter` (Paso 13) | Dependencia añadida para cumplir la decisión de enrutado por hash; solo se usan `HashRouter`, `Routes`, `Route`, `Navigate`, `Outlet`, `NavLink` y hooks de navegación. |
| 16 dic 2026 | Filtros de búsqueda en la URL y ánimo en `entries.mood` (Paso 14) | Recargar o volver restaura texto, etiqueta y ánimo sin estado global; el catálogo de ánimo se valida en la app sin tabla aparte, como preveía el esquema. |
| 16 dic 2026 | Adjuntos comprimidos a JPEG, bucket privado y URLs firmadas de 15 min (Paso 15) | Se redimensiona a 1600 px y se recomprime en el navegador (límite de entrada 20 MB, salida 5 MiB, máximo 10 fotos por entrada) para ahorrar espacio y subir rápido; nunca hay URLs públicas y la tabla `attachments` replica la RLS por dueño. |
| 16 dic 2026 | Exportación en Markdown y JSON, cronológica y sin binarios de fotos (Paso 16) | Markdown legible con el texto sin transformar y JSON versionado con todos los campos útiles permiten llevarse los datos sin lock-in; las fotos solo aportan metadatos porque incrustar imágenes o URLs firmadas caducables no sirve como respaldo duradero. Se pagina la lectura para superar el límite de filas de PostgREST. |
| 16 dic 2026 | Tokens CSS, tema `system`/`light`/`dark` y componentes base (Paso 17) | Centraliza color, tipografía, espaciado y radios en variables CSS con paleta clara y oscura verificada AA (acento claro ajustado a `#A64B33` y `--on-accent` para texto sobre acento); la preferencia vive en `journalcrisma:theme` (sin clave si es `system`), se aplica antes de pintar con `data-theme` y se limpia al cerrar sesión; `Button`, `Field`, `Card` y `Modal` unifican la interfaz y las confirmaciones accesibles. |
| 16 dic 2026 | Responsive móvil primero con CSS adaptable (Paso 18) | Sin dependencias ni componentes nuevos: los estilos parten de pantalla pequeña (relleno de 16 px, controles táctiles ≥44 px, navegación inferior fija, modales en hoja inferior, rejillas y filtros apilados) y se amplían con `@media` desde 480 y 640 px; se reserva hueco para la navegación fija y se evita el inflado de texto en iOS. |
| 16 dic 2026 | Pulido visual, movimiento reducible y tamaño de letra ajustable (Paso 19) | Transiciones y animaciones solo bajo `prefers-reduced-motion: no-preference`; estados vacíos con `EmptyState` y mensajes cercanos; escalado tipográfico en Ajustes (Normal/Grande/Muy grande) con `data-font-size` pre-aplicado y clave `journalcrisma:font-size` limpiada al cerrar sesión; enlace «Saltar al contenido», foco visible y contraste AA revalidado en ambos temas. |
| 16 dic 2026 | Línea base iOS/iPadOS 16.4+ (Safari 16.4+) y Android Chrome 111+ con build fijado (Paso 20) | iOS 16.4 coincide con la línea base amplia de Vite 8, cubre con margen todas las funciones modernas usadas (la más reciente exige Safari 15.4) y habilita el push opcional en apps instaladas (Paso 27); fijar `build.target` en `vite.config.ts` evita que una actualización de Vite mueva el objetivo. Modelo y versión del iPhone real pendientes de confirmar. |
| 17 dic 2026 | Viewport dinámico, zonas seguras y teclado virtual para Safari (Paso 21) | `viewport-fit=cover`, `interactive-widget=resizes-content` y `100dvh` adaptan la altura a las barras de Safari sin desactivar el zoom; `env(safe-area-inset-*)` respeta notch y barra inferior; `useKeepActiveFieldVisible` usa `visualViewport` para mantener visible el campo activo con el teclado abierto y el textarea del editor se limita en `dvh`; campos ≥16 px evitan el zoom involuntario; `touch-action: manipulation` y hover solo en `(hover: hover)` evitan gestos y estados táctiles atascados. |
| 17 dic 2026 | Manifiesto standalone, íconos PNG y splash inline (Paso 22) | `public/manifest.webmanifest` declara «Journal privado» / «Journal», colores de papel claro `#F6F0E4`, `display: standalone` y `id`/`start_url`/`scope` `/journalcrisma/`; los íconos 192, 512 y maskable más Apple touch 180 usan el motivo terracota con «J» del favicon; una capa `#boot-splash` con estilo inline en `index.html` cubre el arranque en claro/oscuro y se retira al montar React, evitando el destello blanco. |
| 17 dic 2026 | Comportamiento standalone sin rebote ni recarga gestual (Paso 23) | La navegación vive en la interfaz (navegación inferior, cabecera y botón «Volver» en vista/editor/nueva con retorno seguro al inicio); los enlaces internos usan rutas hash de React Router sin recargar la página; `overscroll-behavior: none` en `html` y `body` quita el rebote elástico y el gesto de recargar; la barra de estado acompaña al tema (`default`/`black-translucent` y `theme-color`) antes de pintar y al cambiarlo. |
| 17 dic 2026 | Sesión persistente en la app instalada con contraseña (Paso 24) | En iOS la app instalada tiene almacenamiento propio (no hereda la sesión de Safari): ella instala primero el acceso directo e inicia sesión dentro de la app. Sin enlace mágico, OTP ni Google. Access token de 1 h con refresco automático mediante refresh token rotativo en `localStorage`; la sesión sobrevive a cerrar y reabrir la app y solo se pierde al cerrar sesión o si Supabase rechaza el refresh (aviso «Tu sesión venció.» y retorno a la ruta pedida tras entrar). |
| 17 dic 2026 | Service worker versionado sin conexión y borradores sincronizados (Paso 25) | `public/sw.js` se rellena en el build con una versión hash de todo `dist` y precarga solo recursos propios bajo `/journalcrisma/`; navegación red-primero con respaldo de `index.html` cacheado y estáticos caché-primero, sin tocar Supabase ni Google Fonts. Un worker nuevo queda en espera con el aviso «Hay una versión nueva de Journal.» / «Actualizar» o se activa solo al reabrir; al activar borra la caché vieja. Los borradores locales se sincronizan al abrir la app, al volver la conexión y al pasar a primer plano (sin Background Sync, que Safari no soporta), sin duplicar entradas; la base de datos es la fuente de verdad. `useAuth` restaura la sesión guardada sin red al instante y pide almacenamiento persistente; las apps en pantalla de inicio están exentas de la limpieza de Safari por inactividad. |

## Autenticación (Paso 7)

- **Método:** correo + contraseña larga escrita dentro de la app. Mínimo 12 caracteres; se recomienda una frase de paso guardada en un gestor de contraseñas. La contraseña no se guarda en el repo ni se escribe en logs.
- **Sin enlace mágico:** en iOS abre Safari en lugar de la app instalada y la sesión queda en el contexto equivocado (riesgo R-04).
- **Sin Google ni código de un solo uso en el MVP:** hay una sola cuenta y no aportan una ventaja que justifique configuración y dependencias extra.
- **Sin 2FA en el MVP:** valorada y aplazada. Supabase soporta TOTP y puede añadirse después sin cambiar el esquema; mientras tanto, la contraseña larga y RLS son la barrera.
- **Cuenta:** registro público desactivado; la cuenta se crea a mano desde el panel (Paso 31). El restablecimiento por correo funcionará cuando el SMTP propio esté configurado.
- **Sesión y rutas protegidas (Paso 10):**
  - `src/lib/supabase.ts` usa `persistSession: true`, `autoRefreshToken: true` y `detectSessionInUrl: false` (sin enlaces mágicos ni OAuth; el hash queda libre para `HashRouter`).
  - `src/features/auth/useAuth.ts` expone `status` (`checking`/`authenticated`/`unauthenticated`), `session`, aviso de expiración, `signIn` y `signOut`. Escucha `onAuthStateChange`: cuando una sesión activa se pierde o vence emite `SIGNED_OUT` y se muestra el login con «Tu sesión venció».
  - `signIn` usa `signInWithPassword` con correo normalizado y mensajes genéricos («Correo o contraseña incorrectos») sin registrar credenciales ni datos.
  - Sin conexión, si hay una sesión guardada en `sb-…-auth-token`, `useAuth` entra directo en la cáscara autenticada sin esperar los reintentos de renovación de auth-js (al instante con `navigator.onLine === false`, a los 5 s como respaldo o si `getSession()` falla por red); al volver la conexión renueva el token y emite `SESSION_REFRESHED_EVENT` para reintentar cargas y guardados (detalle en «Service worker y funcionamiento sin conexión (Paso 25)»).
  - `signOut({ scope: 'local' })` limpia primero `localStorage`/`sessionStorage` (claves con prefijo `journalcrisma:` y token `sb-…-auth-token`) y Cache Storage con prefijo `journalcrisma`, pasa la interfaz al login al instante y luego elimina la sesión de Supabase; funciona aunque falle la red y sin conexión con token vencido. Mientras se cierra sesión se ignoran eventos tardíos de auth para no reautenticar.
  - `src/App.tsx` monta `HashRouter`; `src/app/AppRoutes.tsx` aplica la guardia de sesión: sin sesión, cualquier ruta protegida redirige a `#/login` guardando el destino (incluida la query), y con sesión `#/login` vuelve a ese destino o a `#/`. La ruta de login queda fuera del layout protegido (sin cabecera ni navegación). El cierre de sesión vive en Ajustes y mantiene la limpieza de `useAuth`.
  - **Verificación (16 dic 2026):** 21/21 comprobaciones en Chromium móvil (390×844) contra el build de producción: login sin sesión, error genérico, login correcto, persistencia al recargar, cierre de sesión borrando token de Supabase y datos locales/cachés de prueba, recarga posterior sin sesión, y revocación/expiración de sesión con redirección al login y aviso. Cuenta temporal creada por SQL administrativo y eliminada al terminar (0 usuarios/sesiones).

## Editor de entradas (Paso 13)

- **Formato confirmado:** Markdown guardado tal cual en `entries.content`. Sintaxis básica soportada en el editor y la vista previa: negrita `**texto**`, listas con `- ` o `* ` y citas con `> `. `MarkdownContent.tsx` convierte bloques y negrita en elementos React seguros (sin HTML crudo ni `dangerouslySetInnerHTML`); el texto plano y los saltos de línea se conservan. La exportación del Paso 16 leerá el Markdown sin transformación.
- **Rutas y guardia:** `src/app/AppRoutes.tsx` monta `HashRouter` con `/login` pública y el layout protegido (`ProtectedLayout`) para las rutas del mapa del Paso 12. Al no haber sesión, redirige a `/login` guardando el destino pedido; tras entrar vuelve a ese destino o a `/`, y las rutas desconocidas caen en `/`.
- **Pantalla de editor (`EntryEditorPage.tsx`):**
  - Campos: fecha local `entry_date` (por defecto hoy; `?fecha=YYYY-MM-DD` si viene del calendario), título opcional, ánimo (catálogo de seis en `moods.ts`), etiquetas y contenido Markdown. La fecha vacía o inválida no se envía y muestra «Elige una fecha válida».
  - Barra de formato con botones «Negrita», «Lista» y «Cita» que insertan o quitan las marcas Markdown sobre la selección/línea actual y restauran el foco; botón «Vista previa» que alterna entre escribir y el render de solo lectura.
  - Autoguardado con retraso de 700 ms y guardado secuencial (una petición a la vez, con revisión de cambios para no pisar ediciones hechas mientras se guarda). El primer guardado con título o texto crea la fila con `owner_id = auth.uid()` por defecto y sustituye la ruta por `#/entrada/:id/editar` para que recargar no duplique. Los cambios guardados se escriben con `update` filtrado por `id` y protegido por RLS.
  - Indicador siempre visible (`aria-live="polite"`): «Borrador local» (entrada nueva aún vacía), «Guardando…», «Guardado» o «No se pudo guardar» con mensaje y botón «Reintentar». Los errores son genéricos y nunca incluyen contenido ni tokens.
  - **Borradores locales (`drafts.ts`):** cada cambio escribe de inmediato `journalcrisma:draft:new` o `journalcrisma:draft:<id>` en `localStorage` (prefijo limpiado por el logout del Paso 10). Si falla la red o se sale antes del autoguardado, al reabrir la entrada se restaura el borrador, se marca «Guardando…» y se autoguarda; al confirmarse el guardado se elimina el borrador. Si el navegador bloquea `localStorage`, el autoguardado en servidor sigue funcionando.
  - Estados de carga: «Cargando entrada…», «Entrada no encontrada.» (si RLS no devuelve fila) y error de carga con «Reintentar». «Volver» usa el historial interno cuando existe y, si no, vuelve a `/`.
- **Inicio provisional (`TimelinePage.tsx`):** en el Paso 13 listaba las entradas y abría el editor; en el Paso 14 pasa a ser la línea de tiempo definitiva descrita en «Lectura y navegación (Paso 14)».
- **Verificación (16 dic 2026):** 38/38 comprobaciones en Chromium móvil (390×844) contra el build de producción y Supabase real: ruta protegida sin sesión con retorno a `/nueva` tras entrar, fecha local por defecto, barra de negrita insertando `**…**`, vista previa con negrita/lista/cita, creación autoguardada con cambio de ruta, persistencia al recargar, edición, estado «Guardando…», fallo sin conexión con borrador local y recuperación al reabrir, salida temprana de entrada nueva sin perder texto, entrada inexistente, cierre de sesión limpiando claves, sesión vencida con aviso y retorno a la ruta pedida, sin desbordes horizontales y sin contraseña ni contenido en consola. Cuenta temporal eliminada al terminar; 0 usuarios, 0 filas y 0 objetos.

## Lectura y navegación (Paso 14)

- **Datos (`entriesApi.ts`):** `getEntry` devuelve la entrada con sus etiquetas; `listEntries` lista todas con ánimo y etiquetas; `saveEntry` crea o actualiza la entrada y sincroniza `entry_tags` (reutiliza etiquetas existentes del dueño sin distinguir mayúsculas, inserta las nuevas y quita las desmarcadas). Si la entrada se guarda pero fallan las etiquetas, devuelve `partialId`: el editor mueve el borrador a esa entrada y sigue editándola para no duplicarla. `deleteEntry` borra por `id` (RLS limita al dueño; `entry_tags` cae por FK). `listTags`, `searchEntries` y `listEntriesForMonth` alimentan búsqueda y calendario. Los identificadores se validan como UUID antes de consultar: un id inválido en la vista se trata como «no encontrada» y una etiqueta inválida en la búsqueda devuelve vacío sin error.
- **Ánimos (`moods.ts`):** catálogo fijo de seis claves estables con etiqueta en español: `calm` Calma, `happy` Alegría, `grateful` Gratitud, `sad` Tristeza, `anxious` Ansiedad, `tired` Cansancio. Se guarda la clave en `entries.mood` (o `null`); la app normaliza valores desconocidos a `null`.
- **Inicio / línea de tiempo (`TimelinePage.tsx`, `EntryCard.tsx`):** lista cronológica (`entry_date` desc, `created_at` desc) con fecha en español, título o «Sin título», extracto y, si existen, ánimo y etiquetas. Cada tarjeta abre `#/entrada/:id`. Estados de carga, vacío con enlace a «Escribir la primera», error con reintento.
- **Vista de entrada (`EntryViewPage.tsx`):** muestra fecha larga con día de la semana, título, Markdown renderizado con `MarkdownContent` (seguro, sin HTML crudo), ánimo y etiquetas. Acciones «Editar» (`#/entrada/:id/editar`), «Borrar» con confirmación en `Modal` (cancelar o confirmar; al confirmar borra, elimina el borrador local de esa entrada y vuelve a `#/`) y «Volver». Estados de carga, error con reintento y «Entrada no encontrada.» con enlace a `#/`. Oculta la navegación inferior.
- **Editor ampliado (`EntryEditorPage.tsx`):** select de ánimo y etiquetas como chips con campo + botón «Añadir» (validación de 40 caracteres, sin duplicados por mayúsculas, quitar con botón). Los borradores locales `journalcrisma:draft:*` guardan también ánimo y etiquetas; al comparar con el servidor las etiquetas se comparan sin orden ni mayúsculas. Las validaciones de fecha, ánimo y etiquetas se repiten en `saveEntry` como límite de confianza.
- **Calendario (`CalendarPage.tsx`):** `#/calendario?mes=YYYY-MM&dia=YYYY-MM-DD`. Muestra el mes de `?mes=` o el actual; cuadrícula de lunes a domingo con botón por día, punto en días con entradas y recuento en el `aria-label`; día seleccionado por `?dia=` o hoy si el mes es el actual. Navegación de mes anterior/siguiente (limpia `dia`) e «Ir a hoy». Panel del día elegido con sus entradas (enlace a la vista) y «Escribir este día» (`#/nueva?fecha=YYYY-MM-DD`), o «No hay entradas este día.». Estados de carga, error con reintento y vacío.
- **Búsqueda (`SearchPage.tsx`):** `#/buscar?q=...&etiqueta=<uuid>&animo=<clave>`. El texto busca en `title` y `content` con `ilike` (se limpian caracteres de control y reservados de PostgREST antes de construir el filtro `or`); la etiqueta filtra por `entry_tags` y el ánimo por `entries.mood`. Los parámetros de la URL alimentan la consulta y se actualizan con `replace` (sin pasos extra en el historial) para que volver desde una entrada o recargar restaure texto y filtros. Debounce de 250 ms, contador de resultados, estado sin resultados con «Limpiar filtros», y errores de búsqueda o de etiquetas con reintento. Un ánimo desconocido en la URL se ignora.
- **Ajustes (`SettingsPage.tsx`):** correo de la sesión, apariencia (tema `system`/`light`/`dark` desde el Paso 17), exportación (Paso 16) y «Cerrar sesión» (reutiliza el cierre con limpieza de `useAuth`); instalación y recordatorios llegan en los Pasos 26–27.
- **Layout y navegación:** cabecera con marca y «Nueva entrada»; navegación inferior fija con Inicio, Calendario, Buscar y Ajustes (`NavLink`, activo en acento, áreas táctiles de al menos 44 px) y relleno inferior para no tapar contenido; se oculta en `/nueva` y `/entrada/*`.
- **Verificación (16 dic 2026):** 98/98 comprobaciones en Chromium móvil (390×844) contra el build de producción y Supabase real: guardia conservando query, creación/recarga con ánimo y etiquetas (sin duplicados), edición sin conexión con borrador que incluye ánimo y etiquetas y recuperación al reeditar, borrado con confirmación/cancelación y limpieza de borrador local, entrada inexistente e id inválido, orden de la línea de tiempo y metadatos, vista con Markdown y acciones, ida y vuelta desde el editor, calendario con días marcados/navegación de meses/día vacío/«Escribir este día»/«Ir a hoy», búsqueda por título y contenido sin distinguir mayúsculas, filtros combinados y restaurados desde la URL, caracteres especiales y parámetro inválido, errores y reintentos sin conexión en inicio, calendario, búsqueda y vista, ajustes y cierre de sesión, sin desbordes horizontales ni contenido/contraseña en consola. Cuenta temporal eliminada al terminar; 0 usuarios, 0 filas y 0 objetos.

## Adjuntos (Paso 15)

- **Compresión (`src/features/attachments/compressImage.ts`):** antes de subir, la imagen se valida (solo JPG, PNG o WebP; máximo 20 MB de entrada), se decodifica en el navegador y se redibuja en un `<canvas>` con lado mayor máximo de 1600 px (sin ampliar imágenes pequeñas) y fondo blanco; se exporta como JPEG con calidad 0.82. Si el resultado supera 5 MiB se rechaza con aviso. Se permiten hasta 10 fotos por entrada. La compresión se hace en el dispositivo, así que el bucket recibe archivos ligeros y de tipo controlado.
- **Datos (`attachmentsApi.ts`):** `listEntryAttachments` lee las filas de la entrada; `uploadAttachment` toma el `user.id` de la sesión, sube el blob al bucket privado `attachments` en `<owner_id>/<entry_id>/<uuid>.jpg` y luego inserta la fila en `public.attachments` (si falla la inserción intenta borrar el objeto recién subido); `getAttachmentUrls` firma todas las rutas con `createSignedUrls(paths, 900)` (15 minutos); `deleteAttachment` borra primero el objeto del bucket y luego la fila; `removeEntryAttachmentObjects` borra todos los objetos de la entrada antes de borrar la fila en `entries` (las filas de `attachments` caen en cascada). Los errores son genéricos y nunca incluyen rutas ni contenido en logs.
- **Editor (`AttachmentManager.tsx`):** aparece tras el primer guardado (en `#/nueva` se indica que las fotos se pueden añadir cuando la entrada se guarde). Carga las fotos existentes con su miniatura firmada; permite seleccionar varias, muestra «Comprimiendo y subiendo fotos…» y errores por archivo (tipo no permitido, más de 20 MB, imagen ilegible, fallo de red), y quitar cada foto con confirmación en `Modal` («¿Quitar esta foto?»). Estados de carga, error con «Reintentar» y límite alcanzado.
- **Vista (`AttachmentGallery.tsx` y `EntryViewPage.tsx`):** la vista carga entrada y adjuntos en paralelo, firma las URLs y muestra la galería de fotos enlazadas a su URL firmada temporal (se abren en otra pestaña). La confirmación de borrado avisa de que se eliminarán también las fotos. Nunca se usa `getPublicUrl`.
- **URLs firmadas y caché:** el token de cada URL firmada caduca a los 15 minutos. Supabase puede servir desde su caché una respuesta ya solicitada para una URL firmada aunque el objeto se haya borrado; el objeto desaparece de Storage (una firma nueva devuelve 404) y la URL deja de servir al caducar el token.
- **Verificación (16 dic 2026):** 51/51 comprobaciones en Chromium móvil (390×844) contra el build de producción y Supabase real: crear entrada, error al cargar fotos con reintento, subida múltiple de dos imágenes (PNG 2200×1650 → JPEG 1600×1200 con menos peso; PNG 600×400 sin ampliar), dos filas y dos objetos en la ruta `dueño/entrada/uuid.jpg`, rechazo de archivo no imagen, de más de 20 MB y de imagen corrupta, fallo de subida sin conexión con reintento, quitar foto con confirmación/cancelación y borrado efectivo del objeto (firma posterior 404), recarga del editor conservando fotos, galería en la vista con URLs firmadas de 15 min que descargan la imagen, URL pública inexistente, adjuntos ilegibles sin sesión, error y reintento de la vista, aislamiento con una segunda cuenta (no ve filas ni la entrada, no puede firmar, subir a la carpeta ajena, borrar la fila ajena ni insertar en la entrada ajena), borrado de la entrada con aviso de fotos, filas en cascada, bucket vacío y firma posterior fallida, sin desbordes horizontales ni contenido/contraseña en consola. Cuentas temporales eliminadas al terminar; 0 usuarios, 0 filas y 0 objetos.

## Exportación (Paso 16)

- **Datos (`src/features/export/exportApi.ts`):** `fetchJournalExport` lanza en paralelo cuatro lecturas propias (`entries`, `tags`, `entry_tags` y `attachments`) con RLS y las recorre por páginas de 500 filas con `.range()` para superar el límite de filas de PostgREST sin perder entradas. Ordena las entradas cronológicamente (`entry_date`, `created_at`, `id` ascendentes), las etiquetas por nombre en español y agrupa los adjuntos por entrada. Si cualquiera de las cuatro lecturas falla, devuelve error y no se genera una exportación incompleta. Solo incluye campos útiles del dueño: nunca `owner_id`, `storage_path` ni URLs firmadas.
- **Markdown (`exportFormat.ts` → `buildMarkdownExport`):** archivo de texto con cabecera `# Journal privado`, fecha de exportación y número de entradas; cada entrada lleva separador `---`, fecha legible como `##`, título como `###` solo si existe, lista de metadatos (ánimo con etiqueta en español, etiquetas y recuento de fotos con la nota de que no se incluyen) y el contenido Markdown tal cual, sin transformarlo. Orden cronológico de más antigua a más reciente.
- **JSON (`buildJsonExport`):** objeto con `format: "journalcrisma-export"`, `version: 1`, `exported_at` ISO y `entries`; cada entrada incluye `id`, `entry_date`, `title`, `content`, `mood` (clave o `null`), `mood_label`, `tags`, `created_at`, `updated_at` y `attachments` con `id`, `mime_type`, `size_bytes`, `width`, `height` y `created_at`. Las fotos se exportan como metadatos, no como archivos.
- **Interfaz (`SettingsPage.tsx`):** sección «Exportar tu journal» con botones «Descargar Markdown» y «Descargar JSON». Mientras lee muestra «Preparando…» y deshabilita ambos botones; si falla muestra un error genérico con reintento y no dispara ninguna descarga; si va bien descarga `journal-YYYY-MM-DD.md` o `.json` (Blob + enlace temporal) y avisa con el número de entradas. La interfaz indica que las imágenes no se incluyen en la descarga.
- **Verificación (16 dic 2026):** 48/48 comprobaciones en Chromium móvil (390×844) contra el build de producción y Supabase real: tres cuentas temporales (A con 1005 entradas —1002 de relleno para probar la paginación—, ánimos, etiquetas, Markdown con `<script>` y una foto; B con una entrada propia; C vacía), descarga real de Markdown y JSON comprobando nombres, cabecera, recuento, orden cronológico, texto sin transformar, etiquetas ordenadas, recuento de fotos, campos y metadatos en JSON, ausencia de `owner_id`/rutas internas/URLs, presencia de todas las páginas y exclusión de datos de B; exportación vacía de C; estado «Preparando…» y botones deshabilitados con retardo simulado; error al fallar `entries` o `attachments` sin descarga parcial y reintento correcto; cierre de sesión; sin desbordes horizontales, sin ejecución del contenido exportado, sin contenido/contraseñas en consola y sin errores de página. Cuentas temporales eliminadas al terminar; 0 usuarios, 0 filas y 0 objetos.

## Sistema de diseño (Paso 17)

- **Tokens (`src/styles/tokens.css`):** importados al inicio de `src/index.css`, definen tipografía (`--font-display` Fraunces, `--font-body` Inter, pesos, tamaños e interlineados), espaciado (`--space-1` a `--space-8`), radios (`--radius-sm` a `--radius-xl` y `--radius-pill`), sombras (`--shadow-soft`, `--shadow-modal`), anchos (`--page-width`, `--editor-width`, `--view-width`), objetivo táctil (`--tap-target: 44px`) y colores. El tema claro vive en `:root`; el oscuro en `:root[data-theme='dark']` (también fija `color-scheme`). Se conservan los nombres previos (`--paper`, `--paper-raised`, `--ink`, `--ink-muted`, `--accent`, `--line`, `--error`, `--success`) y se añaden `--on-accent`, `--line-strong` y `--overlay`.
- **Contraste AA:** la paleta inicial se ajustó en el Paso 17: acento claro `#B4553A` → `#A64B33` (5.03:1 sobre papel y 5.71:1 con texto blanco), `--on-accent` oscuro `#1e1a16` sobre `#d97a5b` (5.67:1) y bordes de campos `--line-strong` (`#96826a` claro / `#7d6b59` oscuro, ≥3:1). Texto, texto atenuado, acento, error y éxito cumplen 4.5:1 en ambos temas.
- **Tipografía:** Fraunces (peso 600) para títulos y fechas destacadas; Inter (400 y 600) para cuerpo e interfaz, cargadas desde Google Fonts en `index.html` con `preconnect` y `display=swap`, con alternativas del sistema; campos y controles a 16 px como mínimo.
- **Tema claro/oscuro (`src/lib/theme.ts`, `src/features/settings/useTheme.ts`):** preferencia `system` (por defecto, sigue `prefers-color-scheme` en vivo), `light` o `dark`; se guarda en `localStorage` con la clave `journalcrisma:theme` solo si no es `system`. El script en línea de `index.html` la aplica como `data-theme` en `<html>` y actualiza `meta[name="theme-color"]` antes de pintar para evitar destellos; `main.tsx` la reaplica al arrancar, Ajustes ofrece el selector «Tema» y el cierre de sesión la borra y vuelve al tema del sistema.
- **Componentes base (`src/components/`):** `Button` y `ButtonLink` (variantes `primary`, `secondary`, `danger`, `quiet` y tamaño `compact`), `Field` (etiqueta, control y ayuda opcional), `Card` (polimórfica `div`/`section`/`article`/`li` con clase `card`) y `Modal` (portal a `body`, `role="dialog"`, `aria-modal`, `aria-labelledby`, foco inicial en el primer control, trampa de `Tab`, cierre con Escape o pulsando el fondo, bloqueo del scroll, estado `busy` que impide cerrar y restauración del foco al cerrar). Las confirmaciones de borrar entrada y quitar foto usan `Modal` con la acción segura enfocada primero.
- **Estilos (`src/App.css`, `src/index.css`):** las pantallas y componentes usan las variables y clases base; estilos de modal Responsive en móvil (hoja inferior) y centrado desde 640 px.
- **Verificación (16 dic 2026):** 97/97 comprobaciones en Chromium móvil (390×844) y escritorio (1280×900) contra el build de producción y Supabase real: contraste AA de todos los pares en claro y oscuro, carga de Fraunces/Inter, conmutación system/light/dark, persistencia al recargar, seguimiento en vivo de `prefers-color-scheme`, limpieza al cerrar sesión, estilos de botones, campos, tarjetas y calendario, foco inicial, trampa de Tab, Escape, fondo, bloqueo de scroll, estado ocupado y restauración de foco de los modales, borrado de entrada y quitar foto desde el modal, regresiones de login, editor, inicio, vista, calendario, búsqueda, Ajustes y exportación, sin desbordes horizontales, sin errores de página ni contenido/contraseñas en consola. Cuenta temporal y datos de prueba eliminados; bucket vacío.

## Responsive (Paso 18)

- **Base móvil primero (`src/App.css`, `src/index.css`):** los estilos base son para pantalla pequeña y se amplían con `@media (min-width: 480px)` y `@media (min-width: 640px)`; `html { -webkit-text-size-adjust: 100%; text-size-adjust: 100% }` evita el inflado automático de texto en iOS. Sin cambios de JSX, componentes ni dependencias.
- **Página y cabecera:** `.page` usa relleno lateral de 16 px y superior de 20 px en móvil; desde 640 px pasa a 24 px laterales y 2rem superiores; los anchos máximos siguen siendo 640 px (inicio, calendario, búsqueda, Ajustes), 704 px (vista de entrada) y 768 px (editor), centrados. La cabecera tiene 16 px laterales en móvil y se alinea con el contenido de 640 px desde 640 px mediante `padding-inline: max(24px, calc((100% - 640px) / 2 + 24px))`; marca y «Nueva entrada» caben en una fila desde 320 px (separación mínima de 8 px, ambos con altura ≥44 px) y la marca enlaza al inicio. En las pantallas de foco (vista y editor) la cabecera queda centrada dentro del contenido.
- **Navegación inferior:** fija abajo con 4 enlaces de 52 px de alto y relleno lateral alineado con la página (16 px móvil / 24 px desde 640 px); `.app-content` reserva `calc(4.75rem + env(safe-area-inset-bottom))` para que el final del contenido no quede tapado. Se oculta en editor y vista de entrada.
- **Controles táctiles y campos:** botones y controles de formulario mantienen `min-height: 44px` y texto de 16 px como mínimo; `.tag-remove` amplía su zona pulsable a 44 px con un pseudo-elemento invisible; `.field-date` y `.field-mood` usan `max-width: min(..., 100%)`; `.tag-input-row input` y `.calendar-day` llevan `min-width: 0` para encogerse en pantallas estrechas; `.editor-topbar` permite salto de línea.
- **Textos y tarjetas:** `.lead` usa `overflow-wrap: anywhere` para que un correo largo no desborde a 320 px; `.empty-state` reduce relleno a 20 px en móvil; `.entry-view-page .entry-article` y `.settings-section` usan 16 px de relleno en móvil y 20 px desde 640 px; `.settings-section .field` se limita a `min(18rem, 100%)`.
- **Modales:** en móvil se anclan abajo a ancho completo (con 16 px de margen) y sus botones se reparten el ancho (`flex: 1 1 140px`); desde 640 px quedan centrados y los botones vuelven a su tamaño natural.
- **Calendario:** `.calendar-cell` usa `min-height: clamp(46px, 12vw, 64px)`; la separación de la rejilla es de 3,2 px en móvil y 5,6 px desde 640 px; `.calendar-heading` admite encogerse y `.calendar-title` parte palabras largas.
- **Búsqueda:** `.filter-row` pasa de una columna en móvil a dos columnas desde 480 px.
- **Fotos:** las listas de fotos del editor y de la galería usan 2 columnas en móvil y rejilla `auto-fill` (mínimo 130 px / 150 px) desde 640 px; las miniaturas llenan su celda.
- **Ajustes:** `.settings-actions` apila «Descargar Markdown» y «Descargar JSON» a ancho completo en móvil y los coloca en fila envuelta desde 480 px.
- **Verificación (16 dic 2026):** 261/261 comprobaciones en Chromium contra el build de producción y Supabase real en 320×568, 360×640, 390×844 (flujo móvil completo: login, inicio, editor con subida de dos fotos, vista, modal de borrar y borrado real, calendario, búsqueda, Ajustes y cierre de sesión), 768×1024, 1280×900 y 844×390 (auditoría de las seis pantallas): sin desbordes horizontales, página centrada con su ancho máximo, cabecera alineada o centrada, todos los controles visibles con altura ≥44 px, navegación inferior fija y táctil con hueco reservado, rejillas de fotos y filtros adaptables, acciones de exportación apiladas o en fila según ancho, modal en hoja inferior (móvil) y centrado (escritorio), calendario táctil, correo largo sin desbordar a 320 px, sin errores de página ni datos sensibles en consola. Cuenta temporal y datos de prueba eliminados; bucket vacío.

## Compatibilidad (Paso 20)

- **Línea base:** iOS 16.4+ / Safari 16.4+ para el iPhone (principal, PWA instalada), iPadOS 16.4+ / Safari 16.4+ para iPad (secundario), Android Chrome 111+ (secundario) y Chromium actual en escritorio para desarrollo y pruebas automatizadas. iOS 16.4 es la línea base «Baseline Widely Available» que usa Vite 8, cubre con margen todas las funciones modernas del código (la más reciente exige Safari 15.4) y habilita las notificaciones push en apps instaladas si se decide hacer el Paso 27.
- **Build (`vite.config.ts`):** `build.target` fijado explícitamente a `['chrome111', 'edge111', 'firefox114', 'safari16.4']` para que Oxc transpile la sintaxis a lo que entienden Safari 16.4 y Chrome 111 aunque cambie el valor por defecto de Vite; Vite no añade polyfills de APIs, así que las APIs usadas deben existir en el objetivo. `tsconfig.app.json` (`target: es2023`, `noEmit`) solo comprueba tipos; la sintaxis publicada la decide `build.target`.
- **Matriz de funciones modernas** (revisadas contra tablas de compatibilidad; todas por debajo del objetivo):

| Función | Uso en el proyecto | Safari / iOS mínimo | Chrome mínimo | Notas |
|---|---|---|---|---|
| Variables CSS (`--*`, `var()`) | Tokens de `src/styles/tokens.css` | Safari 9.1 / iOS 9.3 | 49 | Sin alternativa necesaria. |
| `env(safe-area-inset-*)` | Rellenos de `.page`, modal, cabecera y navegación | Safari 11.2 / iOS 11.2 | 69 | En standalone de iOS, 11.3+. |
| `100dvh` | `.page-centered` y `.app-shell` | Safari 15.4 / iOS 15.4 | 108 | Altura visible real con barras de Safari. |
| `clamp()` | Títulos, `calendar-cell`, `calendar-grid` | Safari 13.1 / iOS 13.4 | 79 | — |
| `min()` / `max()` | Ancho de campos y `padding-inline` de cabecera | Safari 11.1 / iOS 11.3 | 79 | — |
| `gap` en flexbox | Todas las pilas y filas flex | Safari 14.1 / iOS 14.5 | 84 | — |
| CSS Grid | Calendario, rejillas de fotos, filtros | Safari 10.1 / iOS 10.3 | 57 | — |
| `aspect-ratio` | Miniaturas de fotos | Safari 15 / iOS 15 | 88 | — |
| `inset` | Fondos de modal, botón de archivo | Safari 14.1 / iOS 14.5 | 87 | — |
| `overflow-wrap: anywhere` | `.lead`, `.tag-chip`, navegación inferior | Safari 15.4 / iOS 15.4 | 80 | — |
| `:focus-visible` | Foco visible de controles | Safari 15.4 / iOS 15.4 | 86 | — |
| `prefers-color-scheme`, `prefers-reduced-motion`, `hover: hover` | Tema, animaciones y hover | Safari 12.1 / 10.1 / 9 (iOS 12.2 / 10.3 / 9) | 76 / 74 / 41 | — |
| `overscroll-behavior` | Rebote y pull-to-refresh en `html`/`body` | Safari 16 / iOS 16 | 63 | Paso 23. |
| `color-scheme` | Formularios nativos y scrollbar | Safari 13 / iOS 13 | 81 | — |
| `text-size-adjust` (con `-webkit-`) | `src/index.css` | iOS Safari 6+ (prefijado) | 54 | Evita el inflado de texto en iOS. |
| Animaciones y transiciones CSS | Entrada de página y modal, hover, botones | Safari 9 / iOS 9 | 43 | Desactivadas con `prefers-reduced-motion: reduce`. |
| Módulos ES (`type="module"`) | Salida de Vite | Safari 10.1 / iOS 10.3 | 61 | — |
| `fetch`, `Promise`, `async/await` | Cliente Supabase y API | Safari 10.1 / iOS 10.3 | 55 | — |
| `matchMedia().addEventListener('change')` | `useTheme` sigue el tema del sistema | Safari 14 / iOS 14 | 84 | — |
| `crypto.randomUUID()` | Ruta de adjuntos en Storage | Safari 15.4 / iOS 15.4 | 92 | Requiere contexto seguro (HTTPS o localhost). |
| `Intl.DateTimeFormat('es-ES', …)` | Fechas legibles en `dates.ts` | Safari 10 / iOS 10 | 24 | — |
| `localStorage` / `sessionStorage` | Sesión Supabase, tema, tamaño y borradores | Safari 4 / iOS 3.2 | 5 | Accesos protegidos con `try/catch`. |
| Cache Storage (`caches`) | Limpieza al cerrar sesión | Safari 11.1 / iOS 11.3 | 40 | Comprobado con `'caches' in window`. |
| `Blob` + `URL.createObjectURL` + `<a download>` | Exportación Markdown/JSON; vista previa de imagen | Safari 10.1 / iOS 13 | 14 | En iOS la descarga abre el diálogo de compartir/descargar. |
| `canvas.toBlob('image/jpeg', calidad)` | Compresión de fotos | Safari 11 / iOS 11 | 50 | — |
| `<input type="file">` con `accept` y `multiple`; `type="date"` | Fotos y fecha de entrada | Safari 10.1 / iOS 10.3 (fecha: iOS nativo) | 26 / 20 | Selector nativo en iOS. |

- **Dispositivos de prueba reales:**
  - **Disponible:** PC Windows con Chromium de Playwright (pruebas automatizadas de 320×568 a 1280×900, temas claro/oscuro y movimiento reducido). No equivale a WebKit/Safari real.
  - **Pendiente de confirmar (manual):** iPhone real de ella; anotar modelo y versión de iOS (requisito: iOS 16.4 o superior). Si tuviera una versión anterior, hay que decidir entre actualizar iOS o bajar la línea base (las funciones usadas llegan hasta Safari 15.4 salvo el push opcional de 16.4). Es el dispositivo clave para los Pasos 21–26 y los criterios de aceptación de la Fase 6.
  - **Pendiente de concretar (manual):** iPad real (iPadOS 16.4+) y Android real con Chrome 111+, si se dispone de ellos, para las pruebas secundarias.
- **Verificación (16 dic 2026):** `npm run build` y `npm run lint` sin errores con el objetivo fijado (solo queda el aviso ya conocido del chunk >500 kB); prueba de humo en Chromium contra el build de producción en 390×844: login «Tu rincón para escribir.» carga con 16 px de letra, sin desbordes horizontales ni errores de consola.

## Responsive Safari y teclado virtual (Paso 21)

- **Viewport y altura (`index.html`, `src/App.css`):** meta viewport con `width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content` y sin `maximum-scale` ni `user-scalable=no` (el zoom del usuario sigue disponible). `.page-centered` y `.app-shell` usan `min-height: 100vh` como respaldo y `100dvh` para la altura visible real con las barras de Safari.
- **Zonas seguras (`src/App.css`):** `env(safe-area-inset-*)` en `.page` (laterales y abajo), `.page-centered` (arriba), `.app-header` (arriba y laterales, con el máximo de 640 px en pantallas anchas), `.app-nav` (abajo) y `.app-nav-inner` (laterales), `.modal-backdrop` (los cuatro lados, con la hoja inferior a 640 px también respetando abajo), `.skip-link` (arriba e izquierda) y márgenes de página. El centrado vertical de login y estados de carga usa `margin-top/bottom: auto` en primer/último hijo en lugar de `justify-content: center`, para que en horizontal el contenido alto no se recorte arriba y siga siendo desplazable.
- **Teclado virtual (`src/lib/useKeepActiveFieldVisible.ts`, `src/App.css`):** hook global llamado una vez en `App.tsx`; escucha `focusin`, `resize` de ventana y `visualViewport.resize`, espera 300 ms a que se asiente el teclado y, si el campo activo (input, textarea o select) queda fuera del viewport visual con 16 px de margen, desplaza la página con `window.scrollBy`. El textarea del editor usa `height: clamp(8rem, 40dvh, 17rem)` con `min-height: 8rem` y, con poca altura (`@media (max-height: 480px)`), `clamp(7.5rem, 32dvh, 10rem)` para caber junto al teclado; el relleno inferior de `.app-content` reserva la navegación fija más la zona segura.
- **Zoom involuntario:** campos con `font-size: max(16px, var(--text-base))` y textarea del editor `max(16px, 1.0625rem)`, de modo que ningún control baja de 16 px aunque el tamaño de letra sea normal.
- **Táctil:** `touch-action: manipulation` en botones, enlaces, inputs, selects, textareas y selector de archivos; todas las reglas `:hover`, incluida la elevación de `.entry-card`, quedan dentro de `@media (prefers-reduced-motion: no-preference) and (hover: hover)`; `.tag-remove` conserva 44 px efectivos con `::after`; no hay manejadores táctiles propios que choquen con gestos del sistema. En el calendario las celdas miden ≥44 px desde 375 px de ancho (a 320 px quedan en torno a 38×46 px por la rejilla de 7 columnas, única excepción documentada).
- **Verificación (17 dic 2026):** 863/863 comprobaciones en Chromium contra el build de producción y Supabase real: login en 8 viewports × claro/oscuro; las 7 pantallas en 375×667, 667×375, 393×852, 852×393, 768×1024, 1024×768, 320×568 y 1280×900 × claro/oscuro, sin desbordes horizontales, controles dentro del viewport y ≥44 px, campos ≥16 px, última tarjeta por encima de la navegación fija, modales dentro del viewport, tap real de navegación, `tag-remove` con área efectiva de 44 px y «Muy grande» a 375 y 320 px sin desbordes; zonas seguras simuladas reescribiendo `env()` con notch y barra inferior (vertical 47/34 px, horizontal 44/21 px, iPad 24/20 px) comprobando login, cabecera, página, navegación y modal; teclado simulado encogiendo el viewport con textarea del editor y campo de login enfocados (ambos quedan visibles); reglas `:hover` solo dentro de `(hover: hover)` y `touch-action: manipulation` activo en táctil; sin errores de página ni de consola. Cuenta temporal y datos de prueba eliminados; bucket vacío. Pendiente manual: repetir en iPhone real (Safari/WebKit) cuando se confirme modelo y versión.

## Identidad de app (Paso 22)

- **Manifiesto (`public/manifest.webmanifest`):** `name` «Journal privado», `short_name` «Journal», `description` «Diario personal privado.», `lang` `es`, `dir` `ltr`, `display` `standalone`, `background_color` y `theme_color` `#F6F0E4`, e `id`, `start_url` y `scope` `/journalcrisma/` (coherentes con la ruta base de Pages; `start_url` queda dentro de `scope`). `index.html` lo enlaza como `/journalcrisma/manifest.webmanifest` en el build.
- **Íconos:** motivo del favicon (cuadrado terracota `#B4553A` con «J» serif crema `#FBF7EE`) rasterizado a PNG con Chromium: `public/icons/icon-192.png` (192×192, esquinas redondeadas, `purpose: any`), `public/icons/icon-512.png` (512×512, `any`), `public/icons/icon-maskable-512.png` (512×512, fondo completo, `purpose: maskable`) y `public/apple-touch-icon.png` (180×180, opaco, enlazado con `rel="apple-touch-icon"`). El favicon SVG existente se conserva.
- **Meta de iOS/instalación (`index.html`):** `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-title` «Journal» y `apple-mobile-web-app-status-bar-style` `default`; el `theme-color` sigue cambiando con el tema claro/oscuro desde el script previo a pintar.
- **Pantalla de arranque:** `<style>` inline en el `<head>` pinta `html` con `#F6F0E4` o `#1E1A16` según `data-theme` antes de cargar CSS/JS; `#boot-splash` es una capa fija con el ícono de 192 px y «Journal privado» (`role="status"`, `aria-label="Cargando Journal privado"`) que se retira en un `useEffect` de `App.tsx` cuando React ya montó la interfaz. Sin transición ni dependencias nuevas.
- **Verificación (17 dic 2026):** 65/65 comprobaciones en Chromium contra el build de producción: manifiesto servido y parseado por Chromium (`Page.getAppManifest`) sin errores con nombre, nombre corto, `start_url`, `scope` e `id` correctos; `start_url` responde 200 y cae dentro de `scope`; todos los íconos se sirven como `image/png` con las dimensiones exactas (192×192, 512×512, 512×512 maskable y 180×180); enlaces y meta presentes en el HTML compilado; con el JS retenido, el splash cubre el viewport en claro y oscuro con el fondo correcto (sin blanco), ícono cargado, nombre y `role=status`, `theme-color` coherente y sin app montada; al liberar el JS el splash desaparece y el login renderiza; carga normal sin peticiones fallidas, sin errores de consola y sin desbordes horizontales. Sin cuenta temporal ni datos de prueba.

## Comportamiento como app standalone (Paso 23)

- **Sin barras de Safari:** el manifiesto declara `display: standalone` (Paso 22) y los meta `apple-mobile-web-app-capable`/`mobile-web-app-capable` permiten abrir la app instalada a pantalla completa. Toda la navegación está en la interfaz: navegación inferior con Inicio, Calendario, Buscar y Ajustes en las pantallas principales, marca y «Nueva entrada» en la cabecera, y botones propios «Volver» en vista de entrada, editor y entrada nueva que usan `navigate(-1)` si hay historial y caen a `/` en enlaces directos; las pantallas de foco ocultan la navegación inferior.
- **Enlaces internos:** todas las rutas internas son `Link`, `NavLink` o `ButtonLink` de React Router con `HashRouter` (URLs `#/...`), sin recargas completas; el enlace «Saltar al contenido» intercepta el clic y mueve el foco a `#main-content`; no hay asignaciones a `window.location` ni enlaces internos con `href` de ruta. La única salida externa son las fotos firmadas de la galería (`target="_blank"`).
- **Rebote y gesto de recargar:** `src/index.css` aplica `overscroll-behavior: none` a `html` y `body`, lo que desactiva el rebote elástico y el pull-to-refresh (Safari 16+/Chrome 63+); `touch-action: manipulation` del Paso 21 sigue evitando el doble toque.
- **Barra de estado:** `apple-mobile-web-app-status-bar-style` se fija antes de pintar en `index.html` y se actualiza en `applyTheme` (`src/lib/theme.ts`): `default` con tema claro y `black-translucent` con tema oscuro; `theme-color` alterna `#F6F0E4`/`#1E1A16` tanto al cambiar el tema en Ajustes como al seguir `prefers-color-scheme`. Las zonas seguras superiores del Paso 21 mantienen el contenido fuera del notch cuando `black-translucent` deja pasar el contenido bajo la barra.
- **Verificación (17 dic 2026):** 128/128 comprobaciones en Chromium móvil táctil (390×844) contra el build de producción y Supabase real: pantalla de arranque con el JS retenido y `theme-color`/barra de estado correctos en claro y oscuro; flujo táctil Inicio → vista → editar → vista → Inicio → Calendario → vista → Calendario → Buscar → vista → Buscar → Ajustes → Inicio → Nueva entrada → Inicio con marcador JS y cero eventos `load` que confirman navegación sin recargas; todos los `a[href]` de cada pantalla apuntan a rutas hash; `Volver` presente y ≥44 px en vista, editor y nueva; URL del calendario y texto de búsqueda restaurados al volver; retorno al inicio desde enlaces directos a vista y editor; navegación inferior con 4 destinos ≥44 px dentro del viewport; `overscroll-behavior` `none` en `html` y `body`; meta de barra de estado y `theme-color` actualizándose en claro, oscuro y sistema; sin errores de consola. Cuenta temporal y datos de prueba eliminados; bucket vacío. Pendiente manual: probar gesto de rebote/recarga y barra de estado en iPhone real.

## Autenticación en la app instalada (Paso 24)

- **Almacenamiento separado en iOS:** la app de la pantalla de inicio tiene su propio almacenamiento, aislado del de Safari. Iniciar sesión en Safari antes de instalar no sirve dentro de la app instalada: al abrirla por primera vez hay que iniciar sesión allí. Orden recomendado para ella: primero instalar el acceso directo y después iniciar sesión dentro de la app (la pantalla de guía de instalación llega en el Paso 26).
- **Método dentro de la app:** correo + contraseña escritos en el formulario de la propia app, sin enlace mágico ni código de un solo uso (abrirían Safari o dependen del correo) y sin Google en el MVP (`signInWithPassword`; el proveedor Google sigue desactivado en Supabase). No hay redirecciones externas de autenticación.
- **Duración y expiración de la sesión:**
  - El access token JWT dura 1 h. `src/lib/supabase.ts` usa `persistSession: true` y `autoRefreshToken: true`: la sesión (access + refresh token) se guarda en `localStorage` del dispositivo bajo la clave `sb-…-auth-token`; la contraseña nunca se guarda.
  - Mientras la app está abierta, Supabase renueva el access token automáticamente con el refresh token rotativo. Al cerrar y reabrir la app, la sesión sigue iniciada; si el access token ya venció pero el refresh token sigue vigente, al arrancar se renueva solo y se conserva la ruta abierta.
  - La sesión se mantiene hasta «Cerrar sesión» o hasta que Supabase rechace el refresh token (revocado, inválido o expulsado). En ese caso `useAuth` recibe `SIGNED_OUT`, muestra el login con «Tu sesión venció. Vuelve a iniciar sesión.» y, tras entrar de nuevo, vuelve a la ruta que se había pedido (incluida la query).
  - «Cerrar sesión» limpia las claves `journalcrisma:` locales y la sesión de Supabase (Paso 10); al reabrir la app sigue en el login.
- **Verificación (17 dic 2026):** 54/54 comprobaciones en Chromium contra el build de producción y Supabase real: login solo con correo y contraseña, sin rastro de Google/enlace mágico/OTP, registro público desactivado; sesión guardada con access y refresh token (caducidad ~1 h), sin contraseña en `localStorage`/`sessionStorage`/URL/consola; contexto «Safari» con sesión iniciada frente a un perfil persistente nuevo (almacenamiento separado, equivalente a la app instalada) que arranca en login sin sesión ni entradas heredadas; login dentro del perfil instalado, recarga de una ruta profunda, segunda pestaña con la misma sesión, y cierre y reapertura del perfil persistente conservando la sesión (muestra la entrada y el correo en Ajustes); tras «Cerrar sesión» el perfil queda en login al reabrir; en arranque en frío con refresh token inválido y access vencido redirige al login con aviso y tras entrar vuelve a `#/calendario?mes=2026-12`; en arranque en frío con access vencido y refresh válido renueva el token y permanece en la entrada; sin errores inesperados. Cuenta temporal eliminada; base de datos limpia y bucket vacío. Pendiente manual: instalar en el iPhone real, iniciar sesión dentro de la app instalada y confirmar que la sesión persiste al cerrarla y reabrirla.

## Service worker y funcionamiento sin conexión (Paso 25)

- **Generación y versión (`public/sw.js`, `vite.config.ts`):** `public/sw.js` es una plantilla con marcadores `__SW_VERSION__` y `/* __SW_PRECACHE__ */ []`. El plugin `serviceWorkerPlugin` (solo en build) recorre `dist` sin `sw.js`, calcula un SHA-256 de la plantilla y de todos los archivos del build, usa los 12 primeros caracteres hexadecimales como versión e inyecta la lista de URLs bajo `/journalcrisma/` (`index.html`, JS/CSS con hash, manifiesto, íconos, favicon y `apple-touch-icon.png`); falla el build si faltan los marcadores. Al publicar un cambio cambian los hashes de los assets y la versión, y el navegador detecta un `sw.js` nuevo.
- **Registro (`src/lib/pwa.ts`):** solo en producción (`import.meta.env.PROD`), con `navigator.serviceWorker.register('${BASE_URL}sw.js', { scope: BASE_URL, updateViaCache: 'none' })`; en desarrollo no se registra para no cachear código en caliente. `useServiceWorkerUpdate` escucha `updatefound`/`statechange` y `registration.waiting`, y comprueba `registration.update()` al cargar, con `online` y al volver visible (`visibilitychange`). Si ya había un controlador y el nuevo worker queda en espera, activa el aviso.
- **Caché y estrategias:** al instalar se abre `journalcrisma-shell-<versión>` y se precargan todas las URLs con `cache: 'reload'` para no arrastrar respuestas viejas del navegador. Al activar se borran las cachés `journalcrisma-shell-*` de versiones anteriores y se llama a `clients.claim()`. En `fetch` solo se interceptan GET del mismo origen dentro de `/journalcrisma/`: las navegaciones van a red primero, actualizan la copia de `index.html` y caen a la copia cacheada si no hay red; los recursos propios van a caché primero y, si faltan, a red guardando la respuesta. Las búsquedas de caché usan `{ ignoreVary: true }` para que una cabecera `Vary: Origin` del servidor no impida servir los recursos sin conexión. Nunca se interceptan ni cachean peticiones a Supabase, Google Fonts ni otros orígenes. Cerrar sesión borra las cachés con prefijo `journalcrisma` (incluida la cáscara); al volver a navegar en línea se repuebla.
- **Aviso de versión nueva (`src/components/UpdateNotice.tsx`):** banner fijo arriba con `role="status"` y `aria-live="polite"`: «Hay una versión nueva de Journal.» y botón compacto «Actualizar» (área táctil ≥44 px, respeta zonas seguras). Al pulsarlo se envía `{ type: 'SKIP_WAITING' }` al worker en espera, `controllerchange` recarga la página y la versión nueva queda activa con su caché; la vieja se elimina en `activate`. Si no se pulsa, el worker nuevo permanece en espera y se activa automáticamente la próxima vez que se cierra y reabre la app, sin intervención.
- **Borradores sin conexión y sincronización (`src/features/entries/drafts.ts`, `App.tsx`, `EntryEditorPage.tsx`, `TimelinePage.tsx`, `CalendarPage.tsx`, `SearchPage.tsx`):** el editor sigue escribiendo cada cambio en `localStorage` (`journalcrisma:draft:new` o `journalcrisma:draft:<id>`) con fecha, título, texto, ánimo y etiquetas. Sin conexión, si falla la carga de una entrada existente, el editor usa su borrador local; si falla el guardado, conserva texto y borrador, muestra el error y reintenta al volver `online`, tras `SESSION_REFRESHED_EVENT` o al pulsar «Reintentar». El inicio muestra la tarjeta «Borradores guardados en este dispositivo» (cuando falla la carga o no hay conexión) con enlaces al editor. `syncPendingDrafts` lista los borradores, omite la ejecución si `navigator.onLine === false`, guarda en secuencia con `saveEntry`, mueve el borrador parcial a la clave de la entrada creada si falla el guardado de etiquetas, elimina el borrador solo si su contenido no cambió durante el guardado y emite `DRAFTS_SYNCED_EVENT`. Se dispara al abrir la app autenticada, con `online` y al volver visible; se salta mientras la ruta es el editor (`#/nueva` o `#/entrada/:id/editar`), y el editor espera con `waitForPendingDraftSync()` la sincronización en curso antes de cargar/guardar para no duplicar entradas. Inicio, calendario y búsqueda recargan solos con `online`, `SESSION_REFRESHED_EVENT` y `DRAFTS_SYNCED_EVENT`. No se usa Background Sync ni Periodic Sync (Safari no los soporta): la sincronización ocurre al abrir la app con conexión. La base de datos sigue siendo la fuente de verdad; los borradores son solo locales y se limpian al cerrar sesión.
- **Sesión sin conexión y cierre (`src/features/auth/useAuth.ts`):** al arrancar sin red (`navigator.onLine === false`) con una sesión guardada en `sb-…-auth-token`, `useAuth` entra directamente en la cáscara autenticada sin esperar a que auth-js termine los reintentos de renovación (hasta ~30 s si el access token venció); hay además un respaldo de 5 s si `getSession()` queda pendiente y se usa la sesión guardada si `getSession()` rechaza por fallo de red. Al volver la conexión, auth-js renueva el token y emite `TOKEN_REFRESHED`; si la sesión se había restaurado sin conexión se emite `SESSION_REFRESHED_EVENT` para que las pantallas reintenten cargas y guardados. «Cerrar sesión» elimina al instante el token y las claves/cachés `journalcrisma`, pasa la UI al login y luego llama a `signOut({ scope: 'local' })`; mientras tanto ignora eventos de auth tardíos para no reautenticar.
- **Almacenamiento persistente y exención de Safari:** al iniciar sesión autenticada se llama a `navigator.storage.persist()` si está disponible y aún no está concedido, para reducir el riesgo de que el navegador desaloje datos locales; si no lo concede, la app sigue funcionando. Las apps agregadas a la pantalla de inicio en iOS están exentas de la limpieza de Safari por inactividad (7 días) y conservan su almacenamiento mientras sigan instaladas; aun así la base de datos Supabase es la fuente de verdad y la exportación de Ajustes es el respaldo.
- **Verificación (17 dic 2026):** 88/88 comprobaciones principales + 5/5 extra en Chromium con perfil persistente contra el build de producción y Supabase real: `sw.js` generado sin marcadores y con versión hash; registro, scope `/journalcrisma/`, worker activo y controlando; caché `journalcrisma-shell-<versión>` con toda la precarga y solo URLs propias (sin Supabase); `navigator.storage.persist()` invocado tras login; contraseña fuera de `localStorage` y consola; recarga y arranque en frío sin conexión con cabecera, estilos y splash retirado; borrador nuevo sin conexión con fecha, ánimo y etiqueta restaurado al recargar, lista en inicio con enlace ≥44 px y apertura desde el enlace; error de carga y borrador de entrada existente restaurado al recargar sin conexión; sincronización del borrador nuevo al volver conexión con etiquetas y refresco automático del inicio; sincronización de edición existente al reabrir la app; apertura directa en `#/nueva` con borrador pendiente creando exactamente una entrada; arranque en frío sin conexión con sesión válida y con access token vencido (cáscara y borradores disponibles, renovación automática del token al reconectar y sincronización); dos actualizaciones versionadas (aviso accesible y botón ≥44 px, `SKIP_WAITING` + recarga + limpieza de caché vieja, y activación automática al reabrir sin tocar nada); cierre de sesión en línea y sin conexión con token vencido (login inmediato, token/claves/cachés eliminados, sin reautenticación al reconectar y login posterior correcto); sin desbordes a 320 px, sin errores de página y sin contenido ni contraseña en consola. Cuenta temporal eliminada; base con la cuenta real y su entrada; bucket vacío. Pendiente manual: probar en el iPhone real la apertura sin conexión y la recepción de una actualización publicada.

## Pulido y accesibilidad (Paso 19)

- **Movimiento (`src/styles/tokens.css`, `src/App.css`):** tokens `--duration-fast` (140 ms), `--duration-base` (220 ms), `--ease-soft` y `--shadow-lift`; animaciones de entrada de página, fondo y panel de modal, y transiciones de hover/elevación en tarjetas, botones, enlaces, campos y calendario. Todo vive bajo `@media (prefers-reduced-motion: no-preference)` (y los hover bajo `(hover: hover)`), así que con `prefers-reduced-motion: reduce` no hay animaciones ni transiciones.
- **Estados vacíos y mensajes amables:** `src/components/EmptyState.tsx` unifica el estado vacío (icono de cuaderno, título, texto y acción) en inicio y búsqueda; copy cercano en timeline («Tu cuaderno está en blanco.»), búsqueda, calendario («Elige un día…», «Este día está en blanco. ¿Te animas a estrenarlo?»), vista previa del editor, entrada en blanco y vista. Los errores de red pasan a tono cercano («No pudimos…», «Revisa la conexión e inténtalo de nuevo.») manteniendo los reintentos, y el editor avisa de que el texto sigue en el borrador local si falla el guardado.
- **Bienvenida (`LoginPage.tsx`):** saludo cálido con tarjeta para el formulario y nota de privacidad («Solo tu cuenta puede leer lo que escribes.»), manteniendo los mismos campos y flujo de acceso.
- **Accesibilidad:** enlace «Saltar al contenido» como primer elemento enfocable del layout protegido (mueve el foco a `#main-content` sin romper el hash del router), foco visible de 2 px en todos los controles interactivos, foco inicial y trampa de Tab en `Modal`, y contraste AA verificado en ambos temas. El tamaño de letra se ajusta en Ajustes («Normal», «Grande» 112,5 %, «Muy grande» 125 %): `src/lib/fontSize.ts` guarda `journalcrisma:font-size`, el script de `index.html` aplica `data-font-size` antes de pintar y el cierre de sesión limpia la clave. La navegación inferior usa `flex: 1 1 auto`, `min-width: 0` y `overflow-wrap: anywhere` para caber sin recortes a 320 px con «Muy grande».
- **Verificación (16 dic 2026):** 76/76 comprobaciones en Chromium contra el build de producción y Supabase real en escritorio 1280×900 y móvil 320×568: login cálido, error amable, orden de Tab, enlace de salto y foco visible, estados vacíos y mensaje de día vacío, error de inicio con reintento, animaciones/transiciones activas y desactivadas con movimiento reducido, modal (animación, foco atrapado, Escape y retorno de foco), contraste AA de 10 pares en claro y oscuro (4,95:1 a 14,73:1), tamaños de letra normal/grande/muy grande persistentes y limpiados, y sin desbordes horizontales a 320 px con «Muy grande» en login, inicio, vista, editor, calendario, búsqueda, Ajustes, navegación y modal. Cuenta temporal y datos de prueba eliminados; bucket vacío.

## Mapa de pantallas (Paso 12)

Una pantalla pública (`login`) y seis protegidas (`inicio`, `editor`, `vista de entrada`, `calendario`, `búsqueda`, `ajustes`). El área protegida vive dentro de un layout común con navegación; el login queda fuera para no mostrar navegación ni datos. Implementación: todas las rutas quedaron montadas en el Paso 14 (detalle y verificación en «Lectura y navegación (Paso 14)»), los adjuntos se añadieron en el Paso 15 (ver «Adjuntos (Paso 15)»), la exportación en el Paso 16 (ver «Exportación (Paso 16)»), el tema en el Paso 17 (ver «Sistema de diseño (Paso 17)»), el comportamiento responsive en el Paso 18 (ver «Responsive (Paso 18)») y el pulido accesible en el Paso 19 (ver «Pulido y accesibilidad (Paso 19)»); Ajustes sigue en curso hasta los Pasos 26–27 (instalación y recordatorios).

### Rutas hash

`HashRouter` sobre la URL publicada (`https://droweh.github.io/journalcrisma/#/...`). Los parámetros de estado (mes, día, texto, filtros) van en la query del hash para que recargar y el botón atrás conserven la vista.

| Pantalla | Ruta | Acceso | Contenido y acciones principales | Datos |
|---|---|---|---|---|
| Login | `#/login` | Pública; con sesión redirige a `#/` o al destino pendiente | Correo y contraseña, error genérico, aviso de sesión vencida | Supabase Auth (`useAuth`) |
| Inicio (línea de tiempo) | `#/` | Protegida | Lista cronológica (`entry_date` desc, `created_at` desc), estado vacío que invita a escribir, botón «Nueva entrada» y accesos a calendario, búsqueda y ajustes; cada entrada abre su vista | `entries`, `tags`, `entry_tags` |
| Editor | `#/nueva` y `#/entrada/:id/editar` | Protegida | Fecha local (`entry_date`, por defecto hoy), título opcional, texto Markdown, ánimo y etiquetas; autoguardado con estado guardando / guardado / error; borrador local; fotos adjuntas tras el primer guardado (añadir y quitar con confirmación) | `entries`, `tags`, `entry_tags`, `attachments` y bucket `attachments`; borrador en `localStorage` con prefijo `journalcrisma:` |
| Vista de entrada | `#/entrada/:id` | Protegida | Fecha como encabezado, título, Markdown renderizado, ánimo, etiquetas, galería de fotos con URLs firmadas temporales, acciones editar y borrar con confirmación, volver | `entries`, `entry_tags`, `attachments` y bucket `attachments` |
| Calendario | `#/calendario` con `?mes=YYYY-MM&dia=YYYY-MM-DD` | Protegida | Cuadrícula mensual con días marcados, navegación de mes, entradas del día elegido y «Escribir este día» (abre el editor con esa fecha) | `entries.entry_date`, `entries.title` |
| Búsqueda | `#/buscar` con `?q=...&etiqueta=...&animo=...` | Protegida | Texto en título y contenido con `ilike`, filtros por etiqueta y ánimo, resultados cronológicos y estado sin resultados | `entries`, `tags`, `entry_tags` |
| Ajustes | `#/ajustes` | Protegida | Correo de la cuenta, apariencia: tema según el sistema, claro u oscuro (Paso 17), exportar journal en Markdown o JSON (Paso 16), guía de instalación (Paso 26), recordatorios si se activan (Paso 27), cerrar sesión | Auth, exportación (`entries`, `tags`, `entry_tags`, `attachments`) y preferencias locales con prefijo `journalcrisma:` |

### Flujo entre pantallas

1. **Arranque y guardia:** al cargar cualquier ruta, `useAuth` muestra «Comprobando sesión…» mientras resuelve la sesión. Sin sesión, toda ruta protegida redirige a `#/login` guardando el destino pedido; con sesión, `#/login` redirige a `#/` (o al destino guardado) y las rutas desconocidas caen en `#/`. El login no tiene navegación; el área protegida sí.
2. **Entrar:** login correcto → destino pendiente o `#/`. Fallo → sigue en `#/login` con error genérico. Sesión vencida o revocada desde cualquier pantalla → `#/login` con «Tu sesión venció»; un borrador local en curso se conserva (no es un cierre manual) para retomarlo al entrar de nuevo.
3. **Inicio → leer o escribir:** tocar una entrada abre `#/entrada/:id`; «Nueva entrada» abre `#/nueva`. La navegación inferior en móvil (Inicio, Calendario, Buscar, Ajustes) y su equivalente en escritorio cambian entre las cuatro pantallas principales.
4. **Escribir y editar:** `#/nueva` propone la fecha local de hoy (o `?fecha=YYYY-MM-DD` si viene del calendario). El primer autoguardado crea la fila y sustituye la ruta por `#/entrada/:id/editar` para que recargar no duplique. «Volver» regresa a la pantalla anterior; desde la vista, editar lleva a `#/entrada/:id/editar`. Si falla el guardado, el texto permanece en el editor y en el borrador local con opción de reintentar.
5. **Ver y borrar:** `#/entrada/:id` muestra la entrada completa con sus fotos. Borrar pide confirmación (avisando de las fotos); al confirmar se borran primero los objetos del bucket y luego la fila (etiquetas y adjuntos en cascada) y se vuelve a `#/`. Si la entrada no existe o no pertenece a la cuenta, RLS devuelve vacío y se muestra «Entrada no encontrada» con enlace a `#/`.
6. **Calendario:** muestra el mes actual o `?mes=`; elegir un día actualiza `?dia=` y lista sus entradas (tocar → `#/entrada/:id`) o permite escribir con esa fecha (`#/nueva?fecha=YYYY-MM-DD`).
7. **Búsqueda:** `?q=`, `?etiqueta=` y `?animo=` en la URL alimentan la consulta; los resultados abren `#/entrada/:id`. Volver atrás restaura texto y filtros.
8. **Ajustes:** correo de la cuenta, exportación del diario en Markdown o JSON, tema, guía de instalación, recordatorios opcionales y «Cerrar sesión». Cerrar sesión limpia estado, `localStorage`/`sessionStorage` y cachés con prefijo `journalcrisma`, revoca la sesión local y lleva a `#/login` sin aviso de expiración.

### Layout y estados

- **Layout protegido:** cabecera serena con la marca y la acción «Nueva entrada»; navegación inferior en móvil con Inicio, Calendario, Buscar y Ajustes (área táctil ≥ 44 px, Paso 18) y equivalente en escritorio. El editor y la vista de entrada ocultan la navegación inferior para dar espacio al texto y usan «Volver» visible.
- **Estados:** cada pantalla protegida define carga, vacío, error de red y reintento; los errores nunca incluyen contenido de entradas ni tokens. El editor muestra siempre guardando / guardado / error.
- **Offline (Paso 25):** el service worker cachea la cáscara y muestra aviso si hay versión nueva; los borradores locales usan prefijo `journalcrisma:`, se muestran en inicio sin conexión y se sincronizan al volver la conexión o al reabrir la app. La base de datos es la fuente de verdad. Cerrar sesión manual borra esos borradores (detalle en «Service worker y funcionamiento sin conexión (Paso 25)»).
- **Dependencia:** `HashRouter` usa `react-router-dom` (añadido en el Paso 13). Las pantallas se implementan en los Pasos 13–16 y se pulen en los Pasos 17–18.

## Base de datos (Pasos 8–9)

Diseño para PostgreSQL de Supabase, tablas en `public`. RLS está activo desde el Paso 9: toda fila lleva `owner_id` y las políticas lo comparan con `auth.uid()`. Sin cifrado extremo a extremo: `content` se guarda como texto (Markdown recomendado, se confirma en el Paso 13) para permitir búsqueda y export directos. El cliente no usa `owner_id` como fuente de permisos; por defecto toma `auth.uid()`.

### `entries`

| Columna | Tipo | Restricciones / uso |
|---|---|---|
| `id` | `uuid` | PK, `default gen_random_uuid()` |
| `owner_id` | `uuid` | `not null`, `default auth.uid()`, FK a `auth.users(id)` `on delete cascade` |
| `entry_date` | `date` | `not null`; día local elegido (YYYY-MM-DD), no usa la zona horaria del servidor |
| `title` | `text` | `not null default ''` (título opcional: vacío permitido) |
| `content` | `text` | `not null default ''`; Markdown/texto; nunca se escribe en logs |
| `mood` | `text` | `null`; clave corta de ánimo, catálogo y validación en la app (sin tabla aparte en el MVP) |
| `created_at` | `timestamptz` | `not null default now()`; auditoría |
| `updated_at` | `timestamptz` | `not null default now()`; un trigger lo actualiza en cada UPDATE |

- Índice de línea de tiempo: `(owner_id, entry_date desc, created_at desc)`.
- Índice único `(id, owner_id)` para las FK compuestas de las tablas hijas.
- Se permiten varias entradas el mismo día; el editor propone la fecha local de hoy.

### `tags`

| Columna | Tipo | Restricciones / uso |
|---|---|---|
| `id` | `uuid` | PK, `default gen_random_uuid()` |
| `owner_id` | `uuid` | `not null`, `default auth.uid()`, FK a `auth.users(id)` `on delete cascade` |
| `name` | `text` | `not null`; `check (btrim(name) <> '' and char_length(name) <= 40)` |
| `created_at` | `timestamptz` | `not null default now()` |

- Índice único `(owner_id, lower(name))`: nombres únicos por dueño sin distinguir mayúsculas.
- Índice único `(id, owner_id)` para las FK compuestas.

### `entry_tags`

| Columna | Tipo | Restricciones / uso |
|---|---|---|
| `entry_id` | `uuid` | `not null` |
| `tag_id` | `uuid` | `not null` |
| `owner_id` | `uuid` | `not null`, `default auth.uid()` |

- PK `(entry_id, tag_id)`.
- FK `(entry_id, owner_id)` → `entries(id, owner_id)` `on delete cascade`.
- FK `(tag_id, owner_id)` → `tags(id, owner_id)` `on delete cascade`.
- Compartir `owner_id` impide enlazar entradas o etiquetas de otro dueño.

### `attachments` (creada en el Paso 15; el bucket privado ya existía desde el Paso 9)

| Columna | Tipo | Restricciones / uso |
|---|---|---|
| `id` | `uuid` | PK, `default gen_random_uuid()` |
| `owner_id` | `uuid` | `not null`, `default auth.uid()`, FK a `auth.users(id)` `on delete cascade` |
| `entry_id` | `uuid` | `not null` |
| `storage_path` | `text` | `not null unique`; ruta en bucket privado `attachments` (`<owner_id>/<entry_id>/<uuid>.<ext>`) |
| `mime_type` | `text` | `not null`, `check` en `image/jpeg`, `image/png`, `image/webp` |
| `size_bytes` | `integer` | `not null`, `check (size_bytes > 0 and size_bytes <= 5242880)` |
| `width`, `height` | `integer` | `null` si no aplica; si existen, mayores que 0 |
| `created_at` | `timestamptz` | `not null default now()` |

- FK `(entry_id, owner_id)` → `entries(id, owner_id)` `on delete cascade`; índice `(owner_id, entry_id)`.
- Restricción `attachments_storage_path_owner_check`: `storage_path` debe empezar por `<owner_id>/<entry_id>/`.
- RLS activo con política `attachments_owner_all` (`for all to authenticated`, `using`/`with check` `(select auth.uid()) = owner_id`); permisos `select, insert, update, delete` solo a `authenticated` (revocados de `public` y `anon`).
- Bucket privado, nunca URLs públicas: se muestran con URLs firmadas temporales (15 min); compresión y límite de tamaño en el navegador. Al quitar una foto o borrar una entrada, la app borra primero los objetos del bucket y luego las filas (Storage no se elimina por FK).

### Operaciones y búsqueda

- Escritura: el editor crea/edita `entries` y gestiona `entry_tags`; borrar una entrada arrastra etiquetas y adjuntos por FK.
- Búsqueda del MVP: `title ilike` / `content ilike` sobre filas propias; con poco volumen no necesita índice. Si se vuelve lenta, añadir GIN `pg_trgm` o full-text en español sin cambiar columnas.
- Exportación: lee todas las filas propias por páginas (`owner_id = auth.uid()`), incluidos metadatos de adjuntos; sin descifrado ni transformación de contenido; las imágenes no se exportan como archivos.
- Migración futura a cifrado: ver «Cifrado extremo a extremo (Paso 11)».

## Cifrado extremo a extremo (Paso 11)

**Decisión (16 dic 2026): no implementar cifrado extremo a extremo en el MVP.** Se registra aquí el motivo, el alcance real de la protección actual y la ruta de migración futura; este paso no cambia código ni esquema.

### Motivo y riesgo aceptado

- RLS, cuenta única, bucket privado, URLs firmadas y HTTPS protegen frente a otros usuarios de internet. En cambio, el administrador del proyecto Supabase y quien tenga acceso técnico a la base de datos o al bucket pueden leer las entradas y ver los archivos: **no hay cifrado extremo a extremo**.
- Se acepta ese riesgo para el MVP a cambio de simplicidad, búsqueda con `ilike` en el servidor, restablecimiento de contraseña por correo y exportación directa.
- El cifrado en el navegador exigiría una frase secreta distinta de la contraseña de acceso. Si ella la olvida, los datos son irrecuperables: ni el restablecimiento de contraseña ni el soporte pueden recuperarlos. También obligaría a búsqueda, filtros y exportación en el cliente, con más complejidad y riesgo de pérdida de texto.
- La decisión se toma antes de construir el editor porque añadir cifrado después obliga a migrar todos los datos existentes.

### Alcance actual

- En tránsito: HTTPS hacia GitHub Pages y Supabase.
- En reposo: `entries.title`, `entries.content`, `entries.mood`, `tags.name` y los archivos del bucket `attachments` se guardan legibles para Supabase. La contraseña y los tokens de Auth los gestiona Supabase Auth; no son una clave de cifrado de contenido.
- Controles compensatorios: RLS por `owner_id` en todas las tablas, bucket privado con reglas por carpeta del usuario, registro público desactivado, claves secretas fuera del repositorio y contenido nunca escrito en logs.

### Ruta de migración futura (solo si se decide cambiar)

1. **Frase y clave:** pedir una frase secreta en el navegador y derivar una clave con Web Crypto (`PBKDF2-SHA-256` con sal aleatoria y muchas iteraciones, o Argon2id si se justifica una dependencia). La frase y la clave viven solo en memoria mientras la sesión esté desbloqueada; no se envían al servidor, no se guardan en el repo, logs ni `localStorage`. Se puede guardar en Supabase la sal, parámetros y un verificador no reversible. La contraseña de Supabase Auth no deriva la clave, para que un restablecimiento de contraseña no rompa el acceso.
2. **Cifrado de filas:** cifrar `title` y `content` con AES-GCM y un nonce único por escritura, guardando el sobre (versión, nonce y ciphertext en base64/JSON) en las columnas `text` existentes o en columnas nuevas de metadatos si se prefiere. Decidir si también se cifran `mood` y `tags.name`; `entry_date` puede seguir legible para ordenar el calendario o cifrarse con índice local. `created_at` y `updated_at` siguen siendo auditoría.
3. **Búsqueda y filtros:** sin `ilike` ni full-text en servidor; leer solo las filas propias, descifrar en el cliente y filtrar por texto, etiqueta o ánimo en memoria. El volumen de un journal personal lo permite.
4. **Adjuntos (Paso 15):** cifrar el archivo en el navegador antes de subirlo al bucket privado (AES-GCM) y descifrarlo en memoria tras la URL firmada; los metadatos sensibles de `attachments` también deben cifrarse o minimizarse. La ruta seguirá usando identificadores, no texto de la entrada.
5. **Exportación y respaldo:** generar la exportación descifrada en memoria; cualquier copia de respaldo debe guardarse cifrada o en un destino seguro, nunca en el repo. Un respaldo sin la clave es inútil.
6. **Migración única de datos:** hacer respaldo previo, bloquear escrituras o publicar una versión de mantenimiento, leer las filas legibles del dueño, cifrarlas en el navegador, reescribirlas con RLS y verificar conteo y descifrado antes de activar el cliente que exige la frase. No hay vuelta atrás sin descifrar.
7. **Recuperación:** si se olvida la frase, los datos se pierden para siempre; la app debe advertirlo antes de activar la función y ofrecer una frase de recuperación o respaldo guardado fuera del navegador. El correo de restablecimiento de Supabase no recupera la clave.

Si en el futuro cambia el modelo de riesgo, esta sección se actualiza con el diseño concreto antes de escribir código.

## Seguridad de datos (Paso 9)

- **Migraciones aplicadas:** `20261217002516 · create_journal_schema_and_rls` (Supabase MCP) crea `entries`, `tags`, `entry_tags`, el trigger `entries_set_updated_at`, los índices del Paso 8, activa RLS y crea el bucket privado `attachments`. `create_attachments_table` (Paso 15) crea `public.attachments` con FK compuesta, checks de MIME/tamaño/ruta, índice, RLS y permisos solo para `authenticated` (misma política por dueño).
- **Tablas y RLS:** RLS activo en `entries`, `tags` y `entry_tags`. Una política `for all` por tabla (`entries_owner_all`, `tags_owner_all`, `entry_tags_owner_all`), solo para `authenticated`, con `using ((select auth.uid()) = owner_id)` y `with check ((select auth.uid()) = owner_id)`. `owner_id` toma `auth.uid()` por defecto y no puede cambiarse a otro dueño.
- **Permisos Data API:** `public`, `anon` y `authenticated` sin privilegios por defecto; solo `authenticated` recibe `select, insert, update, delete` sobre las tres tablas; `service_role` conserva acceso total. Sin JWT, PostgREST responde 401/42501. Las FK compuestas `(entry_id, owner_id)` y `(tag_id, owner_id)` impiden enlazar filas de otro dueño.
- **Trigger `updated_at`:** `entries_set_updated_at` llama a `public.set_updated_at()` (`security invoker`, `search_path = ''`, `EXECUTE` revocado de `public`, `anon` y `authenticated`) y fija `new.updated_at = pg_catalog.now()` en cada `UPDATE`.
- **Storage:** bucket privado `attachments` (`public = false`, límite 5 MiB, MIME `image/jpeg`, `image/png`, `image/webp`). Políticas en `storage.objects` (`attachments_select_own`, `attachments_insert_own`, `attachments_update_own`, `attachments_delete_own`), solo `authenticated`, que exigen `bucket_id = 'attachments'` y `(storage.foldername(name))[1] = (select auth.uid())::text`; las de `UPDATE` llevan `USING` y `WITH CHECK`. La ruta convenida es `<owner_id>/<entry_id>/<uuid>.<ext>`. Las URLs públicas no funcionan; la app usa URLs firmadas temporales de 15 minutos (Paso 15).
- **Prueba de aislamiento superada (16 dic 2026):** con dos cuentas temporales creadas en `auth.users`/`auth.identities` por SQL administrativo (el MCP no expone Auth Admin y el registro público está desactivado) y sesiones reales de GoTrue, la cuenta A creó entrada, etiqueta, enlace y una imagen; la cuenta B no vio, editó, borró, enlazó, subió, descargó, firmó ni borró nada de A; tampoco pudo suplantar `owner_id`; A y B no se vieron entre sí; anon y la URL pública fueron rechazados; A y B pudieron borrar solo lo propio. Las cuentas, filas y objetos de prueba se eliminaron por completo (0 usuarios, 0 filas, 0 objetos) y el bucket `attachments` quedó vacío.
- **Advisors:** seguridad y salud sin hallazgos; rendimiento solo con avisos INFO de FK sin índice en `entry_tags` (volumen personal, no bloquea).

## Dirección visual (Paso 3)

Decisión: **«Cálido de cuaderno»**. Al abrir el journal debe sentirse como abrir un diario de papel bien cuidado: íntimo, tranquilo, cálido, sin ruido ni aires de app corporativa. El texto es el protagonista; la interfaz se aparta. Modo claro principal (día) y modo oscuro cálido (noche), ambos con el mismo acento terracota.

### Tono

- Cálido, íntimo y sereno; cercano, nunca infantil ni recargado.
- Nada de gamificación, métricas ni notificaciones estridentes.
- La fecha se trata como un encabezado sereno; los estados vacíos invitan a escribir sin presión.

### Paleta final (ajustada en el Paso 17)

Contraste AA comprobado en ambos temas; el detalle de tokens está en «Sistema de diseño (Paso 17)».

| Uso | Claro | Oscuro cálido |
|---|---|---|
| Fondo (papel) | `#F6F0E4` | `#1E1A16` |
| Superficie / tarjeta | `#FBF7EE` | `#29231D` |
| Texto principal (tinta) | `#2B2118` | `#EFE6D8` |
| Texto secundario | `#6B5B4B` | `#B8A894` |
| Acento (terracota) | `#A64B33` | `#D97A5B` |
| Texto sobre acento | `#FFFFFF` | `#1E1A16` |
| Líneas / bordes | `#DFD2BF` | `#3A322A` |
| Bordes de campos | `#96826A` | `#7D6B59` |
| Éxito (guardado) | `#5E7155` | `#8FA882` |
| Error | `#A33A2A` | `#E0796A` |

### Tipografía

- Títulos y fechas destacadas: **Fraunces** (serif cálida, con carácter de imprenta). Alternativa: Lora.
- Cuerpo, interfaz y campos: **Inter** (sans legible). Peso 400 para texto, 600 para énfasis.
- Texto de la entrada: 17–18 px con interlineado ~1.6 y medida cómoda (65–75 caracteres por línea en escritorio).
- Campos y controles: mínimo 16 px (evita el zoom de Safari, riesgo R-06).
- Fuentes en `woff2` con subconjunto latino y `font-display: swap`; autoalojadas o desde Google Fonts con esos dos pesos.

### Forma

- Esquinas suaves (8–14 px y píldora), sombras tenues y mucho aire; iconografía de línea fina.
- Tokens definitivos en `src/styles/tokens.css` y componentes base en `src/components/` (Paso 17).

## Pendiente de decidir en su paso

- **Paso 27:** recordatorios.

## Actualización

Cada vez que se agrega o cambia un módulo, se actualiza la tabla de módulos, el flujo y, si aplica, la tabla de decisiones. Los errores no van aquí: van en `ERRORS.md`.
