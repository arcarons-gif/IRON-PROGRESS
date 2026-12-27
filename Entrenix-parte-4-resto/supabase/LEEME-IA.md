# CAMBIAR LA IA A OPENAI (ChatGPT API)

Importante: una suscripción de ChatGPT (Plus, etc.) NO incluye la API. La API se factura aparte, con saldo en platform.openai.com. Tu clave de la API es distinta de tu cuenta de ChatGPT.

1. Entra en https://platform.openai.com → API keys → **Create new secret key**. Copia la clave (empieza por `sk-`). No la pegues en el chat con nadie.
2. En platform.openai.com → Billing: añade saldo y activa un **límite mensual de gasto** (Limits). Empieza con poco.
3. En Supabase → Edge Functions → **Secrets**, añade:
   - `OPENAI_API_KEY` = tu clave de OpenAI.
   - (opcional) `AI_MODEL` = modelo a usar. Por defecto usa `gpt-5.4-mini`; el más barato es `gpt-5.4-nano`. Cambiarlo no requiere tocar código.
   - (opcional) `OPENAI_REASONING` = `low` si las respuestas tardan o salen vacías con modelos que razonan.
4. En Edge Functions → `ai-chat` → **Deploy** con el nuevo `supabase/functions/ai-chat/index.ts` (pega su contenido y despliega).
5. Prueba el chat y "Que lo estime Claude" en un alimento nuevo.

Si algún día quieres volver a Anthropic: pon el secreto `AI_PROVIDER` = `anthropic` y vuelve a desplegar (o borra `OPENAI_API_KEY`).
Cuando todo funcione puedes borrar el secreto `ANTHROPIC_API_KEY`.

---

# Entrenador con IA — configuración del servidor (5 pasos, sin instalar nada)

Qué hace: el chat del entrenador funciona para cualquier usuario con cuenta, sin que tenga clave propia.
Tu clave de Anthropic vive solo en el servidor. Cada usuario tiene un límite diario.
Solo sirve para el chat (entreno, nutrición y uso de la app); las demás funciones no pasan por aquí.

## 1. Clave de Anthropic
console.anthropic.com → Settings → API Keys → Create Key (empieza por `sk-ant-`).
En Billing añade saldo (5 $ bastan para empezar) y pon un límite mensual en Billing → Limits.

## 2. Tabla de uso
Supabase → SQL Editor → New query → pega TODO `supabase/ai.sql` → Run.

## 3. Crear la función
Supabase → Edge Functions → Deploy a new function → **Via Editor**.
Nombre: `ai-chat` (exactamente así).
Borra el código de ejemplo, pega TODO `supabase/functions/ai-chat/index.ts` y pulsa **Deploy**.

## 4. Guardar tu clave como secreto
Edge Functions → **Secrets** (o Project Settings → Edge Functions → Secrets) → Add new secret:
- `ANTHROPIC_API_KEY` = tu clave `sk-ant-...`
Opcionales (si no los pones, valen los de entre paréntesis):
- `AI_MODEL` (claude-haiku-5-5): modelo; Haiku es el más barato. Sonnet 5.5 (`claude-sonnet-5-5`) responde mejor y cuesta más.
- `FREE_DAILY_LIMIT` (40): llamadas al modelo por usuario y día en el plan gratis (una pregunta suele gastar 2-3).
- `PRO_DAILY_LIMIT` (400): límite del plan de pago.
- `MAX_OUTPUT_TOKENS` (2000): longitud máxima de cada respuesta.
No hace falta crear `SUPABASE_URL` ni `SUPABASE_SERVICE_ROLE_KEY`: Supabase los pone solo.

## 5. Probar
Abre la app (GitHub Pages), entra con tu cuenta, pulsa **Entrenador → Preguntarle algo** y escribe «hola».
Si falla: Edge Functions → ai-chat → Logs.

## Plan de pago (freemium)
Para dar el plan Pro a alguien: Authentication → Users → su usuario → edita **app_metadata** (Raw App Meta Data) y pon `{"plan":"pro"}`.
Ese campo no lo puede editar el usuario. Más adelante lo automatizamos con Stripe.

## Seguridad
- La clave nunca llega al móvil ni a GitHub.
- Solo usuarios con sesión válida; el servidor fija modelo, longitud, lista de herramientas y reglas del entrenador (solo entreno y nutrición).
- La tabla de uso no es accesible desde la app (RLS sin políticas).

---
# Actualización: memoria de respuestas, 👍/👎 y tope global de gasto

Se hace UNA vez, después de que el chat ya funcione (pasos 1-5 de arriba).

## A. Nuevo SQL
Supabase → SQL Editor → New query → pega TODO `supabase/ai2.sql` → Run.
(Activa la extensión `vector`, que viene incluida y es gratis.)

## B. Actualizar la función
Edge Functions → `ai-chat` → edita el código → borra todo, pega el nuevo `supabase/functions/ai-chat/index.ts` → Deploy.
No hay que tocar los secretos.

## C. Opcionales (Secrets)
- `GLOBAL_DAILY_LIMIT` (3000): tope de llamadas al modelo por día entre todos los usuarios. Al llegar, el entrenador dice «descansa por hoy», pero las respuestas guardadas siguen funcionando.
- `FAQ_THRESHOLD` (0.92): parecido mínimo para reutilizar una respuesta. Más alto = más estricto.

## Cómo funciona
1. Solo se usa la memoria en el PRIMER mensaje de una conversación y si no es personal (sin «mi», «hoy», números, órdenes como «cambia», «apunta»…).
2. Si hay una respuesta guardada parecida, se devuelve gratis.
3. Si no, la IA responde sin datos personales y, si es una pregunta general, se guarda para todos.
4. Cada respuesta tiene 👍/👎. Con varios 👎 deja de servirse.

## Revisar y retirar respuestas
Table Editor → `ai_faq`: columnas `q`, `a`, `hits` (veces servida), `up`, `down`.
Para retirar una: pon `approved` = false. Puedes editar `a` para corregirla.

## Límite de gasto
En el proveedor que uses (OpenAI: platform.openai.com → Billing → Limits; Anthropic: console.anthropic.com → Configuración → Límites) pon un límite mensual. No actives la recarga automática al principio.
