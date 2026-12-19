# ERRORS.md — Registro de errores

Cada error nuevo se registra aquí con fecha, síntoma, causa raíz, solución aplicada y prevención. Antes de implementar algo, revisar este archivo para no repetir errores anteriores.

## Plantilla

### [fecha] · [módulo] · [título corto]

- **Síntoma:**
- **Causa raíz:**
- **Solución aplicada:**
- **Prevención:**

---

## Errores ocurridos

### 16 dic 2026 · Supabase MCP · Sin permiso para configuración de Auth

- **Síntoma:** `GET https://api.supabase.com/v1/projects/ejljkeqdevczmpabedlp/config/auth` con el token OAuth del MCP devolvió 403 `OAuth token missing required scopes (auth_config_read)`.
- **Causa raíz:** el MCP de Supabase no expone herramientas ni scopes de configuración de Auth; el token solo cubre database, functions, storage, branches, etc.
- **Solución aplicada:** los ajustes públicos de Auth se consultan con la publishable key en `/auth/v1/settings`; los cambios de registro público, Site URL y SMTP se documentaron como pendientes manuales de panel en `ARCHITECTURE.md`.
- **Prevención:** no intentar cambiar la configuración de Auth por Management API con el token del MCP; usar el panel de Supabase o un PAT con scopes `auth_config_*`.

### 16 dic 2026 · Supabase · Cuentas de prueba temporales y columna generada en `auth.identities`

- **Síntoma:** el MCP de Supabase no ofrece herramientas de administración de usuarios de Auth y el registro público está desactivado; al insertar por SQL una identidad de prueba con la columna `email` explícita, Postgres devolvió `428C9: cannot insert a non-DEFAULT value into column "email"` (`Column "email" is a generated column`).
- **Causa raíz:** `auth.identities.email` es una columna generada (`lower(identity_data ->> 'email')`); además, la creación de cuentas de prueba desde el panel no es automatizable con el MCP actual.
- **Solución aplicada:** para la prueba de aislamiento del Paso 9 se insertaron dos cuentas temporales directamente en `auth.users` y `auth.identities` (sin la columna generada `email`), con contraseña temporal cifrada con bcrypt y correo no real; se inició sesión por contraseña vía GoTrue, se verificó el aislamiento por REST y Storage, y se borraron usuarios, sesiones, filas y objetos al terminar.
- **Prevención:** crear las cuentas de prueba desde el panel de Supabase cuando sea posible; si se usa SQL administrativo para pruebas automatizadas, omitir columnas generadas de `auth.identities` y limpiar siempre `auth.users` (cascada) y los objetos del bucket. No usar el registro público.

### 16 dic 2026 · Sesiones · Limpieza local después de emitir `SIGNED_OUT`

- **Síntoma:** al pulsar «Cerrar sesión», la interfaz volvía al login antes de que terminara la limpieza de datos locales; una comprobación inmediata aún veía claves `journalcrisma:` y una caché de prueba.
- **Causa raíz:** `signOut({ scope: 'local' })` emite `SIGNED_OUT` al quitar la sesión de Supabase antes de esperar la revocación en red, y la limpieza local estaba en el `finally` posterior.
- **Solución aplicada:** `useAuth` limpia `localStorage`, `sessionStorage` y Cache Storage con prefijo `journalcrisma` antes de llamar a `signOut({ scope: 'local' })`, y reinicia estado y sesión en `finally`.
- **Prevención:** ejecutar la limpieza de datos locales antes de disparar eventos que cambian de pantalla; probar el logout con datos locales y caché presentes y con la UI ya en el login.

### 16 dic 2026 · Pruebas E2E · Esperas prematuras con `HashRouter` y selectores compartidos

- **Síntoma:** en la verificación del Paso 14 varias comprobaciones fallaron aunque la funcionalidad era correcta: la navegación inferior parecía seguir visible en la vista, la lista renderizada incluía las etiquetas y un filtro parecía no responder. Además, una comprobación de error sin conexión pulsó el botón «Reintentar» del editor antes de que terminara la navegación al inicio.
- **Causa raíz:** `waitForFunction(() => location.hash === ...)` se resolvió antes de que React Router confirmara la nueva pantalla; los selectores de encabezado o listas coincidían también con la pantalla anterior o con las etiquetas de la vista; y algunas esperas fijas de 600 ms eran menores que el debounce más la latencia de red.
- **Solución aplicada:** esperar elementos propios de la pantalla destino (`.entry-view-page .entry-article`), acotar selectores a `.markdown-body` o al contenedor del filtro, esperar los estados «Buscando…»/resultados y ubicar los avisos por su texto antes de pulsar su botón.
- **Prevención:** en pruebas E2E con `HashRouter`, esperar por un elemento exclusivo de la ruta destino y no solo por el cambio de hash; acotar selectores que puedan repetirse entre pantallas; evitar esperas fijas para operaciones con debounce.

### 16 dic 2026 · Adjuntos · URL firmada cacheada tras borrar el objeto

- **Síntoma:** en la verificación del Paso 15, después de quitar una foto o borrar la entrada con fotos, las filas y los objetos desaparecían de la base y del bucket (una firma nueva devolvía 404), pero al pedir una URL firmada que ya se había cargado antes seguía respondiendo 200 con la imagen.
- **Causa raíz:** Supabase Storage/CDN cachea la respuesta de la URL firmada; mientras el token no caduca, la caché puede seguir sirviendo los bytes aunque el objeto ya no exista en el origen.
- **Solución aplicada:** la app no necesitó cambios: el borrado elimina primero los objetos del bucket y luego las filas; la prueba se ajustó para comprobar la desaparición real (listado del bucket vacío, filas en cero y firma nueva con 404) en lugar de esperar un 404 inmediato en una URL cacheada.
- **Prevención:** al borrar adjuntos, verificar la eliminación en Storage con una firma nueva o el listado del bucket; asumir que una URL firmada ya solicitada puede seguir en caché hasta que caduque su token (15 min) y documentarlo.

### 16 dic 2026 · Verificación / Supabase Storage · Borrado directo de objetos desde SQL no permitido

- **Síntoma:** durante la limpieza de la verificación del Paso 17, `delete from storage.objects ...` por SQL administrativo falló con `42501: Direct deletion from storage tables is not allowed. Use the Storage API instead.`
- **Causa raíz:** el trigger `storage.protect_delete()` bloquea el borrado directo en las tablas de Storage para evitar objetos huérfanos; solo permite inserciones/actualizaciones desde SQL.
- **Solución aplicada:** el objeto de prueba se borró con la API de Storage (`DELETE /storage/v1/object/attachments` con `prefixes` y la sesión temporal) y después se eliminó la cuenta temporal; base y bucket quedaron vacíos.
- **Prevención:** en limpiezas de pruebas, borrar objetos con la API de Storage o desde la app y usar SQL solo para filas públicas y `auth.users`; comprobar `storage.objects` al terminar.

### 17 dic 2026 · Responsive Safari · Login recortado en horizontal y textarea tapado por el teclado

- **Síntoma:** en la verificación del Paso 21, el login en horizontal con poca altura podía quedar recortado arriba (el título no se alcanzaba al desplazarse) y, al encoger el viewport con el teclado simulado, el textarea del editor seguía más alto que el espacio visible y el cursor quedaba fuera de pantalla.
- **Causa raíz:** `.page-centered` centraba con `justify-content: center`, que desborda hacia arriba cuando el contenido es más alto que el contenedor; además el textarea tenía una altura mínima fija (`14rem`) sin límite ligado al viewport dinámico y el hook de teclado no podía dejar visible un campo más alto que el área visible.
- **Solución aplicada:** el centrado vertical usa `margin-top: auto` en el primer hijo y `margin-bottom: auto` en el último; el textarea usa `clamp(8rem, 40dvh, 17rem)` y `clamp(7.5rem, 32dvh, 10rem)` con poca altura; `useKeepActiveFieldVisible` desplaza la página tras `focusin`/`resize`/`visualViewport.resize` para dejar el campo activo dentro del viewport visual con 16 px de margen.
- **Prevención:** no usar `justify-content: center` en contenedores desplazables con contenido de altura variable; limitar alturas de campos grandes con `dvh` y probar con el viewport encogido (teclado simulado) en vertical y horizontal.

### 17 dic 2026 · PWA / Service worker · Recursos precargados no servidos sin conexión por `Vary: Origin`

- **Síntoma:** en la verificación del Paso 25, con el service worker activo y la caché de precarga completa, al recargar sin conexión el `index.html` abría pero los CSS y JS propios fallaban con `net::ERR_FAILED` y la app quedaba sin estilos ni montar.
- **Causa raíz:** el servidor de vista previa responde con `Vary: Origin`; las respuestas guardadas en la caché de precarga quedaban asociadas a esa cabecera y `caches.match(request)` no las encontraba cuando la petición de la página difería en cabeceras/modo, así que el service worker intentaba ir a red y fallaba sin conexión.
- **Solución aplicada:** las búsquedas en caché del service worker (respaldo de navegación y recursos estáticos) usan `{ ignoreVary: true }`, de modo que sirven la copia cacheada de recursos propios del mismo origen aunque el servidor añada `Vary`.
- **Prevención:** al cachear recursos estáticos propios con nombres versionados, no depender de cabeceras variables del servidor al recuperarlos; probar la recarga sin conexión contra un servidor que envíe `Vary: Origin` (no solo contra Pages) y comprobar que CSS y JS salen de la caché.

### 17 dic 2026 · Auth / Offline · Arranque sin conexión retenido con access token vencido y cierre de sesión bloqueado

- **Síntoma:** en la verificación del Paso 25, al arrancar en frío sin conexión con el access token vencido la app se quedaba en «Comprobando sesión…», no aparecía la cáscara autenticada ni la lista de borradores; además, cerrar sesión sin conexión con el token vencido podía tardar hasta ~30 s en volver al login.
- **Causa raíz:** `supabase.auth.getSession()` de auth-js ejecuta `_recoverAndRefresh` y, si el token venció y la red falla, `_refreshAccessToken` reintenta con espera exponencial hasta agotar la ventana de refresco (~30 s) antes de rechazar; mientras tanto `getSession()` queda pendiente, las consultas de datos de supabase-js esperan esa sesión y `listEntries()` retenía la pantalla de inicio. El respaldo de `useAuth` solo se activaba cuando `getSession()` se resolvía o rechazaba y `TimelinePage` solo pintaba los borradores en estado de error. `signOut()` esperaba a `initializePromise` antes de limpiar la sesión.
- **Solución aplicada:** con `navigator.onLine === false` y sesión guardada en `sb-…-auth-token`, `useAuth` entra al instante en la cáscara autenticada y emite `SESSION_REFRESHED_EVENT` cuando auth-js renueva el token al volver la red; además hay un respaldo de 5 s si `getSession()` sigue pendiente y se usa la sesión guardada si falla por red. `TimelinePage` muestra los borradores pendientes también sin conexión mientras carga. `signOut` limpia token, claves y cachés locales y pasa la UI al login de inmediato aunque la red o auth-js sigan pendientes, ignorando eventos tardíos para no reautenticar.
- **Prevención:** no bloquear la apertura sin conexión esperando la inicialización/renovación de auth-js si hay una sesión persistida; mostrar borradores locales sin depender de peticiones de red; el cierre de sesión local debe completarse sin red y sin esperar la inicialización de auth; probar arranque en frío sin conexión con access token vencido y cierre de sesión en ese estado.

### 19 dic 2026 · Auth · Sesión vencida sin aviso al arrancar con refresh token rechazado

- **Síntoma:** en la verificación del Paso 28, tras sustituir a propósito el token guardado por uno vencido con refresh token inválido y recargar, la app redirigía al login pero no mostraba «Tu sesión venció. Vuelve a iniciar sesión.».
- **Causa raíz:** `useAuth` solo marcaba `hadSessionRef` al recibir una sesión desde `getSession()` o `onAuthStateChange`; cuando auth-js rechazaba el refresh token en el arranque emitía `SIGNED_OUT` antes de marcar la sesión como existente, y la condición del aviso (`hadSessionRef.current`) era falsa.
- **Solución aplicada:** al montar el hook, si `readStoredSession()` encuentra un token guardado se marca `hadSessionRef.current = true`; el `SIGNED_OUT` posterior por expiración o revocación muestra el aviso. El cierre de sesión manual lo sigue suprimiendo con `signingOutRef`.
- **Prevención:** cubrir la expiración tanto con refresco fallido en uso como en arranque en frío con token guardado rechazado, y comprobar el texto exacto del aviso; no depender de que `getSession()` resuelva antes del evento `SIGNED_OUT`.

### 19 dic 2026 · Service worker / WebKit · Aviso de versión nueva en la primera instalación

- **Síntoma:** en la verificación del Paso 29 con WebKit, la primera instalación del service worker mostraba el aviso «Hay una versión nueva de Journal.» / «Actualizar» sin existir una versión anterior; el banner tapaba «Nueva entrada» e impedía pulsarla.
- **Causa raíz:** `updatefound` puede emitirse mientras el primer worker aún no está activo y `clients.claim()` hace que `navigator.serviceWorker.controller` pase a existir antes de que termine la instalación; `useServiceWorkerUpdate` solo comprobaba `controller` al recibir `statechange: installed` y trataba esa primera instalación como actualización.
- **Solución aplicada:** en `src/lib/pwa.ts`, al recibir `updatefound` se exige que exista un worker previo (`registration.active`) antes de escuchar `statechange`; la comprobación inicial de `registration.waiting` también exige `registration.active`. Así solo se avisa cuando de verdad hay una versión nueva esperando.
- **Prevención:** distinguir instalación inicial de actualización por la presencia de un worker activo previo (`registration.active`), no por `navigator.serviceWorker.controller`, y probar la primera instalación en WebKit además de Chromium, donde el orden de eventos difiere.

### 19 dic 2026 · Auth / Offline · Cerrar sesión borraba la caché de la cáscara y rompía abrir sin conexión tras volver a entrar

- **Síntoma:** en la verificación del Paso 29 en Chromium, tras iniciar sesión, cerrar sesión y volver a entrar en línea, la recarga sin conexión fallaba con `net::ERR_FAILED`: en Cache Storage solo quedaba el favicon y la app no abría sin red hasta navegar de nuevo en línea.
- **Causa raíz:** `clearLocalJournalData` de `useAuth` borraba todas las cachés con prefijo `journalcrisma`, incluida la precarga versionada de la cáscara pública que el service worker necesita para responder la navegación sin conexión; las claves de sesión y borradores ya se limpiaban por separado.
- **Solución aplicada:** `clearLocalJournalData` deja de borrar Cache Storage; conserva `journalcrisma-shell-*` (solo recursos públicos del build, sin entradas ni sesión) para poder abrir sin conexión después de volver a iniciar sesión. El token, las claves `journalcrisma:` (tema, tamaño, borradores e instalación) y el estado de React se siguen borrando al cerrar sesión; el service worker elimina cachés viejas al activar una versión nueva.
- **Prevención:** separar datos privados locales (tokens, borradores, preferencias) de la caché pública de la cáscara; limpiar solo lo primero al cerrar sesión y probar login → logout → login → recarga sin conexión.

### 19 dic 2026 · Pruebas WebKit · Aviso de consola por `interactive-widget` en el viewport

- **Síntoma:** WebKit (Playwright 27.2) emite en la consola `error Viewport argument key "interactive-widget" not recognized and ignored.` al cargar la app.
- **Causa raíz:** `interactive-widget=resizes-content` en `<meta name="viewport">` es una extensión de Chromium para el teclado virtual; Safari/WebKit la ignora y avisa. En Chromium y Edge no aparece.
- **Solución aplicada:** sin cambio de código; el teclado en Safari se cubre con `dvh` y `useKeepActiveFieldVisible` (Paso 21). Las pruebas de WebKit filtran exactamente ese aviso del recuento de errores de consola; no se registra contenido ni contraseñas.
- **Prevención:** esperar ese aviso benigno al probar en WebKit y no confundirlo con un error de la app; si una versión futura de Safari cambia el aviso, revisar el filtro de las pruebas.

---

## Riesgos conocidos (precargados, aún no ocurridos)

### R-01 · Despliegue · Ruta base de GitHub Pages

- **Fecha:** —
- **Síntoma esperado:** página en blanco, estilos o scripts con 404, íconos y manifiesto rotos.
- **Causa raíz:** Pages sirve el sitio bajo `/<repo>/`; Vite genera rutas absolutas desde `/`.
- **Solución aplicada:** — (prevención)
- **Prevención:** `base: '/journalcrisma/'` ya configurado en `vite.config.ts` (16 dic 2026); repetir la misma ruta en `start_url` y `scope` del manifiesto, scope del service worker e íconos (Fase 6).

### R-02 · Enrutamiento · Rutas al recargar

- **Fecha:** —
- **Síntoma esperado:** al recargar o abrir un enlace directo, GitHub Pages devuelve 404.
- **Causa raíz:** Pages no reescribe rutas del servidor; solo sirve archivos existentes.
- **Solución aplicada:** — (prevención)
- **Prevención:** usar `HashRouter`; no depender de rutas limpias con la History API.

### R-03 · PWA · Caché obsoleto del service worker

- **Fecha:** — (mitigado en el Paso 25, 17 dic 2026)
- **Síntoma esperado:** ella sigue viendo una versión vieja después de publicar una actualización.
- **Causa raíz:** precache sin versionado ni aviso de actualización; `index.html` cacheado indefinidamente.
- **Solución aplicada:** mitigado en el Paso 25: caché versionada con hash del build, navegación red-primero con actualización de `index.html`, aviso «Hay una versión nueva de Journal.» / «Actualizar», activación automática al reabrir y limpieza de cachés viejas al activar (ver «Service worker y funcionamiento sin conexión (Paso 25)»). En el Paso 29 (19 dic 2026) se corrigió que la primera instalación mostrara el aviso en WebKit y se conservó la caché pública de la cáscara al cerrar sesión para poder abrir sin conexión tras volver a entrar.
- **Prevención:** mantener el versionado por contenido del build, no cachear `index.html` de forma permanente y verificar la limpieza de cachés viejas al activar.

### R-04 · iOS · Sesión separada en modo standalone

- **Fecha:** —
- **Síntoma esperado:** inicia sesión en Safari, instala la app y la app le pide login otra vez; un enlace mágico abre en el contexto equivocado.
- **Causa raíz:** la app agregada a la pantalla de inicio tiene almacenamiento separado del de Safari.
- **Solución aplicada:** — (prevención)
- **Prevención:** login por contraseña dentro de la app; sin enlace mágico; orden recomendado: instalar primero, iniciar sesión después; probar en iPhone real.

### R-05 · iOS Safari · Altura de viewport

- **Fecha:** —
- **Síntoma esperado:** contenido tapado por las barras de Safari, cortado o con saltos al aparecer y desaparecer la barra.
- **Causa raíz:** `100vh` no refleja la altura visible real con la barra dinámica de Safari.
- **Solución aplicada:** — (prevención)
- **Prevención:** usar `dvh`/`svh`, respetar `env(safe-area-inset-*)` y probar en vertical y horizontal.

### R-06 · iOS Safari · Zoom en campos pequeños

- **Fecha:** —
- **Síntoma esperado:** al enfocar un campo, Safari hace zoom y descoloca la pantalla.
- **Causa raíz:** campos con `font-size` menor a 16 px.
- **Solución aplicada:** — (prevención)
- **Prevención:** tamaño mínimo de 16 px en todos los campos; no desactivar el zoom del usuario (accesibilidad).

### R-07 · Auth · Protección de contraseñas filtradas desactivada

- **Fecha:** 19 dic 2026
- **Síntoma esperado:** una contraseña reutilizada que aparezca en una filtración ajena podría aceptarse si coincide, sin que Supabase la contraste con HaveIBeenPwned; con el registro público cerrado el riesgo se limita a la cuenta existente.
- **Causa raíz:** el advisor de seguridad de Supabase marca `auth_leaked_password_protection` (WARN) y el MCP actual no tiene permisos para cambiar la configuración de Auth.
- **Solución aplicada:** — (pendiente manual del Paso 30; sin cambios de código). Mitigaciones actuales: registro público y usuarios anónimos desactivados, una sola cuenta, contraseña larga recomendada y mensajes de login genéricos.
- **Prevención:** activar «Leaked Password Protection» en la configuración de Auth del panel de Supabase antes del lanzamiento; usar una contraseña única guardada en un gestor y considerar 2FA más adelante.
