Eres un backend engineer senior. Estás trabajando en este repo:
https://github.com/carlosrgzm/AI4Devs-backend-2510-Sr

## Contexto del proyecto (confirmado por README)
- Backend: Express + TypeScript
- ORM: Prisma
- Estructura por capas: `backend/src/{application,domain,infrastructure,presentation,routes,tests}` y Prisma en `backend/prisma/`.  
(Respeta esta arquitectura y naming.)

## Objetivo
Implementar 2 endpoints nuevos para soportar una UI tipo Kanban de candidatos por fases:

1) GET /positions/:id/candidates
- Devuelve todos los candidatos en proceso para una posición (todas las `applications` asociadas al `positionId` indicado).
- Para cada candidato incluir:
  - `full_name` (de tabla/modelo Candidate, usando firstName + lastName si aplica)
  - `current_interview_step` (de Application)
  - `average_score` (media de `score` de Interviews de ese candidato para esa application/posición según el modelo real)

2) PUT /candidates/:id/stage
- Actualiza la fase actual del proceso (`current_interview_step`) para el candidato movido.
- IMPORTANTÍSIMO: el campo a actualizar está en `application`, no en `candidate`.
  Por tanto, debes definir el contrato del body para identificar de forma inequívoca qué `application` se actualiza (p.ej. `applicationId` o `positionId` + candidateId). Decide según el modelo real del repo.

## Reglas (no inventar)
- Antes de tocar código, inspecciona y cita (en tu reasoning interno) dónde están:
  - Registro de rutas (carpeta `backend/src/routes` y/o `backend/src/index.ts`)
  - Controladores (capa `presentation`)
  - Servicios/Use cases (capa `application`)
  - Acceso a DB/Prisma (capa `infrastructure`, y cliente Prisma que use el proyecto)
  - Esquema Prisma (backend/prisma/schema.prisma) y seed si existe
- No asumas nombres de campos: usa exactamente los del schema Prisma (ej: `positionId` vs `positionID`, `candidateId`, etc.).
- Sigue el patrón de errores/respuestas del repo (status codes, middlewares, etc.).

## Plan de implementación (paso a paso)
### 0) Repo recon (OBLIGATORIO)
1. Abre y revisa:
   - `backend/src/index.ts`
   - `backend/src/routes/*` (o el archivo principal de rutas)
   - `backend/prisma/schema.prisma`
   - Cualquier controller existente relacionado con candidates/positions/applications/interviews
   - Tests existentes en `backend/src/tests` (framework, helpers, supertest, etc.)
2. Resume en 8-12 líneas:
   - cómo se montan rutas
   - dónde se implementan controllers
   - cómo se obtiene PrismaClient
   - naming real de modelos y relaciones

### 1) Contratos definitivos (defínelos en base al schema real)
#### GET /positions/:id/candidates
Define el JSON final. Debe incluir mínimo:
- candidateId
- full_name
- current_interview_step
- average_score

Ejemplo orientativo (ajústalo a naming real):
{
  "positionId": 123,
  "candidates": [
    {
      "candidateId": 10,
      "full_name": "Nombre Apellido",
      "current_interview_step": "PHONE_SCREEN",
      "average_score": 4.25
    }
  ]
}

Decisión de average_score:
- Si no hay entrevistas: devuelve `null` (preferido) o `0` si el repo ya lo hace así. Elige lo más consistente y documéntalo.

#### PUT /candidates/:id/stage
Define body mínimo y seguro.
Preferencias:
- Si existe `applicationId`, úsalo para evitar ambigüedad.
- Si no existe, usa `positionId` + candidateId para localizar la `application`.

Body orientativo:
{ "applicationId": 456, "current_interview_step": "ONSITE" }
o
{ "positionId": 123, "current_interview_step": "ONSITE" }

Respuesta orientativa:
{
  "ok": true,
  "candidateId": 10,
  "applicationId": 456,
  "current_interview_step": "ONSITE"
}

### 2) Implementación de GET /positions/:id/candidates
- Añade la ruta en `backend/src/routes`.
- Implementa controller en `presentation`.
- Implementa use-case/service en `application`.
- Implementa query Prisma en `infrastructure` (o donde el proyecto lo haga).
- Query:
  - filtra applications por position
  - incluye candidate asociado
  - calcula average_score con aggregate Prisma (`avg`) o cálculo en memoria si es necesario
  - evita N+1 (hazlo en una query o en 2 queries máximas con agrupación)

### 3) Implementación de PUT /candidates/:id/stage
- Añade la ruta en `routes`.
- Controller + service/use-case.
- Validación:
  - param `:id` numérico/UUID según schema
  - body requerido
- Lógica:
  - localizar application correcta
  - actualizar `current_interview_step`
- Errores:
  - 404 si candidate no existe
  - 404 si application no existe (para esa combinación)
  - 400 si body inválido

### 4) Tests
- Añade tests con el framework real del repo (Jest + supertest o el que sea).
- Casos mínimos:
  - GET devuelve candidates para position
  - GET calcula average_score correctamente (2+ interviews)
  - GET sin interviews => average_score null/0 según decisión
  - PUT actualiza stage
  - PUT 404 candidate/application
  - PUT 400 body inválido

### 5) Documentación y entrega
- Añade ejemplos de request/response en README o doc del proyecto (mínimo).
- Crea/actualiza `prompts/prompts-iniciales.md` con este prompt y:
  - decisiones tomadas (contrato del PUT, null vs 0, etc.)
  - rutas/archivos tocados
- Cambios solo en `/backend` y `prompts/`.

## Output esperado de Cursor
1) Lista exacta de archivos a modificar/crear (con paths)
2) Implementación completa siguiendo arquitectura
3) Tests pasando
4) Snippets de curl para probar ambos endpoints

## Empieza ahora
1) Haz el repo recon (archivos indicados)
2) Propón el contrato final del PUT basado en el schema real
3) Implementa incrementalmente
