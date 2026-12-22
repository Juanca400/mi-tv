# Mi TV — app web (PWA)

Fútbol, canales de Colombia y películas gratis, con el mismo diseño de Mi Música.

## Qué trae
- **Fútbol**: canales de fútbol en vivo, marcadores y próximos partidos, y enlaces a los canales oficiales de YouTube.
- **TV**: canales públicos y de noticias de Colombia. Caracol, RCN y varios regionales se abren en su página oficial.
- **Películas**: cine de dominio público o Creative Commons de Internet Archive, con subtítulos si los trae. Recuerda dónde quedaste.
- **Mi lista**: canales y películas favoritas, guardadas en este dispositivo.
- **Agregar canal**: escribes el nombre y la dirección (señal `.m3u8` o página del canal), eliges la categoría y puedes probarla antes de guardar. En "Varios a la vez" pegas muchos, uno por línea o como lista M3U. Las señales `http` se guardan, pero se abren aparte porque el navegador no permite verlas dentro de una página `https`. Con el lápiz editas o borras los tuyos. Se guardan en este dispositivo.

## Ponerla en internet (GitHub Pages, gratis)
1. Crea un repositorio público llamado `mi-tv`.
2. "Add file" → "Upload files" → arrastra TODO el contenido de esta carpeta (incluidas `icons` y `vendor`) → "Commit changes".
3. Settings → Pages → "Deploy from a branch" → `main` / `(root)` → Save.
4. En 1-2 minutos estará en `https://TU-USUARIO.github.io/mi-tv/`.

En el iPhone: abre el enlace en Safari → Compartir → "Agregar a pantalla de inicio".

## Cambiar canales
Edita `channels.js`. Solo van señales gratuitas del propio canal, con `https`. Una señal puede dejar de funcionar si el canal cambia su dirección.

## Probarla en el PC
`python -m http.server 8765` y abre http://localhost:8765
