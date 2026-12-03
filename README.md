# PawStore API 🐾

API de PawStore, la tienda online de productos para perros. Maneja usuarios con login (JWT) y roles, el catálogo con filtros y paginado, los perfiles de perros con su lista de favoritos, el buscador de razas (TheDogAPI) y los pedidos. Cada cliente carga el tamaño y la etapa de su perro, y la API no deja guardar ni comprar productos que no le sirvan.

**Frontend (repositorio):** https://github.com/GonzaloGM-prog/pawstore-web  
**Frontend publicado:** https://pawstoreweb.netlify.app  
**API desplegada:** https://pawstore-api.onrender.com/api (comprobar: https://pawstore-api.onrender.com/api/salud)

## Tecnologías

Node.js · Express 4 · MongoDB Atlas · Mongoose · JWT (jsonwebtoken) · bcryptjs · Zod (validaciones) · cors · dotenv

## Requisitos

- Node.js 18.18 o superior
- Una base de datos gratuita en MongoDB Atlas (ver más abajo)

## Instalación y ejecución

```bash
npm install
cp .env.example .env     # en Windows: copy .env.example .env
# completar el .env (ver siguiente sección)
npm run dev              # servidor con recarga automática
```

La API queda en `http://localhost:4000/api`. Para comprobar que anda: `http://localhost:4000/api/salud`.

### Variables de entorno (`.env`)

El `.env` **no se sube a GitHub**: contiene la conexión a la base y la clave de los tokens. En el repo solo está `.env.example`.

| Variable | Para qué sirve |
| --- | --- |
| `PORT` | Puerto local (4000 por defecto) |
| `MONGODB_URI` | Cadena de conexión de Atlas, con el nombre de la base (`/pawstore`) |
| `JWT_SECRET` | Clave para firmar tokens (mínimo 16 caracteres) |
| `JWT_EXPIRES_IN` | Duración de la sesión (`7d`) |
| `CORS_ORIGIN` | Direcciones del frontend permitidas, separadas por coma (`http://localhost:5173,https://pawstoreweb.netlify.app`) |
| `DOG_API_KEY` | Opcional: clave gratuita de [TheDogAPI](https://thedogapi.com) para el buscador de razas. Sin clave, todo funciona y `/api/razas` responde 503 |
| `ADMIN_NOMBRE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Datos del primer administrador (solo para `seed:admin`) |

### Configurar MongoDB Atlas (una sola vez)

1. Crear una cuenta en [mongodb.com/atlas](https://www.mongodb.com/atlas) y un cluster gratuito.
2. **Database Access:** crear un usuario de base de datos con contraseña (no uses el de tu cuenta de Atlas). Evitá símbolos raros en la contraseña.
3. **Network Access:** agregar tu IP actual. Para el deploy en Render hay que permitir `0.0.0.0/0` (cualquier IP); la seguridad la dan el usuario y la contraseña.
4. **Connect → Drivers:** copiar la cadena de conexión y pegarla en `MONGODB_URI`, reemplazando `<password>` y agregando el nombre de la base antes del `?`:

```
mongodb+srv://USUARIO:CONTRASEÑA@cluster0.xxxxx.mongodb.net/pawstore?retryWrites=true&w=majority
```

### Crear el primer administrador

El registro público siempre crea **clientes**. Para tener un admin, completá `ADMIN_EMAIL` y `ADMIN_PASSWORD` en el `.env` y ejecutá:

```bash
npm run seed:admin
```

### Cargar el catálogo de ejemplo

Para tener categorías y productos de prueba (5 categorías, 20 productos con marcas ficticias):

```bash
npm run seed:catalogo
```

Se puede ejecutar más de una vez: actualiza lo que ya existe y no duplica.

### Limpiar datos de prueba

`npm run probar` crea usuarios, productos y pedidos de prueba. Para borrarlos hay un script que **primero solo muestra** qué eliminaría:

```bash
npm run limpiar:pruebas             # muestra qué se borraría (no borra nada)
npm run limpiar:pruebas -- --borrar # borra de verdad
```

## Probar que todo funciona

Con el servidor corriendo (`npm run dev`), en otra terminal:

```bash
npm run probar
```

Recorre registro, login, token, roles y errores, y muestra ✅ o ❌ en cada caso. Si usás la extensión **REST Client** de VS Code, también podés abrir `pawstore-api.http` y enviar las peticiones una por una.

## Endpoints

Las rutas protegidas esperan el header `Authorization: Bearer <token>`.

### Sesión y usuarios

| Ruta | Acceso | Qué hace |
| --- | --- | --- |
| `GET /api/salud` | Público | Comprueba que la API está viva |
| `POST /api/auth/registro` | Público | Crea una cuenta de cliente y devuelve el token |
| `POST /api/auth/login` | Público | Inicia sesión y devuelve el token |
| `GET /api/auth/me` | Token | Devuelve el usuario de la sesión |
| `PUT /api/usuarios/me` | Token | El usuario edita su nombre o dirección |
| `GET /api/usuarios` | Admin | Lista todos los usuarios |

### Categorías

| Ruta | Acceso | Qué hace |
| --- | --- | --- |
| `GET /api/categorias` | Público | Categorías activas con `cantidadProductos` (el admin ve todas con `?todas=true`) |
| `POST /api/categorias` | Admin | Crea una categoría |
| `PUT /api/categorias/:id` | Admin | Edita o reactiva una categoría |
| `DELETE /api/categorias/:id` | Admin | La desactiva (409 si tiene productos activos) |

### Productos

| Ruta | Acceso | Qué hace |
| --- | --- | --- |
| `GET /api/productos` | Público | Catálogo con filtros y paginado (ver más abajo) |
| `GET /api/productos/:id` | Público | Detalle de un producto (suma una vista) |
| `POST /api/productos` | Admin | Crea un producto |
| `PUT /api/productos/:id` | Admin | Edita un producto (precio, stock, reactivar) |
| `DELETE /api/productos/:id` | Admin | Lo desactiva, no lo borra |

### Perros y lista de deseos

| Ruta | Acceso | Qué hace |
| --- | --- | --- |
| `GET /api/perfiles` | Token | Los perros del usuario |
| `POST /api/perfiles` | Token | Crea el perfil de un perro |
| `GET`, `PUT`, `DELETE /api/perfiles/:id` | Dueño | Ver, editar o borrar un perfil (403 si es de otra persona) |
| `GET /api/perfiles/:id/lista` | Dueño | Lista del perro, con `compatible` y `motivo` de cada producto |
| `POST /api/perfiles/:id/lista` | Dueño | Agrega un producto (400 si no es compatible con ese perro) |
| `DELETE /api/perfiles/:id/lista/:productoId` | Dueño | Quita un producto de la lista |

### Razas (TheDogAPI)

| Ruta | Acceso | Qué hace |
| --- | --- | --- |
| `GET /api/razas?q=` | Token | Busca razas, con sugerencia de tamaño según el peso |
| `GET /api/razas/:id` | Token | Detalle de una raza |

### Pedidos

| Ruta | Acceso | Qué hace |
| --- | --- | --- |
| `POST /api/pedidos` | Token | Crea un pedido |
| `GET /api/pedidos/mios` | Token | Los pedidos del usuario |
| `GET /api/pedidos/:id` | Dueño o admin | Detalle de un pedido (403 si es de otra persona) |
| `PATCH /api/pedidos/:id/cancelar` | Dueño | Cancela el pedido si está pendiente o preparando (el stock vuelve) |
| `GET /api/pedidos` | Admin | Todos los pedidos, con `?estado=` y paginado |
| `PATCH /api/pedidos/:id/estado` | Admin | Cambia el estado (solo transiciones permitidas) |
| `PATCH /api/pedidos/:id/pago` | Admin | Confirma que llegó el efectivo o la transferencia |

## Cómo funciona un pedido

El cliente manda **solo ids y cantidades**; nunca precios ni totales:

```json
{
  "items": [{ "productoId": "...", "perfilId": "...", "cantidad": 2 }],
  "tipoEntrega": "envio",
  "direccionEnvio": "Av. Belgrano 123, Catamarca",
  "metodoPago": "efectivo"
}
```

**Entrega.** `tipoEntrega` puede ser:

- `envio` (por defecto): exige `direccionEnvio`.
- `retiro`: no lleva dirección y el pedido guarda la sucursal en `lugarRetiro`. En el frontend, el estado `enviado` se muestra como "listo para retirar".

**Qué hace el servidor al crear un pedido:**

1. Exige sesión.
2. Busca cada producto y cada perro en la base.
3. Rechaza el pedido entero si algún producto no es compatible con su perro (400) o si no alcanza el stock (409).
4. Calcula el total con los precios reales y descuenta el stock.
5. Guarda una copia del nombre y del precio de cada producto, para que los cambios futuros no alteren compras viejas.

**Estados:** `pendiente` → `preparando` → `enviado` → `entregado`. Se puede pasar a `cancelado` desde `pendiente` o `preparando`.

**Pago simulado** (no se cobra dinero real ni se guardan tarjetas):

| Método | Resultado |
| --- | --- |
| `efectivo`, `transferencia` | `estadoPago: pendiente` hasta que el admin lo confirme |
| `tarjeta` | Se envían solo `ultimosDigitos` (4 dígitos). Terminada en `0000` se rechaza (402 y no se crea el pedido); con cualquier otro número se aprueba (`pagado`) |

## Regla de compatibilidad

Un producto sirve para un perro si el **tamaño** del perro está en `tamanos[]` del producto y su **etapa** está en `etapas[]`. Un array vacío significa "apto para todos". La regla vive en `src/utils/compatibilidad.js` (`esCompatible`) y se usa en la lista de deseos y en el filtro `compatibleCon`. También se aplica al crear pedidos.

## Filtros de `GET /api/productos`

Todos son opcionales y se pueden combinar: `GET /api/productos?q=hueso&categoria=<id>&precioMax=10000&tamano=grande&etapa=adulto&orden=precio_asc&page=1&limit=12`

| Parámetro | Qué hace |
| --- | --- |
| `q` | Texto: busca en nombre, marca y descripción |
| `categoria` | Id de una categoría |
| `precioMin`, `precioMax` | Rango de precio |
| `tamano` | `pequeño`, `mediano` o `grande`. Incluye los productos "aptos para todos" (sin tamaños definidos) |
| `etapa` | `cachorro`, `adulto` o `senior`. Mismo criterio |
| `compatibleCon` | Id de un perfil propio: trae solo lo apto para ese perro (requiere sesión) |
| `orden` | `novedad` (por defecto), `precio_asc`, `precio_desc`, `popularidad`, `nombre` |
| `page`, `limit` | Paginado (por defecto 1 y 12; el máximo de `limit` es 50) |

La respuesta trae `productos` y `paginacion` (`total`, `pagina`, `limite`, `totalPaginas`, `hayAnterior`, `haySiguiente`).

## Errores

Todas las respuestas de error tienen la misma forma:

```json
{ "mensaje": "Hay datos inválidos.", "errores": [{ "campo": "email", "mensaje": "El email no tiene un formato válido" }] }
```

| Código | Cuándo |
| --- | --- |
| 400 | Datos inválidos o JSON mal escrito |
| 401 | Falta el token, es falso o venció; o credenciales incorrectas |
| 403 | Hay sesión, pero el rol no tiene permiso |
| 404 | Ruta inexistente |
| 402 | Pago con tarjeta rechazado (no se crea el pedido) |
| 409 | Email ya registrado, o stock insuficiente |
| 500 | Error interno |

## Estructura

```
src/
├── config/        # env.js (variables de entorno) y database.js (conexión a Mongo)
├── models/        # Usuario, Categoria, Producto, Perfil, ListaDeseo, Pedido (esquemas de Mongoose)
├── controllers/   # Lógica de cada endpoint
├── routes/        # Qué URL llama a qué controlador y con qué pasos previos
├── middlewares/   # proteger (JWT), roles, validar (Zod), errores
├── validators/    # Esquemas de Zod para validar lo que llega
├── integraciones/ # dogApi.js (todo lo de TheDogAPI)
├── utils/         # ErrorApp, asyncHandler, token, escaparRegex, compatibilidad, perfiles, pagoSimulado
├── scripts/       # seedAdmin.js, seedCatalogo.js, probar.js y limpiarPruebas.js
├── app.js         # Configura Express
└── server.js      # Conecta a la base y arranca el servidor
```

## Cómo viaja una petición protegida

1. El cliente envía `Authorization: Bearer <token>`.
2. `proteger` verifica la firma y la vigencia del token y busca al usuario en la base.
3. `soloAdmin` (si la ruta lo pide) revisa el rol: si no es admin, responde 403.
4. `validar` revisa el cuerpo con Zod y descarta campos de más.
5. El controlador hace el trabajo; si algo falla, el error llega a `manejarErrores`.

## Seguridad aplicada

- Las contraseñas se guardan con hash (bcrypt), nunca en texto plano, y no salen en ninguna respuesta.
- El rol no se acepta desde el registro: todo registro nuevo es `cliente`.
- Si falla el login se devuelve el mismo mensaje para email o contraseña, para no dar pistas.
- Los permisos se verifican en el servidor, no solo ocultando botones en el frontend.
- El `.env` y `node_modules` están en `.gitignore`.

## Despliegue

- **Base de datos:** MongoDB Atlas (con acceso permitido desde cualquier IP; la seguridad la dan el usuario y la contraseña de la base).
- **API:** Render, servicio web conectado a este repositorio. Build: `npm install`. Start: `npm start`.
- **Variables de entorno en Render:** `MONGODB_URI`, `JWT_SECRET` (distinta de la local), `JWT_EXPIRES_IN`, `NODE_ENV=production`, `CORS_ORIGIN` (direcciones del frontend separadas por coma) y `DOG_API_KEY`. Render asigna `PORT` solo.
- El plan gratuito de Render duerme el servicio tras un rato sin uso: la primera petición puede tardar hasta un minuto.
- Para probar la API desplegada: `npm run probar -- https://pawstore-api.onrender.com/api`

## Frontend

La interfaz en React está en otro repositorio: https://github.com/GonzaloGM-prog/pawstore-web (publicada en https://pawstoreweb.netlify.app).

## Autor

Gonzalo Miranda · Proyecto final de la diplomatura en desarrollo web (React y MERN).