# Camino a App Store y Google Play (Entrenix)

Estado a 27-12-2026: **la web app funciona; la app nativa aún no está compilada ni enviada.** Las reglas de las tiendas cambian: verifica cada punto en la web oficial antes de pagar o enviar.

## 1. Antes de nada
- [ ] Nombre: buscar «Entrenix» en TMview y OEPM (clases 9, 41, 44). Si sale limpio, registrar la marca. Revisión por abogado de marcas.
- [ ] Dominio (.com / .es) y correo de soporte.
- [ ] Titular legal (autónomo o sociedad) y datos fiscales. Se rellena `IRON_LEGAL` en `js/config.js`.

## 2. Legal (lo exigen ambas tiendas)
- [ ] Política de privacidad pública (URL) y condiciones. Los borradores de la app los debe revisar un abogado.
- [ ] RGPD: datos de salud son categoría especial. Consentimiento explícito, exportar y borrar datos.
- [ ] Borrado de cuenta dentro de la app (Apple lo exige si hay cuentas).
- [ ] Aviso de salud: no es producto sanitario ni sustituye a un profesional.

## 3. Cuentas
- [ ] Apple Developer Program (≈99 $/año) y un Mac con Xcode.
- [ ] Google Play Console (pago único ≈25 $). Las cuentas personales nuevas pueden requerir una fase de pruebas cerradas con testers antes de publicar: comprobar requisito actual.

## 4. App nativa (Capacitor, ya preparado en `capacitor.config.json` y `docs/NATIVE.md`)
- [ ] `npm install`, añadir plataformas iOS y Android, sincronizar.
- [ ] Notificaciones locales nativas (para que los avisos suenen con la app cerrada).
- [ ] HealthKit / Health Connect (pasos, sueño, peso) en vez del atajo manual.
- [ ] Escáner de código de barras nativo y compartir nativo.
- [ ] Probar en iPhone y Android reales.

## 5. Cobros (PRO)
- [ ] Suscripciones digitales dentro de la app: Apple y Google exigen su sistema de compras (comisión). Ver `docs/PRO.md`.
- [ ] Stripe solo para la web.

## 6. Ficha de tienda
- [ ] Icono, capturas (iPhone y iPad / Android), descripción en español, palabras clave, categoría Salud y forma física.
- [ ] Apple: «etiquetas de privacidad» de nutrición. Google: formulario «Seguridad de los datos».
- [ ] Clasificación por edad y datos de contacto.

## 7. Envío
- [ ] TestFlight / pruebas internas, corregir fallos, enviar a revisión. La primera revisión suele tardar días y puede pedir cambios.
