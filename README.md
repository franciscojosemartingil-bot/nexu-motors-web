# Web de NEXU MOTORS

Web expositor de coches con panel para el propietario.

- **Web pública:** se publica sola con GitHub Pages cada vez que hay un cambio.
- **Panel del propietario:** https://app.pagescms.org (entrar con la cuenta de GitHub).
  Ahí se crean, editan y borran anuncios, se suben fotos y se cambian teléfono, email, horario y textos de la portada.

## Dónde está cada cosa

| Carpeta / archivo | Qué es |
|---|---|
| `contenido/coches/` | Un archivo por anuncio (lo gestiona el panel) |
| `contenido/ajustes.json` | Teléfono, WhatsApp, email, dirección, horario, textos de portada |
| `imagenes/subidas/` | Fotos que subes desde el panel |
| `imagenes/demo/` | Fotos de la portada y las secciones |
| `index.html` | Diseño de la web |
| `legal.html` | Garantía, devoluciones, aviso legal, privacidad y cookies (los datos del titular salen de `ajustes.json`) |
| `marca/` | Logos |
| `scripts/build.mjs` | Prepara la web: optimiza fotos y genera los datos |
| `.pages.yml` | Configuración del panel |
| `.github/workflows/publicar.yml` | Publicación automática |

## Probar en local (opcional, para técnicos)

```
npm install
npm run build
npx serve _site
```

## Dominio propio

Cuando tengas el dominio, crea un archivo `CNAME` en la raíz con el dominio (por ejemplo `www.nexumotors.es`),
y en GitHub ve a Settings → Pages → Custom domain. En tu proveedor de dominio añade un registro CNAME
`www` → `TU-USUARIO.github.io`.
