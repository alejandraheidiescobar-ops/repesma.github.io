"use strict";

// ============================================================
// REPESMA - VENTAS CON VARIOS PRODUCTOS
// Este archivo se carga después de app.js
// ============================================================

const CLAVE_GUARDADO = "repesma_datos";
let avisoGuardado = false;

// ---------- Guardado automático en el navegador ----------

function guardarDatos() {
    try {
        localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(baseDatos));
    } catch (error) {
        if (!avisoGuardado) {
            alert("No se pudo guardar en el navegador. Exporta a Excel para no perder los datos.");
            avisoGuardado = true;
        }
    }
}

try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
    if (guardado) baseDatos = { ...baseDatos, ...guardado };
} catch (error) {
    console.error("No se pudieron leer los datos guardados:", error);
}

// ---------- Utilidades ----------

const bs = n => "Bs " + convertirNumero(n).toFixed(2);

function hoy() {
    const f = new Date();
    return [f.getFullYear(), f.getMonth() + 1, f.getDate()]
        .map(v => String(v).padStart(2, "0")).join("-");
}

// Convierte 31/12/2026 a 2026-12-31 (fechas escritas a mano)
function fechaISO(texto) {
    const t = String(texto ?? "").trim();
    const m = t.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : t;
}

function nuevaVentaVacia() {
    return { id: null, fecha: hoy(), cliente: "", vendedor: "", metodo: "Efectivo", items: [] };
}

let venta = nuevaVentaVacia();
let filtro = { tipo: "dia", valor: hoy(), texto: "" };

const totalVenta = () => venta.items.reduce(
    (s, i) => s + convertirNumero(i.cantidad) * convertirNumero(i.precio), 0);

const opciones = tabla => (baseDatos[tabla] || [])
    .map(r => `<option value="${escaparHTML(r.nombre)}"></option>`).join("");

// ---------- DETALLE DE VENTA ----------

function mostrarDetalle() {
    document.getElementById("contenido").innerHTML = `
    <section class="seccion-tabla">
        <div class="titulo-seccion">
            <h2>${venta.id ? "Editar venta " + escaparHTML(venta.id) : "Nueva venta"}</h2>
            <button type="button" class="btn btn-secundario" data-venta="limpiar">Vaciar formulario</button>
        </div>

        <div class="panel form-grid">
            <div class="campo-formulario">
                <label for="vCliente">Cliente</label>
                <input id="vCliente" data-dato="cliente" list="listaClientes" value="${escaparHTML(venta.cliente)}">
                <datalist id="listaClientes">${opciones("clientes")}</datalist>
            </div>
            <div class="campo-formulario">
                <label for="vVendedor">Vendedor</label>
                <input id="vVendedor" data-dato="vendedor" list="listaVendedores" value="${escaparHTML(venta.vendedor)}">
                <datalist id="listaVendedores">${opciones("vendedores")}</datalist>
            </div>
            <div class="campo-formulario">
                <label for="vFecha">Fecha</label>
                <input type="date" id="vFecha" data-dato="fecha" value="${escaparHTML(venta.fecha)}">
            </div>
            <div class="campo-formulario">
                <label for="vMetodo">Método de pago</label>
                <select id="vMetodo" data-dato="metodo">
                    ${["Efectivo", "QR", "Transferencia", "Tarjeta", "Crédito"].map(m =>
                        `<option ${m === venta.metodo ? "selected" : ""}>${m}</option>`).join("")}
                </select>
            </div>
        </div>

        <div class="panel campo-formulario">
            <label for="vBuscar">Agregar producto</label>
            <input type="search" id="vBuscar" autocomplete="off"
                placeholder="Escribe código, marca o medida y elige de la lista…">
            <div id="vResultados" class="lista-productos" hidden></div>
        </div>

        <div class="tabla-contenedor">
            <table>
                <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio unitario (Bs)</th>
                    <th>Subtotal</th><th>Acciones</th></tr></thead>
                <tbody>
                    ${venta.items.map((item, i) => `
                    <tr>
                        <td>${escaparHTML(item.producto)}</td>
                        <td><input class="num" type="number" min="1" step="any" data-i="${i}"
                            data-item="cantidad" value="${escaparHTML(item.cantidad)}"></td>
                        <td><input class="num" type="number" min="0" step="any" data-i="${i}"
                            data-item="precio" value="${escaparHTML(item.precio)}" placeholder="Sin precio"></td>
                        <td id="sub${i}">${bs(item.cantidad * item.precio)}</td>
                        <td><button type="button" class="btn-eliminar" data-venta="quitar" data-i="${i}">Quitar</button></td>
                    </tr>`).join("") || `<tr><td colspan="5">Busca un producto para agregarlo a la venta.</td></tr>`}
                </tbody>
            </table>
        </div>

        <div class="pie-venta">
            <strong id="vTotal">Total: ${bs(totalVenta())}</strong>
            <button type="button" class="btn btn-principal" data-venta="guardar">Guardar venta</button>
        </div>
    </section>`;
}

let resultados = [];

function buscarProductos(texto) {
    const caja = document.getElementById("vResultados");
    const palabras = texto.split(/\s+/).map(normalizar).filter(Boolean);

    if (!palabras.length) {
        caja.hidden = true;
        return;
    }

    resultados = baseDatos.productos.filter(p => {
        const todo = normalizar([etiquetaProducto(p), p.categoria, p.descripcion].join(" "));
        return palabras.every(x => todo.includes(x));
    }).slice(0, 50);

    caja.innerHTML = resultados.map((p, i) => `
        <button type="button" data-venta="agregar" data-i="${i}">
            ${miniatura(p.imagen)}
            <span>
                <strong>${escaparHTML(p.marca)} ${escaparHTML(p.codigo)}</strong>
                <small>${escaparHTML([p.categoria, textoMedidas(p),
                    p.precio_venta ? bs(p.precio_venta) : "Sin precio",
                    "Stock: " + (p.stock || "0")].filter(Boolean).join(" · "))}</small>
            </span>
        </button>`).join("") || "<p>No hay coincidencias.</p>";

    caja.hidden = false;
}

function agregarProducto(p) {
    if (!p) return;
    const etiqueta = etiquetaProducto(p);
    const existe = venta.items.find(i => i.producto === etiqueta);

    if (existe) {
        existe.cantidad = convertirNumero(existe.cantidad) + 1;
    } else {
        venta.items.push({ producto: etiqueta, cantidad: 1, precio: p.precio_venta });
    }

    mostrarDetalle();
    document.getElementById("vBuscar").focus();
}

function guardarVenta() {
    if (!venta.cliente.trim()) return alert("Escribe el nombre del cliente.");
    if (!venta.vendedor.trim()) return alert("Escribe el nombre del vendedor.");
    if (!venta.fecha) return alert("Elige la fecha.");
    if (!venta.items.length) return alert("Agrega al menos un producto.");

    if (venta.items.some(i => convertirNumero(i.cantidad) <= 0 || convertirNumero(i.precio) <= 0)) {
        return alert("Revisa que cada producto tenga cantidad y precio mayores a 0.");
    }

    const id = venta.id || generarID("ventas");
    const registro = {
        id_venta: id,
        fecha: venta.fecha,
        cliente: venta.cliente.trim(),
        vendedor: venta.vendedor.trim(),
        total: totalVenta().toFixed(2),
        metodo_pago: venta.metodo
    };

    const posicion = baseDatos.ventas.findIndex(v => v.id_venta === id);
    if (posicion >= 0) baseDatos.ventas[posicion] = registro;
    else baseDatos.ventas.push(registro);

    baseDatos.detalle_venta = baseDatos.detalle_venta.filter(d => d.id_venta !== id);

    venta.items.forEach(item => baseDatos.detalle_venta.push({
        id_detalle: generarID("detalle_venta"),
        id_venta: id,
        producto: item.producto,
        cantidad: String(item.cantidad),
        precio_unitario: convertirNumero(item.precio).toFixed(2),
        subtotal: (convertirNumero(item.cantidad) * convertirNumero(item.precio)).toFixed(2)
    }));

    filtro = { tipo: "dia", valor: registro.fecha, texto: "" };
    venta = nuevaVentaVacia();
    navegar("ventas");
}

// ---------- VENTAS ----------

function mostrarVentas() {
    const tipoCampo = { dia: "date", mes: "month", anio: "number" }[filtro.tipo];

    document.getElementById("contenido").innerHTML = `
    <section class="seccion-tabla">
        <div class="titulo-seccion">
            <h2>Ventas</h2>
            <button type="button" class="btn btn-principal" data-venta="nueva">+ Nueva venta</button>
        </div>

        <div class="filtros">
            <select id="fTipo" class="buscador" aria-label="Periodo">
                ${[["dia", "Por día"], ["mes", "Por mes"], ["anio", "Por año"], ["todo", "Todas"]].map(([v, t]) =>
                    `<option value="${v}" ${v === filtro.tipo ? "selected" : ""}>${t}</option>`).join("")}
            </select>
            ${tipoCampo ? `<input id="fValor" class="buscador" type="${tipoCampo}"
                value="${escaparHTML(filtro.valor)}" aria-label="Fecha a consultar">` : ""}
            <input id="fTexto" class="buscador" type="search" value="${escaparHTML(filtro.texto)}"
                placeholder="Buscar cliente o vendedor…">
        </div>

        <div id="listaVentas"></div>
    </section>`;

    listarVentas();
}

function listarVentas() {
    const texto = normalizar(filtro.texto);

    const lista = baseDatos.ventas.filter(v =>
        (filtro.tipo === "todo" || fechaISO(v.fecha).startsWith(filtro.valor)) &&
        normalizar(v.cliente + " " + v.vendedor).includes(texto)
    ).sort((a, b) => fechaISO(b.fecha).localeCompare(fechaISO(a.fecha)));

    const total = lista.reduce((s, v) => s + convertirNumero(v.total), 0);

    document.getElementById("listaVentas").innerHTML = `
        <p class="resumen">${lista.length} venta(s). Total vendido: <strong>${bs(total)}</strong></p>
        ${lista.map(v => `
        <details class="panel">
            <summary>
                <strong>${escaparHTML(v.cliente)}</strong>
                <span>${escaparHTML(v.fecha)}</span>
                <span>Vendedor: ${escaparHTML(v.vendedor)}</span>
                <span>${escaparHTML(v.metodo_pago)}</span>
                <strong>${bs(v.total)}</strong>
            </summary>
            <div class="tabla-contenedor">
                <table>
                    <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr></thead>
                    <tbody>${baseDatos.detalle_venta.filter(d => d.id_venta === v.id_venta).map(d => `
                        <tr><td>${escaparHTML(d.producto)}</td><td>${escaparHTML(d.cantidad)}</td>
                        <td>${bs(d.precio_unitario)}</td><td>${bs(d.subtotal)}</td></tr>`).join("")}
                    </tbody>
                </table>
            </div>
            <button type="button" class="btn-editar" data-venta="editar" data-id="${escaparHTML(v.id_venta)}">Editar</button>
            <button type="button" class="btn-eliminar" data-venta="eliminar" data-id="${escaparHTML(v.id_venta)}">Eliminar</button>
        </details>`).join("") || "<p>No hay ventas en este periodo.</p>"}`;
}

// ---------- Eventos ----------

document.addEventListener("input", e => {
    const t = e.target;

    if (t.dataset.dato) venta[t.dataset.dato] = t.value;

    if (t.dataset.item) {
        const item = venta.items[t.dataset.i];
        item[t.dataset.item] = t.value;
        document.getElementById("sub" + t.dataset.i).textContent =
            bs(convertirNumero(item.cantidad) * convertirNumero(item.precio));
        document.getElementById("vTotal").textContent = "Total: " + bs(totalVenta());
    }

    if (t.id === "vBuscar") buscarProductos(t.value);

    if (t.id === "fTipo") {
        const largo = { dia: 10, mes: 7, anio: 4, todo: 0 }[t.value];
        filtro.tipo = t.value;
        filtro.valor = hoy().slice(0, largo);
        mostrarVentas();
    }

    if (t.id === "fValor") { filtro.valor = t.value; listarVentas(); }
    if (t.id === "fTexto") { filtro.texto = t.value; listarVentas(); }
});

document.addEventListener("keydown", e => {
    if (e.target.id === "vBuscar" && e.key === "Enter") {
        e.preventDefault();
        if (e.target.value.trim()) agregarProducto(resultados[0]);
    }
});

document.addEventListener("click", e => {
    const boton = e.target.closest("[data-venta]");
    if (!boton) return;

    const { venta: accion, i, id } = boton.dataset;

    if (accion === "agregar") agregarProducto(resultados[i]);
    if (accion === "quitar") { venta.items.splice(i, 1); mostrarDetalle(); }
    if (accion === "guardar") guardarVenta();
    if (accion === "limpiar") { venta = nuevaVentaVacia(); mostrarDetalle(); }
    if (accion === "nueva") { venta = nuevaVentaVacia(); navegar("detalle_venta"); }

    if (accion === "editar") {
        const v = baseDatos.ventas.find(x => x.id_venta === id);
        venta = {
            id,
            fecha: fechaISO(v.fecha),
            cliente: v.cliente,
            vendedor: v.vendedor,
            metodo: v.metodo_pago,
            items: baseDatos.detalle_venta.filter(d => d.id_venta === id).map(d =>
                ({ producto: d.producto, cantidad: d.cantidad, precio: d.precio_unitario }))
        };
        navegar("detalle_venta");
    }

    if (accion === "eliminar" && confirm("¿Eliminar esta venta y su detalle?")) {
        baseDatos.ventas = baseDatos.ventas.filter(v => v.id_venta !== id);
        baseDatos.detalle_venta = baseDatos.detalle_venta.filter(d => d.id_venta !== id);
        guardarDatos();
        listarVentas();
    }
});

// ---------- Conexión con app.js ----------

const tablaOriginal = mostrarTabla;
const inicioOriginal = mostrarInicio;

mostrarTabla = function (clave) {
    if (clave === "ventas") mostrarVentas();
    else if (clave === "detalle_venta") mostrarDetalle();
    else tablaOriginal(clave);
    guardarDatos();
};

mostrarInicio = function () {
    inicioOriginal();
    guardarDatos();
};

navegar("inicio");
