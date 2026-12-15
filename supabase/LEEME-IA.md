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
- `MAX_OUTPUT_TOKENS` (1200): longitud máxima de cada respuesta.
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
