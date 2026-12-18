import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';

type Category = { id: number; name: string };
type Product = {
    id: number;
    name: string;
    description: string | null;
    price: string;
    stock: number;
    category: Category | null;
    image_url: string | null;
    is_active: boolean;
};
type Stats = {
    total_products: number;
    total_stock: number;
    total_orders: number;
    pending_orders: number;
    revenue: string | number;
};

const emptyProduct = {
    name: '',
    description: '',
    category_id: '',
    price: '',
    stock: '0',
    image_url: '',
    is_active: true,
};

const fieldClass =
    'w-full rounded-md border bg-background px-3 py-2 text-foreground';
const actionClass =
    'rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50';

export default function Dashboard({
    products,
    categories,
    stats,
}: {
    products: Product[];
    categories: Category[];
    stats: Stats;
}) {
    const [editing, setEditing] = useState<number | null>(null);
    const [feedback, setFeedback] = useState('');
    const { data, setData, post, put, processing, errors, clearErrors } =
        useForm(emptyProduct);
    const metrics = [
        ['Productos', stats.total_products],
        ['Unidades en stock', stats.total_stock],
        ['Pedidos', stats.total_orders],
        ['Pendientes', stats.pending_orders],
        ['Ingresos', `$${stats.revenue}`],
    ];

    function beginEdit(product: Product) {
        clearErrors();
        setFeedback('');
        setEditing(product.id);
        setData({
            name: product.name,
            description: product.description ?? '',
            category_id: product.category ? String(product.category.id) : '',
            price: product.price,
            stock: String(product.stock),
            image_url: product.image_url ?? '',
            is_active: product.is_active,
        });
        document.getElementById('product-name')?.focus();
    }

    function resetEditor() {
        setEditing(null);
        setData(emptyProduct);
        clearErrors();
    }

    function saveProduct(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFeedback('');
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setFeedback(
                    editing === null
                        ? 'Producto guardado.'
                        : 'Cambios guardados.',
                );
                resetEditor();
            },
        };
        if (editing === null) {
            post('/cms/productos', options);
        } else {
            put(`/cms/productos/${editing}`, options);
        }
    }

    function removeProduct(product: Product) {
        if (!window.confirm(`¿Eliminar «${product.name}» del catálogo?`))
            return;
        router.delete(`/cms/productos/${product.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                if (editing === product.id) resetEditor();
                setFeedback('Producto eliminado.');
            },
            onError: (messages) =>
                setFeedback(
                    messages.product ?? 'No se pudo eliminar el producto.',
                ),
        });
    }

    return (
        <main className="mx-auto max-w-6xl space-y-8 p-6 text-foreground">
            <Head title="EliasCms - Panel" />
            <h1 className="text-3xl font-bold">EliasCms · Panel de tienda</h1>
            <Link href="/cms/operaciones" className={actionClass}>
                Pedidos, promociones e inventario
            </Link>

            <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {metrics.map(([label, value]) => (
                    <div key={label} className="rounded-lg border bg-card p-4">
                        <dt className="text-sm text-muted-foreground">
                            {label}
                        </dt>
                        <dd className="mt-1 text-2xl font-semibold">{value}</dd>
                    </div>
                ))}
            </dl>

            <section className="space-y-4 rounded-lg border bg-card p-5">
                <h2 className="text-xl font-semibold">
                    {editing === null ? 'Agregar producto' : 'Editar producto'}
                </h2>
                <form
                    onSubmit={saveProduct}
                    className="grid gap-4 md:grid-cols-3"
                >
                    <label className="space-y-1">
                        <span>Nombre</span>
                        <input
                            id="product-name"
                            className={fieldClass}
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            maxLength={255}
                            required
                        />
                    </label>
                    <label className="space-y-1">
                        <span>Categoría</span>
                        <select
                            className={fieldClass}
                            value={data.category_id}
                            onChange={(e) =>
                                setData('category_id', e.target.value)
                            }
                        >
                            <option value="">Sin categoría</option>
                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="space-y-1">
                        <span>Precio (MXN)</span>
                        <input
                            className={fieldClass}
                            type="number"
                            min="0"
                            step="0.01"
                            value={data.price}
                            onChange={(e) => setData('price', e.target.value)}
                            required
                        />
                    </label>
                    <label className="space-y-1">
                        <span>Existencias</span>
                        <input
                            className={fieldClass}
                            type="number"
                            min="0"
                            step="1"
                            value={data.stock}
                            onChange={(e) => setData('stock', e.target.value)}
                            required
                        />
                    </label>
                    <label className="space-y-1 md:col-span-2">
                        <span>URL de la foto</span>
                        <input
                            className={fieldClass}
                            type="url"
                            maxLength={2048}
                            value={data.image_url}
                            onChange={(e) =>
                                setData('image_url', e.target.value)
                            }
                        />
                    </label>
                    <label className="space-y-1 md:col-span-3">
                        <span>Descripción</span>
                        <textarea
                            className={fieldClass}
                            rows={3}
                            value={data.description}
                            onChange={(e) =>
                                setData('description', e.target.value)
                            }
                        />
                    </label>
                    <label className="flex items-center gap-2 md:col-span-3">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) =>
                                setData('is_active', e.target.checked)
                            }
                        />
                        Visible en la tienda
                    </label>
                    {Object.keys(errors).length > 0 && (
                        <ul
                            role="alert"
                            className="list-inside list-disc text-sm text-destructive md:col-span-3"
                        >
                            {Object.entries(errors).map(([field, message]) => (
                                <li key={field}>{message}</li>
                            ))}
                        </ul>
                    )}
                    <div className="flex flex-wrap items-center gap-3 md:col-span-3">
                        <button
                            type="submit"
                            disabled={processing}
                            className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50"
                        >
                            {editing === null
                                ? 'Guardar producto'
                                : 'Guardar cambios'}
                        </button>
                        {editing !== null && (
                            <button
                                type="button"
                                className={actionClass}
                                onClick={resetEditor}
                                disabled={processing}
                            >
                                Cancelar edición
                            </button>
                        )}
                        <p role="status">{feedback}</p>
                    </div>
                </form>
            </section>

            <section className="space-y-3">
                <h2 className="text-xl font-semibold">
                    Productos del catálogo
                </h2>
                {!products.length ? (
                    <p>Todavía no hay productos.</p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border bg-card">
                        <table className="w-full border-collapse text-left">
                            <thead className="border-b bg-muted">
                                <tr>
                                    {[
                                        'Producto',
                                        'Categoría',
                                        'Precio',
                                        'Stock',
                                        'Visibilidad',
                                        'Acciones',
                                    ].map((label) => (
                                        <th
                                            key={label}
                                            scope="col"
                                            className="p-3"
                                        >
                                            {label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr
                                        key={product.id}
                                        className="border-b last:border-0"
                                    >
                                        <th
                                            scope="row"
                                            className="p-3 font-medium"
                                        >
                                            {product.name}
                                        </th>
                                        <td className="p-3">
                                            {product.category?.name ??
                                                'Sin categoría'}
                                        </td>
                                        <td className="p-3">
                                            ${product.price}
                                        </td>
                                        <td className="p-3">{product.stock}</td>
                                        <td className="p-3">
                                            {product.is_active
                                                ? 'Visible'
                                                : 'Oculto'}
                                        </td>
                                        <td className="p-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    beginEdit(product)
                                                }
                                                disabled={processing}
                                                className={actionClass}
                                                aria-label={`Editar ${product.name}`}
                                            >
                                                Editar
                                            </button>{' '}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeProduct(product)
                                                }
                                                disabled={processing}
                                                className={actionClass}
                                                aria-label={`Eliminar ${product.name}`}
                                            >
                                                Eliminar
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}
