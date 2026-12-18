# 🎨 Plantillas de ejemplo para Elias Store

Elige un tema, copia **un bloque completo** y reemplaza el contenido de [`frontend/src/store.config.ts`](frontend/src/store.config.ts). Guarda el archivo y recarga la tienda en desarrollo. Si corres la tienda con Podman, recompila el frontend desde la raíz con `podman compose up -d --build frontend`.

Puedes cambiar el nombre, los textos y la foto de portada para cada tienda. Mantén `currency` en la moneda de los precios de Laravel. Las fotos de portada son referencias externas y puedes reemplazarlas con la URL de una foto de tu negocio.

## Circuito nocturno

Para una tienda gamer. Fondo oscuro, acento menta y fichas en cuadrícula.

```ts
export const store = {
    name: "Elias Gaming",
    headline: "Equipa tu estación de juego.",
    description: "Encuentra teclados, mouse y audio para tu setup.",
    locale: "es-MX",
    currency: "MXN",
    colors: {
        background: "#0b1120",
        paper: "#152035",
        text: "#f2f7ff",
        muted: "#b8c6dd",
        primary: "#1b3255",
        onPrimary: "#ffffff",
        accent: "#6df2c1",
        border: "#394968"
    },
    typography: {
        body: "system-ui, sans-serif",
        headings: "'Trebuchet MS', system-ui, sans-serif"
    },
    hero: {
        image: "https://images.unsplash.com/photo-1684057770946-8c75c30e28e1?auto=format&fit=crop&w=1280&q=84",
        imageAlt: "Teclado mecánico compacto sobre un escritorio de madera"
    },
    products: {
        layout: "grid",
        imageFit: "cover",
        showDescription: true,
        showStock: true
    }
};
```

## Laboratorio claro

Para accesorios y equipos de oficina. Usa una lista con fotos completas y descripciones.

```ts
export const store = {
    name: "Elias Pro",
    headline: "Accesorios para tu escritorio.",
    description: "Compara periféricos y encuentra lo que necesitas para trabajar.",
    locale: "es-MX",
    currency: "MXN",
    colors: {
        background: "#edf3fa",
        paper: "#ffffff",
        text: "#15243a",
        muted: "#475a72",
        primary: "#173a65",
        onPrimary: "#ffffff",
        accent: "#c4e3ff",
        border: "#c9d7e7"
    },
    typography: {
        body: "system-ui, sans-serif",
        headings: "'Segoe UI', system-ui, sans-serif"
    },
    hero: {
        image: "https://images.unsplash.com/photo-1707592691247-5c3a1c7ba0e3?auto=format&fit=crop&w=1280&q=84",
        imageAlt: "Mouse inalámbrico negro sobre una superficie blanca"
    },
    products: {
        layout: "list",
        imageFit: "contain",
        showDescription: true,
        showStock: true
    }
};
```

## Estudio de audio

Para audífonos y bocinas. Usa ciruela, rosa y una portada con tipografía serif.

```ts
export const store = {
    name: "Elias Audio",
    headline: "Encuentra tu sonido.",
    description: "Explora audífonos, bocinas y accesorios de audio.",
    locale: "es-MX",
    currency: "MXN",
    colors: {
        background: "#f8f2f7",
        paper: "#ffffff",
        text: "#2d1933",
        muted: "#67516e",
        primary: "#452543",
        onPrimary: "#ffffff",
        accent: "#ffc7df",
        border: "#e5d4e2"
    },
    typography: {
        body: "system-ui, sans-serif",
        headings: "Georgia, serif"
    },
    hero: {
        image: "https://images.unsplash.com/photo-1640901821270-6e9c47fbdc07?auto=format&fit=crop&w=1280&q=84",
        imageAlt: "Audífonos inalámbricos negros dentro de su estuche de carga"
    },
    products: {
        layout: "grid",
        imageFit: "cover",
        showDescription: true,
        showStock: true
    }
};
```

## Catálogo exprés

Para tiendas con fichas breves. Muestra precio y stock en cuadrícula y reserva la descripción para el detalle.

```ts
export const store = {
    name: "Elias Accesorios",
    headline: "Accesorios para todos los días.",
    description: "Compra cargadores, adaptadores y periféricos para tus dispositivos.",
    locale: "es-MX",
    currency: "MXN",
    colors: {
        background: "#fff7ed",
        paper: "#ffffff",
        text: "#321a12",
        muted: "#6d4c3d",
        primary: "#652b19",
        onPrimary: "#ffffff",
        accent: "#ffcf82",
        border: "#ead5c1"
    },
    typography: {
        body: "Arial, sans-serif",
        headings: "'Trebuchet MS', Arial, sans-serif"
    },
    hero: {
        image: "https://images.unsplash.com/photo-1612795146974-84dbe538f4a4?auto=format&fit=crop&w=1280&q=84",
        imageAlt: "Bocina Bluetooth portátil sostenida con una mano"
    },
    products: {
        layout: "grid",
        imageFit: "contain",
        showDescription: false,
        showStock: true
    }
};
```

## Vitrina minimalista

Para un catálogo pequeño. Usa tonos neutros, fotos sin recorte y oculta el número de unidades en las fichas.

```ts
export const store = {
    name: "Elias Select",
    headline: "Tecnología para tu espacio.",
    description: "Explora nuestra selección de periféricos, audio y accesorios.",
    locale: "es-MX",
    currency: "MXN",
    colors: {
        background: "#f1f3f2",
        paper: "#ffffff",
        text: "#17221f",
        muted: "#4b5d54",
        primary: "#21342d",
        onPrimary: "#ffffff",
        accent: "#e0f1bc",
        border: "#d2ddd5"
    },
    typography: {
        body: "system-ui, sans-serif",
        headings: "Georgia, serif"
    },
    hero: {
        image: "https://images.unsplash.com/photo-1684057770946-8c75c30e28e1?auto=format&fit=crop&w=1280&q=84",
        imageAlt: "Teclado mecánico compacto sobre un escritorio de madera"
    },
    products: {
        layout: "grid",
        imageFit: "contain",
        showDescription: true,
        showStock: false
    }
};
```

## 🔧 Ajustes rápidos

| Campo | Qué puedes cambiar |
| --- | --- |
| `products.layout` | `grid` para cuadrícula o `list` para filas. |
| `products.imageFit` | `cover` llena el marco y puede recortar. `contain` conserva la foto completa. |
| `products.showDescription` | Muestra u oculta la descripción en la ficha del catálogo. |
| `products.showStock` | Muestra u oculta el número de unidades en la ficha. El carrito sigue respetando el stock. |
| `typography.body` y `typography.headings` | Eligen las familias de texto y títulos. Los ejemplos usan fuentes del sistema. |
| `hero.image` y `hero.imageAlt` | Cambian la foto de portada y su descripción accesible. |
