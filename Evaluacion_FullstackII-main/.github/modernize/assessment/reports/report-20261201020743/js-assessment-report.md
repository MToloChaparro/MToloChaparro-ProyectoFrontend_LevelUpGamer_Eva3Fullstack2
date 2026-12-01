# Evaluación del frontend Level-Up Games

- **Fecha:** 2026-12-01 02:07 UTC
- **Alcance:** frontend React/Vite del repositorio. El backend se comprobó únicamente mediante sus endpoints locales.
- **Resultado general:** funcional, compilable y levantado correctamente después de los cambios.

## Evidencia de ejecución

| Comprobación | Resultado |
|---|---|
| `npm run lint` | Correcto |
| `npm run build` | Correcto |
| `npm test -- --single-run` | 75 pruebas exitosas |
| Cobertura | Statements 83.90%, branches 67.61%, functions 76.08%, lines 86.30%; todos los umbrales configurados pasan |
| `npm audit --omit=dev` | 0 vulnerabilidades en dependencias de producción |
| `npm audit` | 0 vulnerabilidades conocidas |
| Catálogo local `GET /api/v1/productos` | HTTP 200; 14 productos. CORS permite `http://localhost:5173` |

Karma sirve ahora los recursos bajo `public/`; las imágenes de prueba apuntan a recursos existentes y la última ejecución no reportó 404.

## Dependencias

Se corrigió el hallazgo moderado `CVE-2026-118764` de `minimatch` con cambios compatibles con la batería del proyecto:

- `eslint` pasó de 10.13.0 a 10.16.0 y el lockfile resolvió `minimatch` a 11.0.10.
- `karma-webpack` pasó de 5.0.1 a 5.0.0, que utiliza `minimatch` 3.1.5, fuera del rango afectado.
- La auditoría y el escaneo final no encontraron vulnerabilidades conocidas.

No se ejecutó `npm audit fix --force`. Otras actualizaciones detectadas por npm-check-updates quedaron fuera del alcance porque no eran necesarias para corregir estos problemas.

## Hallazgos y recomendaciones

1. **Configuración portable — resuelto:** `.env` se conserva localmente, pero dejó de versionarse; se agregó `.env.example` y el fallback del cliente usa `http://localhost:8081/api/v1`. La guía explica cómo cambiar el puerto y arrancar con `npm run dev`.
2. **Restauración de sesión — resuelto:** los errores de red ya no parecen un cierre de sesión; la ruta privada informa el problema y permite reintentar sin borrar el token.
3. **Recursos en pruebas — resuelto:** Karma sirve `public/` y los datos de prueba usan imágenes existentes.
4. **Tokens en almacenamiento del navegador — pendiente de decisión arquitectónica:** el frontend mantiene los tokens en `localStorage`. Migrar a cookies `HttpOnly` requiere soporte del backend; no se cambió unilateralmente el contrato de autenticación.

## Próximos pasos sugeridos

1. Si se desea dejar de exponer tokens a JavaScript, coordinar con el backend un flujo de cookies `HttpOnly` y validar CORS/CSRF.
2. Mantener la URL de API y los orígenes CORS configurados por entorno en cada máquina o despliegue.
