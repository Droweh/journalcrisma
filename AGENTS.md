# AGENTS.md — Instrucciones para el asistente

## Antes de implementar

1. Leer `ERRORS.md` para no repetir errores anteriores.
2. Leer `PLAN.md` para saber el paso actual.
3. Leer `ARCHITECTURE.md` para entender cómo encaja el cambio.
4. Si el cambio toca un módulo existente, revisar sus callers, pruebas y configuración antes de editar.

## Disciplina del plan

- Seguir el plan al pie de la letra: respetar el orden, no saltar pasos, un paso a la vez.
- Avisar al completar cada paso y detenerse ahí.
- Tachar un paso en `PLAN.md` solo cuando su entregable exista y haya sido verificado.
- No avanzar más allá de una decisión pendiente hasta que esté resuelta.
- Si el plan necesita un cambio, proponerlo con el motivo y esperar aprobación antes de modificar `PLAN.md`.
- Al terminar un cambio, actualizar `ARCHITECTURE.md` si modificó la estructura.
- Si aparece un error nuevo, registrarlo en `ERRORS.md` con su solución y prevención.

## Seguridad innegociable

- Nunca exponer claves secretas (`service_role`/`sb_secret_…`) en el frontend, el repositorio ni el historial de Git. En el navegador solo va la clave pública (`publishable`/`anon`).
- Nunca desactivar RLS ni crear políticas permisivas «para probar».
- Nunca guardar contenido de entradas en logs ni en mensajes de error.
- Los buckets de archivos son privados; mostrar adjuntos solo con URLs firmadas temporales.
- No incluir datos reales en el repositorio ni en capturas.
- Validar en el límite de confianza (formularios, archivos) sin confiar en el cliente para permisos.

## Convenciones del proyecto

- **Idioma:** documentación, interfaz y mensajes en español; identificadores de código en inglés.
- **Nombres:** componentes React en `PascalCase` (`EntryEditor.tsx`), hooks `useAlgo`, funciones y variables `camelCase`, tablas y columnas de Postgres en `snake_case`, constantes `UPPER_SNAKE`.
- **Estructura de carpetas:** `src/features/<módulo>/` para lógica por dominio, `src/components/` para piezas compartidas, `src/lib/` para utilidades y clientes, `public/` para estáticos de la PWA, `.github/workflows/` para despliegue.
- **Fechas:** ISO 8601 en datos; formato local solo al mostrar. La fecha de la entrada es `entry_date` (día local), no `created_at`.
- **Dependencias:** no agregar una dependencia nueva sin justificar; preferir lo ya instalado o la plataforma.
- **Comentarios:** solo el porqué que el código no puede mostrar, en una línea.
- **Commits:** mensajes cortos en español, en imperativo.
- **Repositorio:** Git en la rama `main`, remoto `origin` = `Droweh/journalcrisma`; cada push a `main` publica en https://droweh.github.io/journalcrisma/ vía GitHub Actions.

## Estado actual

- Fase 0 completada (documentación).
- Fase 1 completada (Pasos 1–3): alcance MVP, journal de una sola cuenta y dirección visual «cálido de cuaderno».
- Fase 2 completada (Pasos 4–6): React + Vite + TypeScript, repo/Actions/Pages y proyecto Supabase `ejljkeqdevczmpabedlp` conectado a la página de prueba.
- Fase 3 completada (Pasos 7–11): login por correo + contraseña larga, sin enlace mágico/Google/OTP en el MVP y 2FA aplazada; esquema de base de datos; tablas `entries`, `tags` y `entry_tags` con RLS activo, bucket privado `attachments` y prueba de aislamiento superada; login, sesión persistente, expiración y cierre con limpieza local funcionando; decisión de no cifrado extremo a extremo y ruta de migración documentadas en `ARCHITECTURE.md`.
- Fase 4 completada (Pasos 12–16): mapa de pantallas en `ARCHITECTURE.md`; Markdown confirmado; `HashRouter` con guardia de sesión; editor con formato básico, vista previa, ánimo, etiquetas, autoguardado y borradores locales recuperables; línea de tiempo con tarjetas; vista de entrada con Markdown y borrado confirmado; calendario mensual con días marcados; búsqueda con filtros por etiqueta y ánimo en la URL; navegación inferior y Ajustes con correo, cierre de sesión y exportación completa en Markdown/JSON (paginada, solo del dueño, sin descargas parciales); tabla `attachments` con RLS, fotos comprimidas en el navegador, galería con URLs firmadas de 15 min y borrado de objetos del bucket.
- Fase 5 completada (Pasos 17–19): sistema de diseño con tokens CSS claro/oscuro (contraste AA), tipografía Fraunces/Inter, tema `system`/`light`/`dark` persistente con limpieza al cerrar sesión y componentes base `Button`, `Field`, `Card`, `Modal` y `EmptyState`; todas las pantallas migradas, confirmaciones en `Modal`, selector de tema y tamaño de letra (`journalcrisma:font-size`) en Ajustes; interfaz responsive móvil primero (base de 16 px, controles táctiles ≥44 px, navegación inferior fija, modales en hoja inferior, rejillas y filtros adaptables) verificada de 320 px a escritorio sin desbordes; pulido con transiciones suaves desactivadas con `prefers-reduced-motion`, estados vacíos y errores amables, bienvenida cálida, enlace «Saltar al contenido» y foco visible por teclado.
- Fase 6 en curso (Pasos 20–25 hechos): línea base de compatibilidad documentada en `ARCHITECTURE.md` («Compatibilidad (Paso 20)»): iOS/iPadOS 16.4+ (Safari 16.4+) e Android Chrome 111+; `build.target` fijado en `vite.config.ts` a `chrome111`/`edge111`/`firefox114`/`safari16.4` y auditoría de funciones modernas (la más reciente exige Safari 15.4/Chrome 92). Responsive Safari en `ARCHITECTURE.md` («Responsive Safari y teclado virtual (Paso 21)»): viewport `viewport-fit=cover`/`interactive-widget=resizes-content` y `100dvh`, zonas seguras `env(safe-area-inset-*)` en página/cabecera/navegación/modal, login centrado con márgenes automáticos sin recortes en horizontal, hook `useKeepActiveFieldVisible` con `visualViewport` y textarea del editor acotada en `dvh`, campos ≥16 px, `touch-action: manipulation` y hover solo con `(hover: hover)`; verificado en Chromium en 8 viewports × claro/oscuro, con zonas seguras y teclado simulados. Identidad de app en `ARCHITECTURE.md` («Identidad de app (Paso 22)»): manifiesto `public/manifest.webmanifest` con nombre «Journal privado», nombre corto «Journal», `theme_color`/`background_color` `#F6F0E4`, `display: standalone`, `start_url`/`scope`/`id` `/journalcrisma/`; íconos PNG 192/512/maskable y `apple-touch-icon.png` 180; pantalla de arranque inline clara/oscura que se retira al montar React; verificado en Chromium (65/65). Comportamiento standalone en `ARCHITECTURE.md` («Comportamiento como app standalone (Paso 23)»): navegación propia (inferior + «Volver» con retorno seguro), enlaces internos hash sin recargas, `overscroll-behavior: none` en `html`/`body` contra rebote y pull-to-refresh, y barra de estado/tema dinámica (`default`/`black-translucent`, `theme-color`); verificado en móvil táctil (128/128). Autenticación en la app instalada en `ARCHITECTURE.md` («Autenticación en la app instalada (Paso 24)»): almacenamiento separado de Safari en iOS (instalar primero y luego iniciar sesión), solo correo + contraseña sin enlace mágico/OTP/Google, access token de 1 h con refresco automático y refresh token persistente en `localStorage`, expiración con aviso «Tu sesión venció» y retorno a la ruta pedida, y cierre de sesión que limpia todo; verificado en Chromium con perfil persistente (54/54). Service worker y modo sin conexión en `ARCHITECTURE.md` («Service worker y funcionamiento sin conexión (Paso 25)»): `public/sw.js` rellenado en el build por `vite.config.ts` con versión hash y precarga de la cáscara, red-primero para navegación y caché-primero para recursos propios sin cachear Supabase/Google Fonts, cachés viejas eliminadas al activar, aviso «Hay una versión nueva de Journal.» / «Actualizar» (`UpdateNotice`) y activación automática al reabrir si no se pulsa, borradores locales sincronizados al abrir/recuperar conexión/visibilidad sin duplicados (sin Background Sync), restauración de sesión sin conexión con token vencido y refresco al reconectar, `navigator.storage.persist()` tras login y cierre de sesión inmediato incluso sin conexión; verificado en Chromium con perfil persistente (88/88 + 5/5 extra). Pendiente manual: confirmar persistencia de sesión, apertura sin conexión y actualización en el iPhone real.
- Siguiente paso: Paso 26 (Fase 6) — guía de instalación dentro de la app: pantalla amigable en iOS (Compartir → «Agregar a pantalla de inicio»), ocultarla si ya está instalada, versión Android con instalación directa y recomendación de instalar desde Safari antes de iniciar sesión; entregable: ella puede instalarla sin ayuda.
- Pendiente manual de panel Supabase antes del lanzamiento: configurar SMTP propio (registro público desactivado y Site URL/redirect ya configurados; ver `ARCHITECTURE.md`, Paso 6).
- Pendiente manual de dispositivos reales: confirmar modelo y versión de iOS del iPhone de ella (debe ser iOS 16.4 o superior) y concretar equipos reales iPad/Android para las pruebas de la Fase 6.
- Código: SPA React con login por contraseña, guardia de sesión y journal funcional para crear, leer, editar, borrar, filtrar, buscar, adjuntar fotos y exportar todo en Markdown o JSON; con sistema de diseño base (tokens claro/oscuro, tipografía y componentes reutilizables), pulido accesible, ajustes responsive para Safari (viewport dinámico, zonas seguras, teclado virtual, campos ≥16 px y táctil ≥44 px), identidad de app instalable (manifiesto, íconos y pantalla de arranque), comportamiento standalone (navegación y «Volver» propios, sin rebote ni recarga gestual, barra de estado coherente), sesión persistente con refresco automático dentro de la app instalada y funcionamiento sin conexión (service worker versionado con aviso de actualización, borradores locales sincronizados, almacenamiento persistente y cierre de sesión inmediato); instalación guiada y pulido de diseño final pendientes.
