# HAZ RUI-DO LIVE · Landing + panel de registros

Prototipo de propuesta para el evento presencial **HAZ RUI-DO LIVE** de Rui Machalele.

## Archivos

- `index.html`: landing de registro. Pide nombre, correo y teléfono para apartar un lugar gratis y, al terminar, ofrece de forma opcional el acceso VIP (libro *Haz que suceda* + 30 min de preguntas y respuestas con Rui antes del evento).
- `crm.html`: panel de registros. Muestra cifras, embudo de seguimiento, búsqueda y filtros, y un perfil por persona con datos editables, historial y notas del vendedor. Exporta a CSV. Se entra desde el botón "Panel de registros" al pie de la landing.
- `datos.js`: almacén compartido entre la landing y el panel.
- `fondo.js`: fondo de seda animado (WebGL) del hero y del cierre. Adaptado del componente [Silk Shader Hero Background](https://21st.dev/@kedhareswer/components/silk-mesh-shader-hero) de 21st.dev, con los colores de la marca. Se pausa fuera de pantalla y respeta la opción de reducir movimiento.
- `img/`: fotos de Rui y su firma.

## Cómo probarlo

Abre `index.html` en Chrome o Edge, registra a alguien y entra al panel desde el botón al pie de la página. También puedes publicarlo con GitHub Pages o Vercel: es HTML estático, sin build.

## Importante (prototipo)

- El panel **no tiene contraseña**.
- Los registros se guardan en el `localStorage` del navegador: cada navegador ve solo sus propios registros. Para producción, conecta las funciones de `datos.js` a un backend o CRM real (por ejemplo, GoHighLevel, que ya usa ruimachalele.com).
- La fecha, la sede y el precio VIP están por confirmar. Se editan en el objeto `EVENTO` de `index.html`.

## Desplegar en Vercel

1. En Vercel: **Add New → Project → Import** este repositorio.
2. Framework Preset: **Other**. Sin build command ni output directory (déjalos vacíos).
3. Deploy.

`vercel.json` deja las rutas limpias (`/` para la landing y `/crm` para el panel), oculta el panel a los buscadores y guarda en caché las imágenes. Cada push a `main` vuelve a desplegar solo.
