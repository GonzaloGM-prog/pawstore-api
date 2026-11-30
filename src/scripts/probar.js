// Prueba rápida de la API: recorre los casos principales y muestra ✅ o ❌.
// Uso (con el servidor corriendo en otra terminal):  npm run probar
// Otra dirección:  npm run probar -- https://tu-api.onrender.com/api
import "dotenv/config";

const BASE = process.argv[2] || `http://localhost:${process.env.PORT || 4000}/api`;
const sufijo = Date.now();
const password = "Clave1234";

let fallos = 0;
let total = 0;

function verificar(descripcion, condicion, detalle = "") {
  total += 1;
  if (condicion) {
    console.log(`✅ ${descripcion}`);
  } else {
    fallos += 1;
    console.log(`❌ ${descripcion} ${detalle}`);
  }
}

async function pedir(metodo, ruta, { cuerpo, token } = {}) {
  const respuesta = await fetch(`${BASE}${ruta}`, {
    method: metodo,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    // la respuesta no tenía JSON
  }
  return { status: respuesta.status, datos };
}

async function main() {
  console.log(`Probando ${BASE}\n`);

  let r = await pedir("GET", "/salud");
  verificar("La API responde en /salud", r.status === 200 && r.datos?.ok === true, `(status ${r.status})`);

  const emailCliente = `cliente${sufijo}@prueba.com`;
  r = await pedir("POST", "/auth/registro", {
    cuerpo: { nombre: "Cliente Prueba", email: emailCliente, password },
  });
  const tokenCliente = r.datos?.token;
  verificar("Registro correcto (201 con token)", r.status === 201 && Boolean(tokenCliente), `(status ${r.status})`);
  verificar("El usuario nuevo es cliente", r.datos?.usuario?.rol === "cliente");
  verificar("La respuesta no incluye la contraseña", r.datos?.usuario && !("password" in r.datos.usuario));

  r = await pedir("POST", "/auth/registro", {
    cuerpo: { nombre: "Cliente Prueba", email: emailCliente, password },
  });
  verificar("Email repetido responde 409", r.status === 409, `(status ${r.status})`);

  r = await pedir("POST", "/auth/registro", {
    cuerpo: { nombre: "A", email: "no-es-un-email", password: "123" },
  });
  verificar("Datos inválidos responden 400 con detalle", r.status === 400 && Array.isArray(r.datos?.errores), `(status ${r.status})`);

  r = await pedir("POST", "/auth/registro", {
    cuerpo: { nombre: "Intento Admin", email: `intruso${sufijo}@prueba.com`, password, rol: "admin" },
  });
  verificar("No se puede registrar un admin mandando rol: admin", r.status === 201 && r.datos?.usuario?.rol === "cliente");

  r = await pedir("POST", "/auth/login", { cuerpo: { email: emailCliente, password } });
  verificar("Login correcto (200 con token)", r.status === 200 && Boolean(r.datos?.token), `(status ${r.status})`);

  r = await pedir("POST", "/auth/login", { cuerpo: { email: emailCliente, password: "Equivocada1" } });
  verificar("Contraseña incorrecta responde 401", r.status === 401, `(status ${r.status})`);

  r = await pedir("GET", "/auth/me");
  verificar("/auth/me sin token responde 401", r.status === 401, `(status ${r.status})`);

  r = await pedir("GET", "/auth/me", { token: "token.falso.123" });
  verificar("/auth/me con token falso responde 401", r.status === 401, `(status ${r.status})`);

  r = await pedir("GET", "/auth/me", { token: tokenCliente });
  verificar("/auth/me con token devuelve al usuario", r.status === 200 && r.datos?.usuario?.email === emailCliente, `(status ${r.status})`);

  r = await pedir("GET", "/usuarios", { token: tokenCliente });
  verificar("Un cliente NO puede listar usuarios (403)", r.status === 403, `(status ${r.status})`);

  r = await pedir("PUT", "/usuarios/me", { token: tokenCliente, cuerpo: { nombre: "Nombre Nuevo" } });
  verificar("El cliente edita su propio nombre", r.status === 200 && r.datos?.usuario?.nombre === "Nombre Nuevo", `(status ${r.status})`);

  r = await pedir("PUT", "/usuarios/me", { token: tokenCliente, cuerpo: { rol: "admin" } });
  verificar("No puede cambiarse el rol (400)", r.status === 400, `(status ${r.status})`);

  r = await pedir("GET", "/ruta-que-no-existe");
  verificar("Una ruta inexistente responde 404", r.status === 404, `(status ${r.status})`);

  let tokenAdminGlobal = null;
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const login = await pedir("POST", "/auth/login", {
      cuerpo: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
    });
    tokenAdminGlobal = login.datos?.token || null;
  }

  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    r = await pedir("POST", "/auth/login", {
      cuerpo: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
    });
    const tokenAdmin = r.datos?.token;
    verificar("Login del admin (creado con seed:admin)", r.status === 200 && r.datos?.usuario?.rol === "admin", `(status ${r.status}; ¿ejecutaste npm run seed:admin?)`);

    if (tokenAdmin) {
      r = await pedir("GET", "/usuarios", { token: tokenAdmin });
      verificar("El admin SÍ puede listar usuarios", r.status === 200 && Array.isArray(r.datos?.usuarios), `(status ${r.status})`);
    }
  } else {
    console.log("⏭️  Se omite la prueba del admin: completá ADMIN_EMAIL y ADMIN_PASSWORD en .env y ejecutá npm run seed:admin.");
  }


  // ---------- Parte 2: catálogo ----------
  console.log("\n— Catálogo —");

  r = await pedir("GET", "/categorias");
  verificar("GET /categorias es público (200)", r.status === 200 && Array.isArray(r.datos?.categorias), `(status ${r.status})`);

  r = await pedir("GET", "/productos");
  verificar("GET /productos es público y trae paginación", r.status === 200 && r.datos?.paginacion?.limite === 12, `(status ${r.status})`);

  r = await pedir("GET", "/productos?page=0");
  verificar("page=0 responde 400", r.status === 400, `(status ${r.status})`);

  r = await pedir("GET", "/productos?limit=500");
  verificar("limit=500 responde 400 (máximo 50)", r.status === 400, `(status ${r.status})`);

  r = await pedir("GET", "/productos?precioMin=900&precioMax=100");
  verificar("precioMin mayor que precioMax responde 400", r.status === 400, `(status ${r.status})`);

  r = await pedir("GET", "/productos?tamano=enorme");
  verificar("tamano inválido responde 400", r.status === 400, `(status ${r.status})`);

  r = await pedir("POST", "/productos", { token: tokenCliente, cuerpo: { nombre: "X", precio: 1 } });
  verificar("Un cliente NO puede crear productos (403)", r.status === 403, `(status ${r.status})`);

  r = await pedir("POST", "/categorias", { cuerpo: { nombre: "Sin sesión" } });
  verificar("Sin token no se puede crear una categoría (401)", r.status === 401, `(status ${r.status})`);

  if (tokenAdminGlobal) {
    const etiqueta = `Zz${sufijo}`; // texto único para encontrar solo los productos de esta prueba

    r = await pedir("POST", "/categorias", { token: tokenAdminGlobal, cuerpo: { nombre: `Categoria ${etiqueta}` } });
    const categoriaId = r.datos?.categoria?._id;
    verificar("El admin crea una categoría (201)", r.status === 201 && Boolean(categoriaId), `(status ${r.status})`);

    r = await pedir("POST", "/categorias", { token: tokenAdminGlobal, cuerpo: { nombre: `categoria ${etiqueta.toLowerCase()}` } });
    verificar("Categoría repetida (aunque cambien las mayúsculas) responde 409", r.status === 409, `(status ${r.status})`);

    const crear = (datos) =>
      pedir("POST", "/productos", { token: tokenAdminGlobal, cuerpo: { categoria: categoriaId, ...datos } });

    r = await crear({ nombre: `Hueso ${etiqueta}`, precio: 1000, stock: 5, tamanos: ["grande"], etapas: ["adulto"] });
    const productoId = r.datos?.producto?._id;
    verificar("El admin crea un producto (201)", r.status === 201 && Boolean(productoId), `(status ${r.status})`);

    await crear({ nombre: `Pelota ${etiqueta}`, precio: 2000, stock: 5 }); // sin tamanos ni etapas = apto para todos
    await crear({ nombre: `Collar ${etiqueta}`, precio: 3000, stock: 5, tamanos: ["pequeño"], etapas: ["cachorro"] });

    r = await crear({ nombre: `Malo ${etiqueta}`, precio: -5 });
    verificar("Precio negativo responde 400", r.status === 400, `(status ${r.status})`);

    r = await pedir("POST", "/productos", {
      token: tokenAdminGlobal,
      cuerpo: { nombre: `Huérfano ${etiqueta}`, precio: 10, categoria: "64b7f0a2c3d4e5f6a7b8c9d0" },
    });
    verificar("Categoría inexistente responde 400", r.status === 400, `(status ${r.status})`);

    r = await pedir("GET", `/productos?q=${etiqueta}`);
    verificar("Búsqueda por texto encuentra los 3 productos", r.datos?.paginacion?.total === 3, `(total ${r.datos?.paginacion?.total})`);

    r = await pedir("GET", `/productos?q=${etiqueta}&limit=2&page=2`);
    verificar("Paginado: página 2 de 2 con 1 producto", r.datos?.productos?.length === 1 && r.datos?.paginacion?.totalPaginas === 2 && r.datos?.paginacion?.haySiguiente === false, `(${JSON.stringify(r.datos?.paginacion)})`);

    r = await pedir("GET", `/productos?q=${etiqueta}&precioMin=1500&precioMax=2500`);
    verificar("Filtro de precio devuelve solo la pelota", r.datos?.paginacion?.total === 1 && r.datos?.productos?.[0]?.nombre.startsWith("Pelota"));

    r = await pedir("GET", `/productos?q=${etiqueta}&tamano=grande`);
    verificar("tamano=grande trae el hueso y la pelota (apto para todos), no el collar", r.datos?.paginacion?.total === 2);

    r = await pedir("GET", `/productos?q=${etiqueta}&tamano=pequeño&etapa=cachorro`);
    verificar("tamano + etapa se combinan (collar y pelota)", r.datos?.paginacion?.total === 2);

    r = await pedir("GET", `/productos?q=${etiqueta}&orden=precio_desc`);
    verificar("Orden por precio descendente", r.datos?.productos?.[0]?.nombre.startsWith("Collar"));

    r = await pedir("GET", `/productos?q=${etiqueta}&categoria=${categoriaId}`);
    verificar("Filtro por categoría", r.datos?.paginacion?.total === 3);

    r = await pedir("GET", `/productos/${productoId}`);
    const vistas1 = r.datos?.producto?.vistas;
    r = await pedir("GET", `/productos/${productoId}`);
    verificar("El detalle suma una vista en cada visita", r.status === 200 && r.datos?.producto?.vistas === vistas1 + 1, `(vistas ${vistas1} -> ${r.datos?.producto?.vistas})`);

    r = await pedir("GET", "/productos/esto-no-es-un-id");
    verificar("Un id mal formado responde 400", r.status === 400, `(status ${r.status})`);

    r = await pedir("GET", "/productos/64b7f0a2c3d4e5f6a7b8c9d0");
    verificar("Un producto inexistente responde 404", r.status === 404, `(status ${r.status})`);

    r = await pedir("PUT", `/productos/${productoId}`, { token: tokenAdminGlobal, cuerpo: { stock: 99 } });
    verificar("El admin edita el stock", r.status === 200 && r.datos?.producto?.stock === 99, `(status ${r.status})`);

    r = await pedir("DELETE", `/categorias/${categoriaId}`, { token: tokenAdminGlobal });
    verificar("No se desactiva una categoría con productos activos (409)", r.status === 409, `(status ${r.status})`);

    r = await pedir("DELETE", `/productos/${productoId}`, { token: tokenAdminGlobal });
    verificar("El admin desactiva un producto", r.status === 200 && r.datos?.producto?.activo === false, `(status ${r.status})`);

    r = await pedir("GET", `/productos/${productoId}`);
    verificar("Un producto desactivado ya no se ve en el detalle público (404)", r.status === 404, `(status ${r.status})`);

    r = await pedir("GET", `/productos?q=${etiqueta}`);
    verificar("Y desaparece del listado público", r.datos?.paginacion?.total === 2);

    r = await pedir("GET", `/productos?q=${etiqueta}&incluirInactivos=true`, { token: tokenAdminGlobal });
    verificar("El admin lo sigue viendo con incluirInactivos=true", r.datos?.paginacion?.total === 3);

    r = await pedir("GET", `/productos?q=${etiqueta}&incluirInactivos=true`);
    verificar("Un visitante NO puede ver inactivos aunque lo pida", r.datos?.paginacion?.total === 2);

    // Se dejan desactivados los productos y la categoría de la prueba para no ensuciar el catálogo
    const lista = await pedir("GET", `/productos?q=${etiqueta}`);
    for (const p of lista.datos?.productos || []) {
      await pedir("DELETE", `/productos/${p._id}`, { token: tokenAdminGlobal });
    }
    r = await pedir("DELETE", `/categorias/${categoriaId}`, { token: tokenAdminGlobal });
    verificar("Sin productos activos, la categoría se desactiva", r.status === 200 && r.datos?.categoria?.activa === false, `(status ${r.status})`);
  } else {
    console.log("⏭️  Se omiten las pruebas del admin sobre el catálogo (falta ADMIN_EMAIL / ADMIN_PASSWORD o seed:admin).");
  }


  // ---------- Parte 3: perfiles, lista de deseos y razas ----------
  console.log("\n— Perfiles, lista de deseos y razas —");

  r = await pedir("POST", "/auth/registro", {
    cuerpo: { nombre: "Otro Cliente", email: `otro${sufijo}@prueba.com`, password },
  });
  const tokenOtro = r.datos?.token;

  r = await pedir("GET", "/perfiles");
  verificar("Sin token no se ven perfiles (401)", r.status === 401, `(status ${r.status})`);

  r = await pedir("POST", "/perfiles", { token: tokenCliente, cuerpo: { nombre: "Luna", tamano: "enorme", etapa: "cachorro" } });
  verificar("Perfil con tamaño inválido responde 400", r.status === 400, `(status ${r.status})`);

  r = await pedir("POST", "/perfiles", {
    token: tokenCliente,
    cuerpo: { nombre: "Luna", raza: "Mestizo", tamano: "pequeño", etapa: "cachorro", peso: 4 },
  });
  const perfilId = r.datos?.perfil?._id;
  verificar("El cliente crea el perfil de su perro (201)", r.status === 201 && Boolean(perfilId), `(status ${r.status})`);

  r = await pedir("GET", "/perfiles", { token: tokenCliente });
  verificar("Lista sus perfiles", r.status === 200 && r.datos?.perfiles?.some((p) => p._id === perfilId), `(status ${r.status})`);

  r = await pedir("GET", `/perfiles/${perfilId}`, { token: tokenOtro });
  verificar("Otro usuario NO puede ver el perfil ajeno (403)", r.status === 403, `(status ${r.status})`);

  r = await pedir("GET", "/perfiles/64b7f0a2c3d4e5f6a7b8c9d0", { token: tokenCliente });
  verificar("Un perfil inexistente responde 404", r.status === 404, `(status ${r.status})`);

  r = await pedir("PUT", `/perfiles/${perfilId}`, { token: tokenOtro, cuerpo: { nombre: "Robado" } });
  verificar("Otro usuario NO puede editar el perfil ajeno (403)", r.status === 403, `(status ${r.status})`);

  r = await pedir("PUT", `/perfiles/${perfilId}`, { token: tokenCliente, cuerpo: { nombre: "Luna II" } });
  verificar("El dueño edita su perfil", r.status === 200 && r.datos?.perfil?.nombre === "Luna II", `(status ${r.status})`);

  r = await pedir("GET", "/razas?q=beagle");
  verificar("/razas sin token responde 401", r.status === 401, `(status ${r.status})`);

  r = await pedir("GET", "/razas?q=a", { token: tokenCliente });
  verificar("/razas con menos de 2 letras responde 400", r.status === 400, `(status ${r.status})`);

  r = await pedir("GET", "/razas?q=beagle", { token: tokenCliente });
  verificar(
    "/razas responde 200 con razas (o 503/502 si falta la clave DOG_API_KEY o no hay internet)",
    [200, 502, 503].includes(r.status),
    `(status ${r.status})`
  );
  if (r.status === 200) {
    verificar("Cada raza trae nombre y sugerencia de tamaño", r.datos?.razas?.length > 0 && "sugerenciaTamano" in r.datos.razas[0]);
  } else {
    console.log(`   ℹ️  El buscador de razas respondió ${r.status}: ${r.datos?.mensaje}`);
  }

  if (tokenAdminGlobal) {
    const etiqueta3 = `Yy${sufijo}`;
    const admin = { token: tokenAdminGlobal };

    r = await pedir("POST", "/categorias", { ...admin, cuerpo: { nombre: `Categoria ${etiqueta3}` } });
    const cat3 = r.datos?.categoria?._id;
    const crear3 = (datos) => pedir("POST", "/productos", { ...admin, cuerpo: { categoria: cat3, ...datos } });

    r = await crear3({ nombre: `Hueso ${etiqueta3}`, precio: 1000, stock: 5, tamanos: ["mediano", "grande"], etapas: ["adulto", "senior"] });
    const hueso = r.datos?.producto?._id;
    r = await crear3({ nombre: `Pelota ${etiqueta3}`, precio: 2000, stock: 5 });
    const pelota = r.datos?.producto?._id;
    r = await crear3({ nombre: `Collar ${etiqueta3}`, precio: 3000, stock: 5, tamanos: ["pequeño"], etapas: ["cachorro"] });
    const collar = r.datos?.producto?._id;

    // Luna es pequeña y cachorra
    r = await pedir("POST", `/perfiles/${perfilId}/lista`, { token: tokenCliente, cuerpo: { productoId: pelota } });
    verificar("Agrega a la lista un producto apto para todos (201)", r.status === 201, `(status ${r.status})`);

    r = await pedir("POST", `/perfiles/${perfilId}/lista`, { token: tokenCliente, cuerpo: { productoId: pelota } });
    verificar("Agregar el mismo producto dos veces responde 409", r.status === 409, `(status ${r.status})`);

    r = await pedir("POST", `/perfiles/${perfilId}/lista`, { token: tokenCliente, cuerpo: { productoId: hueso } });
    verificar("LA REGLA: un hueso para adultos grandes NO entra en la lista de una cachorra pequeña (400)", r.status === 400, `(status ${r.status})`);
    verificar("El 400 explica el motivo", String(r.datos?.mensaje).includes("no es apto"), `(${r.datos?.mensaje})`);

    r = await pedir("POST", `/perfiles/${perfilId}/lista`, { token: tokenCliente, cuerpo: { productoId: "64b7f0a2c3d4e5f6a7b8c9d0" } });
    verificar("Producto inexistente responde 404", r.status === 404, `(status ${r.status})`);

    r = await pedir("POST", `/perfiles/${perfilId}/lista`, { token: tokenCliente, cuerpo: {} });
    verificar("Sin productoId responde 400", r.status === 400, `(status ${r.status})`);

    r = await pedir("POST", `/perfiles/${perfilId}/lista`, { token: tokenOtro, cuerpo: { productoId: pelota } });
    verificar("Otro usuario NO puede agregar a la lista ajena (403)", r.status === 403, `(status ${r.status})`);

    r = await pedir("GET", `/perfiles/${perfilId}/lista`, { token: tokenCliente });
    verificar("La lista muestra el producto, marcado como compatible", r.status === 200 && r.datos?.total === 1 && r.datos?.lista?.[0]?.compatible === true, `(status ${r.status})`);

    // Filtro "compatible con mi perro"
    r = await pedir("GET", `/productos?q=${etiqueta3}&compatibleCon=${perfilId}`, { token: tokenCliente });
    const nombres = (r.datos?.productos || []).map((p) => p.nombre.split(" ")[0]);
    verificar("compatibleCon trae la pelota y el collar, y NO el hueso", r.status === 200 && nombres.length === 2 && !nombres.includes("Hueso"), `(${nombres.join(", ")})`);

    r = await pedir("GET", `/productos?q=${etiqueta3}&compatibleCon=${perfilId}`);
    verificar("compatibleCon sin sesión responde 401", r.status === 401, `(status ${r.status})`);

    r = await pedir("GET", `/productos?q=${etiqueta3}&compatibleCon=${perfilId}`, { token: tokenOtro });
    verificar("compatibleCon con el perfil de otro responde 403", r.status === 403, `(status ${r.status})`);

    r = await pedir("GET", "/productos?compatibleCon=abc", { token: tokenCliente });
    verificar("compatibleCon con un id mal escrito responde 400", r.status === 400, `(status ${r.status})`);

    // Si el perro cambia, la regla se vuelve a evaluar
    r = await pedir("PUT", `/perfiles/${perfilId}`, { token: tokenCliente, cuerpo: { tamano: "grande", etapa: "adulto" } });
    r = await pedir("POST", `/perfiles/${perfilId}/lista`, { token: tokenCliente, cuerpo: { productoId: hueso } });
    verificar("Cuando el perro pasa a grande y adulto, el hueso ya entra (201)", r.status === 201, `(status ${r.status})`);

    await pedir("PUT", `/perfiles/${perfilId}`, { token: tokenCliente, cuerpo: { tamano: "pequeño", etapa: "cachorro" } });
    r = await pedir("GET", `/perfiles/${perfilId}/lista`, { token: tokenCliente });
    const itemHueso = r.datos?.lista?.find((i) => i.producto?._id === hueso);
    verificar("Si vuelve a ser cachorro, la lista marca el hueso como NO compatible y da el motivo", itemHueso?.compatible === false && Boolean(itemHueso?.motivo), `(${JSON.stringify(itemHueso?.compatible)})`);

    r = await pedir("DELETE", `/perfiles/${perfilId}/lista/${pelota}`, { token: tokenCliente });
    verificar("Quita un producto de la lista", r.status === 200, `(status ${r.status})`);

    r = await pedir("DELETE", `/perfiles/${perfilId}/lista/${pelota}`, { token: tokenCliente });
    verificar("Quitar algo que no está responde 404", r.status === 404, `(status ${r.status})`);

    // Limpieza
    for (const id of [hueso, pelota, collar]) await pedir("DELETE", `/productos/${id}`, admin);
    await pedir("DELETE", `/categorias/${cat3}`, admin);
  } else {
    console.log("⏭️  Se omiten las pruebas de la lista de deseos (necesitan el admin: ADMIN_EMAIL / ADMIN_PASSWORD y npm run seed:admin).");
  }

  r = await pedir("DELETE", `/perfiles/${perfilId}`, { token: tokenOtro });
  verificar("Otro usuario NO puede borrar el perfil ajeno (403)", r.status === 403, `(status ${r.status})`);

  r = await pedir("DELETE", `/perfiles/${perfilId}`, { token: tokenCliente });
  verificar("El dueño borra su perfil", r.status === 200, `(status ${r.status})`);

  r = await pedir("GET", `/perfiles/${perfilId}`, { token: tokenCliente });
  verificar("El perfil borrado ya no existe (404)", r.status === 404, `(status ${r.status})`);


  // ---------- Parte 4: pedidos y pago simulado ----------
  console.log("\n— Pedidos —");

  r = await pedir("POST", "/pedidos", { cuerpo: { items: [], direccionEnvio: "Av. Belgrano 123", metodoPago: "efectivo" } });
  verificar("Sin sesión no se puede comprar (401)", r.status === 401, `(status ${r.status})`);

  r = await pedir("POST", "/pedidos", { token: tokenCliente, cuerpo: { items: [], direccionEnvio: "Av. Belgrano 123", metodoPago: "efectivo" } });
  verificar("Un pedido sin productos responde 400", r.status === 400, `(status ${r.status})`);

  r = await pedir("GET", "/pedidos", { token: tokenCliente });
  verificar("Un cliente NO puede ver todos los pedidos (403)", r.status === 403, `(status ${r.status})`);

  if (tokenAdminGlobal) {
    const etiqueta4 = `Xx${sufijo}`;
    const admin = { token: tokenAdminGlobal };

    r = await pedir("POST", "/categorias", { ...admin, cuerpo: { nombre: `Categoria ${etiqueta4}` } });
    const cat4 = r.datos?.categoria?._id;
    const crear4 = (datos) => pedir("POST", "/productos", { ...admin, cuerpo: { categoria: cat4, ...datos } });

    r = await crear4({ nombre: `Pelota ${etiqueta4}`, precio: 2000, stock: 5 });
    const pelota = r.datos?.producto?._id;
    r = await crear4({ nombre: `Collar ${etiqueta4}`, precio: 3000, stock: 3, tamanos: ["pequeño"], etapas: ["cachorro"] });
    const collar = r.datos?.producto?._id;
    r = await crear4({ nombre: `Hueso ${etiqueta4}`, precio: 1000, stock: 5, tamanos: ["grande"], etapas: ["adulto"] });
    const hueso = r.datos?.producto?._id;

    r = await pedir("POST", "/perfiles", { token: tokenCliente, cuerpo: { nombre: "Luna", tamano: "pequeño", etapa: "cachorro" } });
    const luna = r.datos?.perfil?._id;

    const stockDe = async (id) => (await pedir("GET", `/productos/${id}`)).datos?.producto?.stock;
    const comprar = (items, extra = {}, token = tokenCliente) =>
      pedir("POST", "/pedidos", {
        token,
        cuerpo: { items, direccionEnvio: "Av. Belgrano 123, Catamarca", metodoPago: "efectivo", ...extra },
      });
    const linea = (productoId, cantidad, perfilId = luna) => ({ productoId, perfilId, cantidad });

    // Casos que deben fallar
    r = await comprar([linea(hueso, 1)]);
    verificar("LA REGLA en el pedido: un hueso para adultos grandes NO se puede comprar para una cachorra pequeña (400)", r.status === 400 && String(r.datos?.mensaje).includes("no es apto"), `(status ${r.status})`);
    verificar("Y el stock del hueso no cambió", (await stockDe(hueso)) === 5);

    r = await comprar([linea(pelota, 1)], {}, tokenOtro);
    verificar("No se puede comprar para el perro de otra persona (403)", r.status === 403, `(status ${r.status})`);

    r = await comprar([linea(pelota, 99)]);
    verificar("Más cantidad que stock responde 409", r.status === 409, `(status ${r.status}: ${r.datos?.mensaje})`);

    r = await comprar([linea("64b7f0a2c3d4e5f6a7b8c9d0", 1)]);
    verificar("Un producto inexistente responde 404", r.status === 404, `(status ${r.status})`);

    r = await comprar([linea(pelota, 1)], { metodoPago: "tarjeta" });
    verificar("Tarjeta sin los últimos 4 dígitos responde 400", r.status === 400, `(status ${r.status})`);

    // Pedido 1: efectivo, dos productos
    r = await comprar([linea(pelota, 2), linea(collar, 1)]);
    const pedido1 = r.datos?.pedido;
    verificar("Pedido en efectivo creado (201)", r.status === 201 && Boolean(pedido1?._id), `(status ${r.status}: ${r.datos?.mensaje})`);
    verificar("El total lo calcula el servidor: 2 x 2000 + 3000 = 7000", pedido1?.total === 7000, `(total ${pedido1?.total})`);
    verificar("Queda pendiente, con pago pendiente y un código PAW-", pedido1?.estado === "pendiente" && pedido1?.estadoPago === "pendiente" && String(pedido1?.codigo).startsWith("PAW-"));
    verificar("El pedido guarda copia del nombre y precio", pedido1?.items?.[0]?.precioUnitario === 2000 && pedido1?.items?.[0]?.nombre.startsWith("Pelota"));
    verificar("El stock bajó (pelota 5 -> 3, collar 3 -> 2)", (await stockDe(pelota)) === 3 && (await stockDe(collar)) === 2);

    // Pedido 2: transferencia, y el cliente intenta bajar el precio
    r = await comprar([{ ...linea(pelota, 1), precioUnitario: 1 }], { metodoPago: "transferencia", total: 1 });
    const pedido2 = r.datos?.pedido;
    verificar("Aunque el cliente mande un precio falso, se usa el de la base (total 2000)", r.status === 201 && pedido2?.total === 2000, `(total ${pedido2?.total})`);

    // Tarjeta rechazada y aprobada
    r = await comprar([linea(collar, 1)], { metodoPago: "tarjeta", ultimosDigitos: "0000" });
    verificar("Tarjeta rechazada (simulación) responde 402", r.status === 402, `(status ${r.status})`);
    verificar("Con el pago rechazado no se toca el stock", (await stockDe(collar)) === 2);

    r = await comprar([linea(collar, 1)], { metodoPago: "tarjeta", ultimosDigitos: "4242" });
    const pedido3 = r.datos?.pedido;
    verificar("Tarjeta aprobada: pedido creado con pago 'pagado'", r.status === 201 && pedido3?.estadoPago === "pagado", `(status ${r.status})`);

    // Consultas
    r = await pedir("GET", "/pedidos/mios", { token: tokenCliente });
    verificar("El cliente ve sus pedidos", r.status === 200 && r.datos?.total >= 3);

    r = await pedir("GET", "/pedidos/mios", { token: tokenOtro });
    verificar("Otro cliente no ve los pedidos ajenos", r.status === 200 && r.datos?.total === 0);

    r = await pedir("GET", `/pedidos/${pedido1._id}`, { token: tokenOtro });
    verificar("Otro cliente NO puede ver un pedido ajeno (403)", r.status === 403, `(status ${r.status})`);

    r = await pedir("GET", `/pedidos/${pedido1._id}`, { token: tokenCliente });
    verificar("El dueño ve su pedido", r.status === 200 && r.datos?.pedido?._id === pedido1._id);

    r = await pedir("GET", `/pedidos/${pedido1._id}`, admin);
    verificar("El admin ve cualquier pedido", r.status === 200);

    r = await pedir("GET", "/pedidos?limit=50", admin);
    verificar("El admin lista todos los pedidos con paginación", r.status === 200 && r.datos?.pedidos?.some((x) => x._id === pedido1._id) && Boolean(r.datos?.paginacion), `(status ${r.status})`);

    // Estados y pago
    r = await pedir("PATCH", `/pedidos/${pedido1._id}/estado`, { token: tokenCliente, cuerpo: { estado: "preparando" } });
    verificar("Un cliente NO puede cambiar el estado (403)", r.status === 403, `(status ${r.status})`);

    r = await pedir("PATCH", `/pedidos/${pedido1._id}/estado`, { ...admin, cuerpo: { estado: "entregado" } });
    verificar("No se puede saltar de 'pendiente' a 'entregado' (409)", r.status === 409, `(status ${r.status})`);

    r = await pedir("PATCH", `/pedidos/${pedido1._id}/estado`, { ...admin, cuerpo: { estado: "preparando" } });
    verificar("El admin pasa el pedido a 'preparando'", r.status === 200 && r.datos?.pedido?.estado === "preparando", `(status ${r.status})`);

    r = await pedir("PATCH", `/pedidos/${pedido2._id}/pago`, { ...admin, cuerpo: { estadoPago: "pagado" } });
    verificar("El admin confirma el pago de la transferencia", r.status === 200 && r.datos?.pedido?.estadoPago === "pagado", `(status ${r.status})`);

    r = await pedir("PATCH", `/pedidos/${pedido2._id}/pago`, { ...admin, cuerpo: { estadoPago: "pagado" } });
    verificar("Confirmar dos veces el mismo pago responde 409", r.status === 409, `(status ${r.status})`);

    r = await pedir("PATCH", `/pedidos/${pedido1._id}/pago`, { token: tokenCliente, cuerpo: { estadoPago: "pagado" } });
    verificar("Un cliente NO puede marcar su pedido como pagado (403)", r.status === 403, `(status ${r.status})`);

    r = await pedir("PATCH", `/pedidos/${pedido1._id}/estado`, { ...admin, cuerpo: { estado: "cancelado" } });
    verificar("El admin cancela el pedido", r.status === 200 && r.datos?.pedido?.estado === "cancelado", `(status ${r.status})`);
    verificar("Al cancelar, el stock vuelve (pelota 4, collar 2)", (await stockDe(pelota)) === 2 + 2 && (await stockDe(collar)) === 1 + 1);

    r = await pedir("PATCH", `/pedidos/${pedido1._id}/estado`, { ...admin, cuerpo: { estado: "preparando" } });
    verificar("Un pedido cancelado no se puede reabrir (409)", r.status === 409, `(status ${r.status})`);

    r = await pedir("GET", "/pedidos?estado=cancelado&limit=50", admin);
    verificar("Filtro por estado: solo cancelados", r.status === 200 && r.datos?.pedidos?.length > 0 && r.datos.pedidos.every((x) => x.estado === "cancelado"));

    // Limpieza
    for (const id of [pelota, collar, hueso]) await pedir("DELETE", `/productos/${id}`, admin);
    await pedir("DELETE", `/categorias/${cat4}`, admin);
    await pedir("DELETE", `/perfiles/${luna}`, { token: tokenCliente });
  } else {
    console.log("⏭️  Se omiten las pruebas de compra (necesitan el admin para crear productos de prueba).");
  }

  console.log(`\n${total - fallos} de ${total} pruebas correctas.`);
  if (fallos > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error("No se pudo conectar con la API. ¿Está corriendo (npm run dev)?\n", error.message);
  process.exitCode = 1;
});
