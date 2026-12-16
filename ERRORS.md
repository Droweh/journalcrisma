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
