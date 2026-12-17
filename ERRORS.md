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

- **Fecha:** —
- **Síntoma esperado:** ella sigue viendo una versión vieja después de publicar una actualización.
- **Causa raíz:** precache sin versionado ni aviso de actualización; `index.html` cacheado indefinidamente.
- **Solución aplicada:** — (prevención)
- **Prevención:** versionar la caché, mostrar aviso de «hay una versión nueva», no cachear `index.html` de forma permanente y limpiar cachés viejas al activar.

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
