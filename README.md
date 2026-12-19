# Journal privado

Journal personal privado, de un solo usuario. React + Vite + TypeScript publicado en GitHub Pages; Supabase para autenticación, base de datos y archivos.

- Página publicada: https://droweh.github.io/journalcrisma/
- Documentación: [PLAN.md](PLAN.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [ERRORS.md](ERRORS.md) · [AGENTS.md](AGENTS.md)
- Mantenimiento (respaldos, dependencias y pausa del plan gratuito): [ARCHITECTURE.md](ARCHITECTURE.md#mantenimiento-paso-32)

## Desarrollo

```bash
npm install
npm run dev
npm run build
```

Copia `.env.example` a `.env.local` con la URL y la clave pública del proyecto Supabase. En GitHub Actions esas variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) se toman de las variables del repositorio.
