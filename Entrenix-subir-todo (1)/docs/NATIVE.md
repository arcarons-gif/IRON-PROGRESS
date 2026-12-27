# App nativa de Entrenix (iPhone y Android) con Capacitor

Estado: **andamiaje preparado. El proyecto de Android se genera y los iconos/pantalla de inicio se crean solos (probado en un ordenador de pruebas). Nada se ha probado en un móvil real y iOS no se ha generado (necesita un Mac).**

## Qué hace falta
- iPhone: Mac con Xcode y cuenta de Apple Developer (≈99 $/año).
- Android: Android Studio y cuenta de Google Play (pago único ≈25 $).
- Node.js 20 o superior.
- `appId` provisional: `es.entrenix.app` (en `capacitor.config.json`). Cámbialo por el definitivo ANTES de crear las cuentas de tienda: no se puede cambiar después de publicar.

## Pasos (la primera vez)
1. `npm install`
2. `npm run cap:add:ios` y/o `npm run cap:add:android`
3. `npm run assets` (genera iconos y pantalla de inicio desde `resources/`)
4. `npm run patch:native` (añade los textos de permisos de cámara, micrófono y fotos; revisa el resultado)
5. `npm run cap:ios` (abre Xcode) o `npm run cap:android` (abre Android Studio)
6. Probar en simulador y en un móvil real.

## Qué cambia en la versión nativa
- **Avisos:** usan notificaciones locales nativas y suenan con la app cerrada (se programan los 14 días siguientes, máximo 60; se reponen al abrir la app).
- El escáner de código de barras con foto funciona mejor en nativo (en iPhone Safari el navegador no trae detector).

## Tus datos
Los datos de la web viven en IndexedDB del navegador y **no pasan solos** a la app nativa. Antes de instalarla: Perfil → copia de seguridad → exportar; en la nativa: importar.

## Pendiente (fase 2)
HealthKit y Health Connect (plugin mantenido y auditado, permisos y textos de uso, política de privacidad). Ver `docs/TIENDAS.md`.
