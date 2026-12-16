# 🛒 EliasCms — Una base para muchas tiendas 🐧

![Laravel 13](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![Estado: En desarrollo](https://img.shields.io/badge/Estado-En%20desarrollo-yellow)

> **Un mismo punto de partida, una tienda propia para cada cliente.** 🐣

## 🚀 La idea

EliasCms es una base de e-commerce hecha con Laravel. Cuando llegue un cliente que necesite una tienda web, podemos partir de este repo y adaptar una copia a su negocio.

- 🏪 **Una tienda por cliente.** Cada instancia tiene su propio dominio, configuración, base de datos y despliegue.
- 🎨 **A la medida del negocio.** La marca, el catálogo, la moneda y las reglas de pago y envío se definen para cada tienda.
- 🛠️ **Las mejoras comunes vuelven a la base.** Podemos aplicar esas mejoras a las tiendas que las necesiten y mantener los cambios específicos en la copia de cada cliente.

---

## 🧰 ¿Qué trae la base?

- 🔐 **Panel protegido.** Solo las cuentas administradoras pueden acceder a `/cms` y gestionar el catálogo y las cuentas de clientes.
- 🔑 **API con Sanctum.** `POST /api/login` emite un token Bearer y `POST /api/logout` revoca el token de la solicitud.
- 📦 **Catálogo JSON.** `GET /api/products` y `GET /api/categories` ofrecen consultas paginadas y detalle por ID. El catálogo público solo muestra productos activos.
- 🛒 **Pedidos e inventario.** Cada ítem está asociado a un producto. Los pedidos usan estados compartidos con el panel y repetir una cancelación no vuelve a devolver existencias.

## 🗺️ Roadmap del Tuxito 🐧

- [x] Proteger el panel y definir permisos de administrador y cliente.
- [x] Corregir las migraciones para instalar desde cero.
- [x] Completar la autenticación con Sanctum y las consultas JSON de productos y categorías.
- [x] Completar y probar el flujo de pedidos y sus cambios de inventario.

---

## 🗄️ Migraciones

Desde la raíz del proyecto, con las dependencias de PHP instaladas y la conexión de desarrollo configurada en `.env`:

```bash
php artisan migrate
php artisan migrate:status
```

Para habilitar el panel para una cuenta existente:

```bash
php artisan cms:promote-admin tu-correo@ejemplo.com
```

## 🧪 Pruebas

La suite usa SQLite en memoria según `phpunit.xml`. Habilita la extensión `pdo_sqlite` de PHP y ejecuta:

```bash
APP_ENV=testing DB_CONNECTION=sqlite DB_DATABASE=:memory: DB_URL='' php artisan test
```

La última validación aplicó las 17 migraciones desde cero en SQLite y completó 47 pruebas con 195 aserciones.
