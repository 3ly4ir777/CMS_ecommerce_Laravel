export const store = {
    name: 'Elias Store',
    headline: 'Arma tu setup.',
    description: 'Encuentra audio, periféricos y accesorios para tu escritorio.',
    locale: 'es-MX',
    currency: 'MXN',
    colors: {
        background: '#f3f5fa',
        paper: '#ffffff',
        text: '#131d31',
        muted: '#4b5a73',
        primary: '#182746',
        onPrimary: '#ffffff',
        accent: '#ffbc61',
        border: '#d8e0ee',
    },
    typography: {
        body: 'system-ui, sans-serif',
        headings: 'system-ui, sans-serif',
    },
    hero: {
        image: 'https://images.unsplash.com/photo-1684057770946-8c75c30e28e1?auto=format&fit=crop&w=1280&q=84',
        imageAlt: 'Teclado mecánico compacto sobre un escritorio de madera',
    },
    products: {
        layout: 'grid' as 'grid' | 'list',
        imageFit: 'cover' as 'cover' | 'contain',
        showDescription: true,
        showStock: true,
    },
};
