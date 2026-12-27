# Plan FREE / PRO (borrador)

Estado: **solo diseño**. No hay cobros activos. Nada de esto está probado.

## Reparto propuesto
- **FREE**: registro de comida y entreno, programa, progreso, copias locales, informe.
- **PRO**: IA (coach, foto, voz, nevera), sincronización en la nube, vídeos, importaciones avanzadas.
  (La IA cuesta dinero por uso, por eso va en PRO.)

## Cómo cobrar (Stripe)
1. Crear producto y precio en Stripe (modo prueba primero).
2. Edge function que crea la sesión de Checkout con `client_reference_id = user.id` (clave secreta solo en el servidor).
3. `supabase/functions/stripe-webhook` (borrador) actualiza `profiles.plan` al recibir eventos firmados.
4. La app solo **lee** `profiles.plan`; nunca decide el plan por sí misma.
5. En iPhone nativo, las suscripciones digitales deben ir por compras dentro de la app de Apple (comisión). Se decide antes del lanzamiento.

## Pendiente (necesita al titular)
- Cuenta de Stripe y datos fiscales (autónomo/sociedad).
- Columnas `plan` y `plan_until` en `profiles` (migración SQL).
- Textos legales y de reembolso revisados por abogado.
- Precio y límites del plan gratuito.
