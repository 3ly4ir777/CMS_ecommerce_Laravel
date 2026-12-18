import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';

const labels: Record<string, string> = {
    pending: 'Pendiente',
    paid: 'Pagado',
    shipped: 'Enviado',
    delivered: 'Entregado',
    cancelled: 'Cancelado',
};
const reasons: Record<string, string> = {
    order_created: 'Pedido',
    order_cancelled: 'Cancelación',
    order_item_removed: 'Ítem retirado',
    product_created: 'Alta de producto',
    manual_adjustment: 'Ajuste manual',
    product_deleted: 'Baja de producto',
};
const button =
    'rounded-md border px-3 py-2 font-medium hover:bg-muted disabled:opacity-50';
const input = 'w-full rounded-md border bg-background px-3 py-2';
const card = 'space-y-4 rounded-lg border bg-card p-4 md:p-6';
const money = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
});

type Order = {
    id: number;
    status: string;
    total: string;
    discount: string;
    coupon_code: string | null;
    shipping_address: string;
    user: { name: string; email: string } | null;
    items: {
        id: number;
        quantity: number;
        unit_price: string;
        product: { name: string } | null;
    }[];
};
type Coupon = {
    id: number;
    code: string;
    percent: number;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
};
type Movement = {
    id: number;
    product_name: string;
    order_id: number | null;
    change: number;
    balance: number;
    reason: string;
    created_at: string;
};
type Props = {
    orders: {
        data: Order[];
        current_page: number;
        last_page: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    filters: { search: string; status: string };
    transitions: Record<string, string[]>;
    coupons: Coupon[];
    lowStock: { id: number; name: string; stock: number }[];
    movements: Movement[];
    timezone: string;
};

const blankCoupon = {
    code: '',
    percent: '10',
    starts_at: '',
    ends_at: '',
    is_active: true,
};

function OrderState({ order, options }: { order: Order; options: string[] }) {
    const form = useForm({ status: '' });
    if (!options.length) return null;

    return (
        <form
            className="space-y-2"
            onSubmit={(event) => {
                event.preventDefault();
                form.put(`/cms/pedidos/${order.id}`, {
                    preserveScroll: true,
                    onSuccess: () => form.reset(),
                });
            }}
        >
            <label className="block">
                Cambiar estado del pedido #{order.id}
                <select
                    className={input}
                    value={form.data.status}
                    onChange={(event) =>
                        form.setData('status', event.target.value)
                    }
                    required
                >
                    <option value="">Selecciona un estado</option>
                    {options.map((status) => (
                        <option key={status} value={status}>
                            {labels[status]}
                        </option>
                    ))}
                </select>
            </label>
            {form.errors.status && <p role="alert">{form.errors.status}</p>}
            <button className={button} disabled={form.processing}>
                Guardar estado
            </button>
        </form>
    );
}

export default function Operations({
    orders,
    filters,
    transitions,
    coupons,
    lowStock,
    movements,
    timezone,
}: Props) {
    const [search, setSearch] = useState(filters.search);
    const [status, setStatus] = useState(filters.status);
    const [editing, setEditing] = useState<number | null>(null);
    const [message, setMessage] = useState('');
    const form = useForm(blankCoupon);

    function saveCoupon(event: FormEvent) {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setMessage('Cupón guardado.');
                setEditing(null);
                form.reset();
            },
        };
        if (editing === null) form.post('/cms/cupones', options);
        else form.put(`/cms/cupones/${editing}`, options);
    }

    function editCoupon(coupon: Coupon) {
        setMessage('');
        setEditing(coupon.id);
        form.clearErrors();
        form.setData({
            code: coupon.code,
            percent: String(coupon.percent),
            starts_at: coupon.starts_at?.slice(0, 16) ?? '',
            ends_at: coupon.ends_at?.slice(0, 16) ?? '',
            is_active: coupon.is_active,
        });
        document.getElementById('coupon-code')?.focus();
    }

    return (
        <section className="mx-auto max-w-6xl space-y-6 p-6 text-foreground">
            <Head title="Operaciones de la tienda" />
            <header className="space-y-3">
                <Link href="/cms" className="underline">
                    Volver a productos
                </Link>
                <h1 className="text-3xl font-bold">Operaciones de la tienda</h1>
                <nav
                    aria-label="Secciones del panel"
                    className="flex flex-wrap gap-4"
                >
                    <a href="#pedidos" className="underline">
                        Pedidos
                    </a>
                    <a href="#promociones" className="underline">
                        Promociones
                    </a>
                    <a href="#inventario" className="underline">
                        Inventario
                    </a>
                </nav>
            </header>

            <section id="pedidos" className={card}>
                <h2 className="text-xl font-semibold">Pedidos</h2>
                <form
                    className="flex flex-wrap items-end gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        router.get(
                            '/cms/operaciones',
                            { search, status },
                            { preserveScroll: true, replace: true },
                        );
                    }}
                >
                    <label>
                        Pedido, cliente o correo
                        <input
                            className={input}
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            maxLength={100}
                        />
                    </label>
                    <label>
                        Estado
                        <select
                            className={input}
                            value={status}
                            onChange={(event) => setStatus(event.target.value)}
                        >
                            <option value="">Todos</option>
                            {Object.entries(labels).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <button className={button}>Filtrar pedidos</button>
                </form>
                {!orders.data.length && <p>No hay pedidos con esos filtros.</p>}
                {orders.data.map((order) => (
                    <details key={order.id} className="rounded-md border p-3">
                        <summary className="cursor-pointer font-semibold">
                            #{order.id} · {order.user?.name ?? 'Cliente'} ·{' '}
                            {labels[order.status]} ·{' '}
                            {money.format(Number(order.total))}
                        </summary>
                        <div className="mt-3 space-y-3">
                            <p>
                                {order.user?.email} · {order.shipping_address}
                            </p>
                            <ul className="list-inside list-disc">
                                {order.items.map((item) => (
                                    <li key={item.id}>
                                        {item.quantity} ×{' '}
                                        {item.product?.name ?? 'Producto'} ·{' '}
                                        {money.format(Number(item.unit_price))}{' '}
                                        c/u
                                    </li>
                                ))}
                            </ul>
                            {order.coupon_code && (
                                <p>
                                    Cupón {order.coupon_code} · −
                                    {money.format(Number(order.discount))}
                                </p>
                            )}
                            <OrderState
                                order={order}
                                options={transitions[order.status] ?? []}
                            />
                        </div>
                    </details>
                ))}
                {orders.last_page > 1 && (
                    <nav
                        aria-label="Páginas de pedidos"
                        className="flex flex-wrap items-center gap-4"
                    >
                        {orders.prev_page_url && (
                            <Link
                                href="/cms/operaciones"
                                data={{
                                    ...filters,
                                    page: orders.current_page - 1,
                                }}
                                className="underline"
                            >
                                Anterior
                            </Link>
                        )}
                        <span>
                            Página {orders.current_page} de {orders.last_page}
                        </span>
                        {orders.next_page_url && (
                            <Link
                                href="/cms/operaciones"
                                data={{
                                    ...filters,
                                    page: orders.current_page + 1,
                                }}
                                className="underline"
                            >
                                Siguiente
                            </Link>
                        )}
                    </nav>
                )}
            </section>

            <section id="promociones" className={card}>
                <h2 className="text-xl font-semibold">Promociones</h2>
                <form
                    className="grid gap-3 sm:grid-cols-2"
                    onSubmit={saveCoupon}
                >
                    <label>
                        Código
                        <input
                            id="coupon-code"
                            className={input}
                            value={form.data.code}
                            onChange={(event) =>
                                form.setData('code', event.target.value)
                            }
                            maxLength={40}
                            required
                        />
                    </label>
                    <label>
                        Descuento (%)
                        <input
                            className={input}
                            type="number"
                            min="1"
                            max="100"
                            value={form.data.percent}
                            onChange={(event) =>
                                form.setData('percent', event.target.value)
                            }
                            required
                        />
                    </label>
                    <label>
                        Inicio ({timezone})
                        <input
                            className={input}
                            type="datetime-local"
                            value={form.data.starts_at}
                            onChange={(event) =>
                                form.setData('starts_at', event.target.value)
                            }
                        />
                    </label>
                    <label>
                        Fin ({timezone})
                        <input
                            className={input}
                            type="datetime-local"
                            value={form.data.ends_at}
                            onChange={(event) =>
                                form.setData('ends_at', event.target.value)
                            }
                        />
                    </label>
                    <label className="flex gap-2">
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(event) =>
                                form.setData('is_active', event.target.checked)
                            }
                        />{' '}
                        Habilitado
                    </label>
                    <div className="flex flex-wrap gap-3">
                        <button className={button} disabled={form.processing}>
                            {editing === null ? 'Crear cupón' : 'Guardar cupón'}
                        </button>
                        {editing !== null && (
                            <button
                                className={button}
                                type="button"
                                onClick={() => {
                                    setEditing(null);
                                    form.clearErrors();
                                    form.reset();
                                }}
                            >
                                Cancelar edición
                            </button>
                        )}
                    </div>
                    {Object.keys(form.errors).length > 0 && (
                        <ul
                            role="alert"
                            className="list-inside list-disc sm:col-span-2"
                        >
                            {Object.entries(form.errors).map(([key, error]) => (
                                <li key={key}>{error}</li>
                            ))}
                        </ul>
                    )}
                    <p role="status" className="sm:col-span-2">
                        {message}
                    </p>
                </form>
                {!coupons.length && <p>Todavía no hay cupones.</p>}
                <ul className="divide-y">
                    {coupons.map((coupon) => (
                        <li
                            key={coupon.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-3"
                        >
                            <span>
                                {coupon.code} · {coupon.percent}% ·{' '}
                                {coupon.is_active
                                    ? 'Habilitado'
                                    : 'Deshabilitado'}{' '}
                                ·{' '}
                                {coupon.starts_at
                                    ?.replace('T', ' ')
                                    .slice(0, 16) ?? 'Sin fecha de inicio'}{' '}
                                a{' '}
                                {coupon.ends_at
                                    ?.replace('T', ' ')
                                    .slice(0, 16) ?? 'Sin vencimiento'}
                            </span>
                            <button
                                type="button"
                                className={button}
                                onClick={() => editCoupon(coupon)}
                                aria-label={`Editar cupón ${coupon.code}`}
                            >
                                Editar
                            </button>
                        </li>
                    ))}
                </ul>
            </section>

            <section id="inventario" className={card}>
                <h2 className="text-xl font-semibold">Inventario</h2>
                <h3 className="font-semibold">
                    Stock bajo · 5 unidades o menos
                </h3>
                {lowStock.length ? (
                    <ul className="list-inside list-disc">
                        {lowStock.map((product) => (
                            <li key={product.id}>
                                {product.name} · {product.stock} unidades
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p>No hay productos activos con stock bajo.</p>
                )}
                <h3 className="font-semibold">Últimos 50 movimientos</h3>
                {movements.length ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr>
                                    {[
                                        'Fecha',
                                        'Producto',
                                        'Movimiento',
                                        'Cambio',
                                        'Saldo',
                                    ].map((name) => (
                                        <th
                                            key={name}
                                            scope="col"
                                            className="p-2"
                                        >
                                            {name}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {movements.map((movement) => (
                                    <tr key={movement.id} className="border-t">
                                        <td className="p-2">
                                            {movement.created_at}
                                        </td>
                                        <td className="p-2">
                                            {movement.product_name}
                                        </td>
                                        <td className="p-2">
                                            {reasons[movement.reason] ??
                                                movement.reason}
                                            {movement.order_id
                                                ? ` #${movement.order_id}`
                                                : ''}
                                        </td>
                                        <td className="p-2">
                                            {movement.change > 0 ? '+' : ''}
                                            {movement.change}
                                        </td>
                                        <td className="p-2">
                                            {movement.balance}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p>Aún no se han registrado movimientos.</p>
                )}
            </section>
        </section>
    );
}
