# Conectar IRON PROGRESS con Supabase (cuentas y sincronización)

1. Crea una cuenta en https://supabase.com y un proyecto nuevo. Región: **Frankfurt (eu-central-1)** o **Ireland**. Anota la contraseña de la base de datos.
2. En el proyecto: **SQL Editor → New query**, pega el contenido de `schema.sql` y pulsa **Run**.
3. **Project Settings → API**: copia la **Project URL** y la clave **anon public**. (No uses la `service_role`: esa nunca va en la app.)
4. En la app: **Perfil → Cuenta y sincronización → Configurar servidor**, pega la URL y la clave anon.
   Para dejarlo fijo para todos, edita `js/config.js` y rellena `url` y `anon`.
5. **Authentication → Providers → Email**: deja activada la confirmación por correo. En **URL Configuration** pon la dirección de tu app como Site URL.
6. Plan gratuito: el proyecto se pausa tras 1 semana sin actividad y no incluye copias automáticas. Antes de abrir al público, pasa a Pro o programa copias propias.

Qué se guarda: los mismos fragmentos que ya guarda la app en el dispositivo (perfil, plan, comidas, entrenos, peso). Las fotos de progreso no se suben: se quedan en el dispositivo.
Seguridad: cada fila solo la puede leer o cambiar su dueño (reglas RLS del esquema).
