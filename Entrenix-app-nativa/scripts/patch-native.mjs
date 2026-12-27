// Ejecutar UNA vez después de `npm run cap:add:ios` / `cap:add:android` (y tras cada `npx cap add`).
// Añade los textos de permisos que exigen Apple y Google. BORRADOR sin probar en dispositivo: revisa el resultado.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const IOS = 'ios/App/App/Info.plist', AND = 'android/app/src/main/AndroidManifest.xml';
const keys = {
  NSCameraUsageDescription: 'Entrenix usa la cámara para escanear códigos de barras y fotografiar tus platos.',
  NSMicrophoneUsageDescription: 'Entrenix usa el micrófono para que puedas dictar lo que comes.',
  NSSpeechRecognitionUsageDescription: 'Entrenix usa el reconocimiento de voz para anotar lo que dictas.',
  NSPhotoLibraryUsageDescription: 'Entrenix necesita acceder a tus fotos para que puedas elegir la foto de un plato o de tu progreso.',
  NSPhotoLibraryAddUsageDescription: 'Entrenix guarda en tus fotos las imágenes que tú decidas exportar.',
};
if (existsSync(IOS)) {
  let x = readFileSync(IOS, 'utf8'), n = 0;
  for (const [k, v] of Object.entries(keys)) if (!x.includes('<key>' + k + '</key>')) { x = x.replace('</dict>\n</plist>', `\t<key>${k}</key>\n\t<string>${v}</string>\n</dict>\n</plist>`); n++; }
  writeFileSync(IOS, x); console.log('iOS: ' + n + ' textos de permisos añadidos');
} else console.log('iOS: no existe ' + IOS + ' (ejecuta antes npm run cap:add:ios)');
const perms = ['android.permission.CAMERA', 'android.permission.RECORD_AUDIO', 'android.permission.POST_NOTIFICATIONS', 'android.permission.VIBRATE'];
if (existsSync(AND)) {
  let x = readFileSync(AND, 'utf8'), n = 0;
  for (const p of perms) if (!x.includes(p)) { x = x.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`); n++; }
  writeFileSync(AND, x); console.log('Android: ' + n + ' permisos añadidos');
} else console.log('Android: no existe ' + AND + ' (ejecuta antes npm run cap:add:android)');
