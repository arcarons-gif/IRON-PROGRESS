# App nativa (iPhone y Android) con Capacitor

Estado: **andamiaje preparado, sin probar en dispositivos reales.** La PWA sigue siendo la versión principal.

## Qué hace falta
- iPhone: Mac con Xcode y cuenta de Apple Developer (99 €/año).
- Android: Android Studio y cuenta de Google Play (pago único de 25 USD).
- Node.js 20 o superior.

## Pasos
1. `npm install`
2. `npm run cap:add:ios` (y/o `npm run cap:add:android`) — solo la primera vez.
3. `npm run cap:ios` abre Xcode (o `npm run cap:android`).
4. Probar en el simulador y en un dispositivo real.

## Tus datos
Los datos de la PWA viven en IndexedDB del navegador y **no se trasladan solos** a la app nativa (es otro almacén).
Antes de instalar la app nativa: Perfil → Copia de seguridad → exportar; en la app nativa: Perfil → Importar copia.
La importación verifica la huella del archivo y deshace el cambio si algo falla.

## HealthKit y Health Connect (fase 2)
Se añaden como plugins de Capacitor cuando se empiece esa fase. Hay que:
- elegir y auditar un plugin mantenido (HealthKit para iOS, Health Connect para Android) y revisar su licencia;
- declarar los permisos de lectura que se usen (pasos, sueño, peso, frecuencia cardíaca…) y los textos de uso en Info.plist / manifiesto;
- cumplir las normas de Apple y Google para datos de salud (política de privacidad, finalidad, sin uso publicitario);
- mapear los datos a `js/health-records.js` conservando fuente, identificador original y unidad.
No se ha implementado todavía.

## Antes de publicar
Cambiar `appId` por el definitivo (cuando el nombre comercial esté decidido y comprobado), iconos y capturas de tienda, política de privacidad, y la ficha de privacidad de datos de la App Store.
