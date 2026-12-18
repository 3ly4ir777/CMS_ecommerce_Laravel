import { store } from '../store.config';

type Category = { id: number; name: string };
type Product = {
    id: number; name: string; description: string | null; price: string;
    stock: number; image_url: string | null; category: Category | null;
};
type User = { name: string };
type Order = {
    id: number; status: string; total: string; shipping_address: string; discount?: string; coupon_code?: string | null;
    items: { product: Product | null; quantity: number; unit_price: string }[];
};
type Page<T> = { data: T[]; current_page: number; last_page: number };
type Cart = Record<number, number>;

const api = (import.meta.env.PUBLIC_API_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');
const storageKey = `eliascms:${api}`;
const money = new Intl.NumberFormat(store.locale, { style: 'currency', currency: store.currency });
const statusNames: Record<string, string> = {
    pending: 'Pendiente', paid: 'Pagado', shipped: 'Enviado', delivered: 'Entregado', cancelled: 'Cancelado',
};

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
    return document.getElementById(id) as T;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
}

function readCart(): Cart {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(storageKey + ':cart') ?? '{}');
        if (!saved || typeof saved !== 'object') return {};
        return Object.fromEntries(Object.entries(saved).filter(([id, value]) =>
            /^\d+$/.test(id) && typeof value === 'number' && Number.isSafeInteger(value) && value > 0,
        ));
    } catch {
        return {};
    }
}

let cart = readCart();
let token = sessionStorage.getItem(storageKey + ':token');
let user: User | null = null;
let products: Product[] = [];
let catalogReady = false;
let openProduct = 0;
let noticeTimer: number | undefined;

const search = byId<HTMLInputElement>('search');
const category = byId<HTMLSelectElement>('category');
const account = byId<HTMLDialogElement>('account');
const cartDialog = byId<HTMLDialogElement>('cart');
const detail = byId<HTMLDialogElement>('detail');

class ApiError extends Error {
    constructor(message: string, readonly status: number) { super(message); }
}

async function request<T>(path: string, data?: object, authenticated = false): Promise<T> {
    let response: Response;
    try {
        response = await fetch(api + path, {
            method: data === undefined ? 'GET' : 'POST',
            headers: {
                Accept: 'application/json',
                ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
                ...(authenticated && token ? { Authorization: 'Bearer ' + token } : {}),
            },
            body: data === undefined ? undefined : JSON.stringify(data),
        });
    } catch {
        throw new ApiError('No se pudo conectar con la tienda. Inténtalo de nuevo.', 0);
    }

    if (response.status === 204) return undefined as T;
    const body = await response.json().catch(() => null);
    if (!response.ok) {
        if (response.status === 401 && authenticated) setAccount(null);
        const validation = body?.errors as Record<string, string[]> | undefined;
        const message = validation ? Object.values(validation).flat().join(' ') : body?.message;
        throw new ApiError(message || 'La solicitud no se pudo completar.', response.status);
    }
    if (body === null) throw new ApiError('La tienda devolvió una respuesta inesperada.', response.status);
    return body as T;
}

async function allPages<T>(path: string): Promise<T[]> {
    const first = await request<Page<T>>(path);
    if (!Array.isArray(first.data)) throw new Error('No se pudo leer el catálogo.');
    const entries = [...first.data];
    for (let page = 2; page <= first.last_page; page++) {
        const next = await request<Page<T>>(`${path}?page=${page}`);
        entries.push(...next.data);
    }
    return entries;
}

function showNotice(text: string) {
    const notice = byId('notice');
    notice.textContent = text;
    notice.hidden = false;
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => { notice.hidden = true; }, 4000);
}

function showImage(img: HTMLImageElement, product: Product) {
    if (!product.image_url) return;
    try {
        const url = new URL(product.image_url, new URL(api, location.origin).origin);
        if (!['http:', 'https:'].includes(url.protocol)) return;
        const placeholder = img.parentElement?.querySelector<HTMLElement>('.image-placeholder');
        img.hidden = false;
        img.addEventListener('load', () => {
            img.classList.add('loaded');
            if (placeholder) placeholder.hidden = true;
        }, { once: true });
        img.src = url.href;
    } catch {
        // Keep the placeholder if the catalog image URL is invalid.
    }
}

function renderProducts() {
    const query = search.value.trim().toLocaleLowerCase(store.locale);
    const visible = products.filter((product) =>
        (!category.value || String(product.category?.id) === category.value) &&
        (!query || `${product.name} ${product.description ?? ''}`.toLocaleLowerCase(store.locale).includes(query)),
    );

    const template = byId<HTMLTemplateElement>('product-card');
    byId('products').replaceChildren(...visible.map((product) => {
        const card = template.content.cloneNode(true) as DocumentFragment;
        card.querySelector('h3 button')!.textContent = product.name;
        card.querySelector('.product-category')!.textContent = product.category?.name ?? 'Sin categoría';
        const description = card.querySelector<HTMLElement>('.product-description')!;
        description.textContent = product.description ?? '';
        description.hidden = !store.products.showDescription || !product.description;
        const stock = card.querySelector<HTMLElement>('.product-stock')!;
        stock.hidden = !store.products.showStock;
        stock.textContent = product.stock > 0 ? `${product.stock} disponibles` : 'Agotado';
        stock.classList.toggle('out-of-stock', product.stock <= 0);
        card.querySelector('.price')!.textContent = money.format(Number(product.price));
        showImage(card.querySelector('img')!, product);
        card.querySelectorAll<HTMLButtonElement>('[data-detail]').forEach((button) => {
            button.setAttribute('aria-label', `Ver ${product.name}`);
            button.onclick = () => { void showDetail(product.id); };
        });
        const add = card.querySelector<HTMLButtonElement>('[data-add]')!;
        add.disabled = product.stock <= 0;
        if (add.disabled) add.textContent = 'Agotado';
        add.onclick = () => addProduct(product);
        return card;
    }));
    byId('result-count').textContent = catalogReady ? `${visible.length} ${visible.length === 1 ? 'producto' : 'productos'}` : '';
    if (catalogReady) byId('catalog-status').textContent = visible.length ? '' : 'No hay productos para esta búsqueda.';
}

async function loadCatalog() {
    const retry = byId('catalog-retry');
    retry.hidden = true;
    byId('catalog-status').textContent = 'Cargando catálogo…';
    try {
        const [catalog, categories] = await Promise.all([
            allPages<Product>('/products'), allPages<Category>('/categories'),
        ]);
        const selection = category.value;
        category.replaceChildren(new Option('Todas las categorías', ''),
            ...categories.map((entry) => new Option(entry.name, String(entry.id))));
        if (categories.some((entry) => String(entry.id) === selection)) category.value = selection;
        products = catalog;
        catalogReady = true;
        renderProducts();
        renderCart();
    } catch (error) {
        byId('catalog-status').textContent = errorMessage(error);
        retry.hidden = false;
    }
}

async function showDetail(id: number) {
    const key = ++openProduct;
    byId('detail-title').textContent = 'Producto';
    byId('detail-status').textContent = 'Cargando producto…';
    const body = byId('detail-body');
    body.replaceChildren();
    detail.showModal();
    try {
        const product = await request<Product>('/products/' + id);
        if (!detail.open || openProduct !== key) return;
        byId('detail-title').textContent = product.name;
        byId('detail-status').textContent = '';
        const media = element('div', '', 'detail-image');
        const image = element('img');
        image.alt = product.name;
        image.hidden = true;
        media.append(element('span', '◇', 'image-placeholder'), image);
        showImage(image, product);
        const add = element('button', product.stock ? 'Agregar al carrito' : 'Agotado');
        add.disabled = product.stock <= 0;
        add.onclick = () => {
            if (addProduct(product)) {
                detail.close();
                cartDialog.showModal();
            }
        };
        body.append(media, element('strong', money.format(Number(product.price))),
            element('p', product.description ?? ''), add);
    } catch (error) {
        if (detail.open && openProduct === key) byId('detail-status').textContent = errorMessage(error);
    }
}

function errorMessage(error: unknown) {
    return error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
}

function saveCart() {
    localStorage.setItem(storageKey + ':cart', JSON.stringify(cart));
    renderCart();
}

function addProduct(product: Product) {
    const quantity = (cart[product.id] ?? 0) + 1;
    if (quantity > product.stock) {
        const message = 'Ya tienes el máximo disponible de este producto.';
        if (detail.open) byId('detail-status').textContent = message;
        else showNotice(message);
        return false;
    }
    cart[product.id] = quantity;
    saveCart();
    if (!detail.open) showNotice(`${product.name} agregado al carrito.`);
    return true;
}

function renderCart() {
    const items = byId('cart-items');
    const entries = Object.entries(cart);
    const catalog = new Map(products.map((product) => [product.id, product]));
    let total = 0;
    let valid = catalogReady && entries.length > 0;
    items.replaceChildren();
    byId('cart-count').textContent = String(entries.reduce((sum, [, quantity]) => sum + quantity, 0));

    if (!entries.length) items.append(element('p', 'Tu carrito está vacío.'));
    else if (!catalogReady) items.append(element('p', 'El carrito estará disponible cuando cargue el catálogo.'));
    else for (const [id, quantity] of entries) {
        const product = catalog.get(Number(id));
        const row = element('div', '', 'cart-line');
        row.append(element('strong', product?.name ?? `Producto #${id}`));
        if (product && product.stock > 0) {
            total += Number(product.price) * quantity;
            const label = element('label', 'Cantidad');
            const input = element('input');
            input.type = 'number';
            input.min = '1';
            input.max = String(product.stock);
            input.value = String(quantity);
            input.onchange = () => {
                cart[Number(id)] = Math.min(product.stock, Math.max(1, Math.trunc(input.valueAsNumber) || 1));
                saveCart();
            };
            label.append(input);
            row.append(label);
            if (quantity > product.stock) row.append(element('p', `Solo hay ${product.stock} unidades disponibles.`));
        } else {
            row.append(element('p', 'Producto no disponible.'));
        }
        if (!product || quantity > product.stock) valid = false;
        const remove = element('button', 'Quitar', 'quiet');
        remove.onclick = () => { delete cart[Number(id)]; saveCart(); };
        row.append(remove);
        items.append(row);
    }

    byId('cart-total').textContent = entries.length && catalogReady ? 'Subtotal estimado · ' + money.format(total) : '';
    byId('checkout').hidden = !valid || !user;
    byId('checkout-login').hidden = !valid || !!user;
}

function setAccount(nextUser: User | null) {
    user = nextUser;
    if (!user) {
        token = null;
        sessionStorage.removeItem(storageKey + ':token');
        byId('orders').replaceChildren();
    }
    byId('profile').hidden = !user;
    byId('auth-forms').hidden = !!user;
    byId('profile-name').textContent = user ? `Hola, ${user.name}.` : '';
    renderCart();
}

async function loadOrders() {
    if (!user) return;
    const currentToken = token;
    const container = byId('orders');
    container.textContent = 'Cargando pedidos…';
    try {
        const orders = await request<Order[]>('/orders', undefined, true);
        if (currentToken !== token) return;
        container.replaceChildren();
        if (!orders.length) container.append(element('p', 'Todavía no tienes pedidos.'));
        for (const order of orders) {
            const entry = element('details', '', 'order');
            entry.append(element('summary', `Pedido #${order.id} · ${statusNames[order.status] ?? order.status} · ${money.format(Number(order.total))}`));
            entry.append(element('p', `Envío a ${order.shipping_address}`));
            if (order.coupon_code) {
                entry.append(element('p', `Cupón ${order.coupon_code}: −${money.format(Number(order.discount ?? 0))}`));
            }
            const lines = element('ul');
            for (const item of order.items) {
                lines.append(element('li', `${item.quantity} × ${item.product?.name ?? 'Producto'} · ${money.format(Number(item.unit_price))} c/u`));
            }
            entry.append(lines);
            container.append(entry);
        }
    } catch (error) {
        if (currentToken === token) container.textContent = errorMessage(error);
        else if (!user) byId('account-status').textContent = 'Tu sesión terminó. Vuelve a iniciar sesión.';
    }
}

function selectAuth(register: boolean) {
    byId('login').hidden = register;
    byId('register').hidden = !register;
    byId('show-login').setAttribute('aria-pressed', String(!register));
    byId('show-register').setAttribute('aria-pressed', String(register));
    byId('account-status').textContent = '';
}

function bindForm(id: string, statusId: string, action: (values: Record<string, FormDataEntryValue>) => Promise<void>) {
    const form = byId<HTMLFormElement>(id);
    const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (button.disabled) return;
        button.disabled = true;
        const status = byId(statusId);
        status.textContent = '';
        try {
            await action(Object.fromEntries(new FormData(form)));
            form.reset();
        } catch (error) {
            status.textContent = errorMessage(error);
        } finally {
            button.disabled = false;
        }
    });
}

bindForm('login', 'account-status', async (values) => {
    const result = await request<{ token: string }>('/login', { ...values, code: values.code || null, device_name: store.name.slice(0, 100) });
    token = result.token;
    setAccount(await request<User>('/user', undefined, true));
    sessionStorage.setItem(storageKey + ':token', result.token);
    if (resumeCheckout) {
        resumeCheckout = false;
        account.close();
        cartDialog.showModal();
    } else void loadOrders();
});

bindForm('register', 'account-status', async (values) => {
    await request('/register', values);
    selectAuth(false);
    byId<HTMLFormElement>('login').querySelector<HTMLInputElement>('[name=email]')!.value = String(values.email);
    byId('account-status').textContent = 'Cuenta creada. Ya puedes iniciar sesión.';
});

bindForm('checkout', 'checkout-status', async (values) => {
    const order = await request<Order>('/orders', {
        shipping_address: values.shipping_address,
        coupon_code: values.coupon_code || null,
        items: Object.entries(cart).map(([id, quantity]) => ({ product_id: Number(id), quantity })),
    }, true);
    cart = {};
    saveCart();
    const discount = Number(order.discount ?? 0);
    byId('checkout-status').textContent = `Pedido #${order.id} registrado. Total: ${money.format(Number(order.total))}.`
        + (discount > 0 ? ` Descuento: ${money.format(discount)}.` : '');
    void loadCatalog();
});

let resumeCheckout = false;
byId('checkout-login').onclick = () => {
    resumeCheckout = true;
    cartDialog.close();
    account.showModal();
};
byId('account-open').onclick = () => {
    resumeCheckout = false;
    account.showModal();
    void loadOrders();
};
byId('cart-open').onclick = () => cartDialog.showModal();
byId('show-login').onclick = () => selectAuth(false);
byId('show-register').onclick = () => selectAuth(true);
byId('orders-refresh').onclick = () => { void loadOrders(); };
byId<HTMLButtonElement>('logout').onclick = async (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    button.disabled = true;
    byId('account-status').textContent = '';
    try {
        await request('/logout', {}, true);
        setAccount(null);
        selectAuth(false);
        byId('account-status').textContent = 'Sesión cerrada.';
    } catch (error) {
        byId('account-status').textContent = errorMessage(error);
    } finally {
        button.disabled = false;
    }
};

document.querySelectorAll<HTMLButtonElement>('[data-close]').forEach((button) => {
    button.onclick = () => button.closest('dialog')?.close();
});
search.oninput = renderProducts;
category.onchange = renderProducts;
byId('catalog-retry').onclick = () => { void loadCatalog(); };
renderCart();
void loadCatalog();
if (token) {
    void request<User>('/user', undefined, true).then(setAccount).catch((error) => {
        byId('account-status').textContent = errorMessage(error);
    });
}
