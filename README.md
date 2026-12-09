# BellaBeauty · Tienda de maquillaje

Una tienda de maquillaje online con una estética romántica en tonos rosas. Proyecto estático construido con HTML, CSS y JavaScript, sin dependencias de compilación.

## 🌐 Demo

- **Sitio publicado:** https://bellabeauty-ximena.netlify.app
- **Repositorio:** https://github.com/ximenasilvaandrade0230-jpg/bellabeauty

## ✨ Características

- Diseño responsive (escritorio, tablet y móvil) con tipografía editorial Cormorant Garamond + Jost.
- Hero con ilustraciones SVG propias y animaciones suaves.
- Catálogo de 8 productos con filtros por categoría (labios, ojos, rostro y brochas).
- Carrito lateral funcional: añadir, cambiar cantidades, eliminar, subtotal y barra de envío gratis.
- Persistencia del carrito en `localStorage`.
- Lista de favoritos interactiva.
- Menú móvil accesible y cierre con tecla `Escape`.
- Newsletter con validación de correo.
- Animaciones de entrada con `IntersectionObserver` y soporte de `prefers-reduced-motion`.
- Accesibilidad: foco visible, etiquetas ARIA, navegación por teclado y enlace para saltar al contenido.

## 📁 Estructura

```
BellaBeauty/
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── script.js
└── README.md
```

## 🚀 Cómo ejecutarlo

Abre directamente `index.html` en el navegador o sirve la carpeta con cualquier servidor estático:

```bash
npx serve .
```

## 🧪 Pruebas

La página se verificó con Playwright en escritorio y móvil:

- 35/35 comprobaciones superadas.
- Sin errores de JavaScript ni de consola.
- Sin desbordamiento horizontal en 1440, 1024, 768, 390 y 360 px.
- Carrito, filtros, newsletter, favoritos y menú móvil probados de extremo a extremo.
- Contraste de texto revisado (WCAG AA).

## 🎨 Paleta

| Color | Uso |
| --- | --- |
| `#fff8f9` | Fondo principal |
| `#fbe2ea` | Rosas suaves |
| `#c95b7e` | Rosa principal |
| `#7f2c49` | Vino profundo |
| `#c9a24b` | Detalles dorados |

---

Hecho con cariño y mucho rosa.
