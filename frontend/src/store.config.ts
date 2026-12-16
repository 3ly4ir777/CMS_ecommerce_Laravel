export const store = {
    name: 'Elias Store',
    headline: 'Encuentra tu próximo favorito.',
    description: 'Explora el catálogo, arma tu carrito y consulta tus pedidos en un solo lugar.',
    locale: 'es-MX',
    currency: 'MXN',
    colors: {
        background: '#f7f8f4',
        paper: '#ffffff',
        text: '#172a23',
        muted: '#52675d',
        primary: '#143e32',
        onPrimary: '#ffffff',
        accent: '#d9ef99',
        border: '#dce4db',
    },
    typography: {
        body: 'system-ui, sans-serif',
        headings: 'Georgia, serif',
    },
    products: {
        layout: 'grid' as 'grid' | 'list',
        imageFit: 'cover' as 'cover' | 'contain',
        showDescription: true,
    },
};
