// Copia solo los archivos de la app web a ./www (lo que empaqueta Capacitor). No incluye pruebas, docs ni secretos.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
rmSync('www', { recursive: true, force: true }); mkdirSync('www');
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'data', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'logo.png', 'logo-lg.png']) {
  if (existsSync(f)) cpSync(f, 'www/' + f, { recursive: true });
}
console.log('www listo');
