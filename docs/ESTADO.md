# Estado de IRON PROGRESS (25-12-2026)

## Hecho y probado con simulaciones (no en dispositivo real)
- Hoy / Entreno / Nutrición / Progreso / Perfil; sesión en vivo con progresión.
- Nutrición: indicador del día, botón «¿Qué estoy comiendo?», comida según la hora, foto del plato, voz, frigorífico, menús, recetas, despensa, compra.
- Bases de datos: Open Food Facts (Search-a-licious + respaldo), NIH DSLD (suplementos), catálogo de 685 ejercicios (free-exercise-db, Unlicense).
- Micronutrientes con «desconocido» (nunca 0). Alcohol (UBE, límite semanal, comparación con el sueño; sin niveles «seguros»).
- Modos de vida (vacaciones, ocio, viaje, trabajo, recuperación) con vuelta progresiva y sesión corta. Nunca sobrescriben tus objetivos habituales.
- Diario, analíticas y Apple Salud (pegado desde Atajos). Copias con checksum y restauración verificada.
- Vídeos propios por ejercicio (solo en el dispositivo). Idioma EN beta parcial.
- Comparado con Hevy/Strong/MacroFactor/Cronometer: drop sets y al fallo, aviso de récord en vivo, escáner de código de barras (cámara), ayuno intermitente, favoritos y más usados, índice de fuerza.
- USDA FoodData Central (alimentos genéricos con micronutrientes): construido sin poder verificar la API real; clave DEMO_KEY o propia.
- Cuentas y sincronización (Supabase), IA vía proxy en servidor, panel de administración, textos legales en BORRADOR.
- Capacitor preparado (`docs/NATIVE.md`).

## No verificado
- Escáner con cámara real, aviso de récord con vibración, Teclado real en iPhone, Atajos de Apple Salud, respuestas reales de NIH/Open Food Facts, compilación nativa, precisión de IA/foto.

## Pendiente (depende de ti)
- Subir el zip, ejecutar `ai2.sql` y `admin.sql`, rellenar `IRON_LEGAL` en `js/config.js`, revisión legal, revocar claves pegadas antes.
- Nativo: Mac + Apple Developer (HealthKit), Health Connect, Strava, Arboleaf.
- USDA FoodData Central (clave en el servidor), nombre comercial y marca, Stripe/PRO, RGPD definitivo.

## Nombre comercial: cambiado a ENTRENIX (27-12-2026)
La app se llama ahora **Entrenix** (antes IRON PROGRESS, que ya existía en la App Store). Las copias antiguas siguen pudiéndose restaurar. Entrenix NO está verificado en TMview/OEPM: hacerlo antes de lanzar.

## Aviso anterior (25-12-2026)
Ya existe en la App Store de iPhone una app llamada «Iron Progress» (desarrollador Jürgen Brischar, ironprogress.app) en la misma categoría (entrenamiento de fuerza). Antes de lanzar comercialmente hay que cambiar de nombre o consultar a un abogado de marcas (EUIPO/OEPM). Para uso personal no hay problema.

## Pendiente (puedo hacerlo yo)
- Traducción completa ES/EN, correlaciones con el rendimiento, biblioteca de vídeos propia a gran escala.

### Nombres candidatos (búsqueda web, no es registro de marca)
- **Fuerzia**, **Forjia**, **Entrenix**: sin coincidencia exacta encontrada.
- Cercanos: Fuertafit, Fuerza Alien, Fuerzamigos (barritas, EE. UU.), Forj / Forjum / Forji, EntrenAI, Entrena-t, Entrenaya.
- Menos saturados: Entrenix y Fuerzia. Forjia es el más cercano a un competidor (Forj).
- Pendiente: búsqueda formal OEPM/EUIPO (clases 9, 41, 44) o abogado de marcas.
