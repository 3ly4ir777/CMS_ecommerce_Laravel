// import { Head } from '@inertiajs/react';
// import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
// import { dashboard } from '@/routes';

// export default function Dashboard() {
//     return (
//         <>
//             <Head title="Dashboard" />
//             <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
//                 <div className="grid auto-rows-min gap-4 md:grid-cols-3">
//                     <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
//                         <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
//                     </div>
//                     <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
//                         <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
//                     </div>
//                     <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
//                         <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
//                     </div>
//                 </div>
//                 <div className="relative min-h-[100vh] flex-1 overflow-hidden rounded-xl border border-sidebar-border/70 md:min-h-min dark:border-sidebar-border">
//                     <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
//                 </div>
//             </div>
//         </>
//     );
// }

// Dashboard.layout = {
//     breadcrumbs: [
//         {
//             title: 'Dashboard',
//             href: dashboard(),
//         },
//     ],
// };

import { Head, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

interface Product {
    id: string;
    name: string;
    description: string;
    price: string;
    stock: number;
    category: { name: string } | null;
}

interface Stats {
    total_products: number;
    total_stock: number;
    total_orders: number;
    pending_orders: number;
    revenue: number;
}

export default function Dashboard({
    products,
    stats,
}: {
    products: Product[];
    stats: Stats;
}) {
    const {
        data,
        setData,
        post,
        delete: destroy,
        reset,
        processing,
    } = useForm({
        name: '',
        description: '',
        price: '',
        stock: 0,
        category: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/cms/productos', {
            onSuccess: () => reset(),
        });
    };

    return (
        <div className="mx-auto max-w-6xl space-y-8 p-6">
            <Head title="EliasCms - Panel" />
            <h1 className="text-3xl font-bold">
                EliasCms 🐧 — Panel de Tienda
            </h1>

            {/* Métricas de tu Dashboard original */}
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                <div className="rounded-lg border bg-white p-4 shadow-sm">
                    <p className="text-sm text-gray-500">Productos</p>
                    <p className="text-2xl font-bold">{stats.total_products}</p>
                </div>
                <div className="rounded-lg border bg-white p-4 shadow-sm">
                    <p className="text-sm text-gray-500">Stock Total</p>
                    <p className="text-2xl font-bold">{stats.total_stock}</p>
                </div>
                <div className="rounded-lg border bg-white p-4 shadow-sm">
                    <p className="text-sm text-gray-500">Órdenes</p>
                    <p className="text-2xl font-bold">{stats.total_orders}</p>
                </div>
                <div className="rounded-lg border bg-white p-4 shadow-sm">
                    <p className="text-sm text-gray-500">Pendientes</p>
                    <p className="text-2xl font-bold text-amber-600">
                        {stats.pending_orders}
                    </p>
                </div>
                <div className="rounded-lg border bg-white p-4 shadow-sm">
                    <p className="text-sm text-gray-500">Ingresos</p>
                    <p className="text-2xl font-bold text-green-600">
                        ${stats.revenue}
                    </p>
                </div>
            </div>

            {/* Formulario rápido para crear producto */}
            <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 gap-3 rounded-lg border bg-gray-50 p-4 md:grid-cols-5"
            >
                <input
                    type="text"
                    placeholder="Nombre del producto"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    className="rounded border p-2"
                    required
                />
                <input
                    type="text"
                    placeholder="Categoría"
                    value={data.category}
                    onChange={(e) => setData('category', e.target.value)}
                    className="rounded border p-2"
                />
                <input
                    type="number"
                    step="0.01"
                    placeholder="Precio"
                    value={data.price}
                    onChange={(e) => setData('price', e.target.value)}
                    className="rounded border p-2"
                    required
                />
                <input
                    type="number"
                    placeholder="Stock"
                    value={data.stock}
                    onChange={(e) => setData('stock', Number(e.target.value))}
                    className="rounded border p-2"
                    required
                />
                <button
                    type="submit"
                    disabled={processing}
                    className="rounded bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                >
                    + Agregar
                </button>
            </form>

            {/* Tabla CRUD de Productos */}
            <div className="overflow-hidden rounded-lg border">
                <table className="w-full border-collapse text-left">
                    <thead className="border-b bg-gray-100">
                        <tr>
                            <th className="p-3">Nombre</th>
                            <th className="p-3">Categoría</th>
                            <th className="p-3">Precio</th>
                            <th className="p-3">Stock</th>
                            <th className="p-3">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map((prod) => (
                            <tr key={prod.id} className="border-b">
                                <td className="p-3 font-medium">{prod.name}</td>
                                <td className="p-3 text-gray-500">
                                    {prod.category?.name || 'General'}
                                </td>
                                <td className="p-3 font-bold text-green-600">
                                    ${prod.price}
                                </td>
                                <td className="p-3">{prod.stock}</td>
                                <td className="p-3">
                                    <button
                                        onClick={() =>
                                            destroy(`/cms/productos/${prod.id}`)
                                        }
                                        className="text-sm text-red-600 hover:underline"
                                    >
                                        Eliminar
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
