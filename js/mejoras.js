"use strict";

// REPESMA - Panel con gráficos, financiamiento, filtros e informes PDF
// Se carga después de ventas.js

delete configuracion.codigos; // Se eliminó la ventana Códigos

const idDe = etiqueta => String(etiqueta).split(" | ")[0];
const num = v => convertirNumero(v);
const h = v => escaparHTML(v);

// ---------- STOCK AUTOMÁTICO (compras suman, ventas restan) ----------

function movimientos() {
    const m = {};
    const sumar = (lista, signo) => lista.forEach(r => {
        m[idDe(r.producto)] = (m[idDe(r.producto)] || 0) + signo * num(r.cantidad);
    });
    sumar(baseDatos.compras, 1);
    sumar(baseDatos.detalle_venta, -1);
    return m;
}

const guardarBase = guardarDatos;

guardarDatos = function () {
    const actual = movimientos();
    const antes = baseDatos.aplicado;

    if (antes) {
        baseDatos.productos.forEach(p => {
            const cambio = (actual[p.id_producto] || 0) - (antes[p.id_producto] || 0);
            if (cambio) p.stock = String(num(p.stock) + cambio);
        });
    }

    // La primera vez solo se toma como punto de partida
    baseDatos.aplicado = actual;
    guardarBase();
};

// ---------- CÁLCULOS ----------

const enPeriodo = (lista, prefijo) => lista.filter(r => fechaISO(r.fecha).startsWith(prefijo));
const sumarCampo = (lista, campo) => lista.reduce((s, r) => s + num(r[campo]), 0);

function vendidos() {
    const m = {};
    baseDatos.detalle_venta.forEach(d => {
        m[idDe(d.producto)] = (m[idDe(d.producto)] || 0) + num(d.cantidad);
    });
    return m;
}

let reposicion = { stock: "3", categoria: "" };

function porReponer() {
    const v = vendidos();

    return baseDatos.productos.filter(p => {
        const s = num(p.stock);
        const okStock = reposicion.stock === "0" ? s <= 0
            : reposicion.stock === "todos" ? s <= 3
            : s === Number(reposicion.stock);
        return okStock && (!reposicion.categoria || p.categoria === reposicion.categoria);
    }).map(p => {
        const n = v[p.id_producto] || 0;
        return { p, vendido: n, prioridad: n >= 3 ? "Alta" : n >= 1 ? "Media" : "Baja" };
    }).sort((a, b) => b.vendido - a.vendido || num(a.p.stock) - num(b.p.stock));
}

const filaReponer = (x, i) => [i + 1, x.prioridad, `${x.p.marca} ${x.p.codigo}`,
    x.p.categoria, textoMedidas(x.p), x.p.stock || "0", x.vendido];

const CABECERA_REPONER = ["N°", "Prioridad", "Producto", "Categoría", "Medidas", "Stock", "Vendidos"];

const tabla = (cabecera, filas, vacio) => `
    <div class="tabla-contenedor"><table>
        <thead><tr>${cabecera.map(c => `<th>${c}</th>`).join("")}</tr></thead>
        <tbody>${filas.map(f => `<tr>${f.map(c => `<td>${h(c)}</td>`).join("")}</tr>`).join("")
            || `<tr><td colspan="${cabecera.length}">${vacio}</td></tr>`}</tbody>
    </table></div>`;

function barras(titulo, datos, formato) {
    const max = Math.max(1, ...datos.map(d => d[1]));
    return `<div class="panel"><h3>${titulo}</h3>
        ${datos.map(([etiqueta, valor]) => `
        <div class="barra">
            <span>${h(etiqueta)}</span>
            <div><i style="width:${valor / max * 100}%"></i></div>
            <b>${formato(valor)}</b>
        </div>`).join("") || "<p>Todavía no hay ventas registradas.</p>"}
    </div>`;
}

function datosGraficos() {
    const f = new Date();
    const dos = n => String(n).padStart(2, "0");

    const dias = [...Array(7)].map((_, i) => {
        const d = new Date(f.getFullYear(), f.getMonth(), f.getDate() - 6 + i);
        const iso = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
        return [`${dos(d.getDate())}/${dos(d.getMonth() + 1)}`,
            sumarCampo(enPeriodo(baseDatos.ventas, iso), "total")];
    });

    const meses = [...Array(6)].map((_, i) => {
        const d = new Date(f.getFullYear(), f.getMonth() - 5 + i, 1);
        const iso = `${d.getFullYear()}-${dos(d.getMonth() + 1)}`;
        return [`${dos(d.getMonth() + 1)}/${d.getFullYear()}`,
            sumarCampo(enPeriodo(baseDatos.ventas, iso), "total")];
    });

    const top = Object.entries(vendidos()).sort((a, b) => b[1] - a[1]).slice(0, 8)
        .map(([id, n]) => {
            const p = baseDatos.productos.find(x => x.id_producto === id);
            return [p ? `${p.marca} ${p.codigo}` : id, n];
        });

    return { dias, meses, top };
}

// ---------- INICIO ----------

mostrarInicio = function () {
    const { dias, meses, top } = datosGraficos();
    const tarjeta = (t, v) => `<div class="card"><h3>${t}</h3><p>${v}</p></div>`;
    const opcion = (v, t, sel) => `<option value="${h(v)}" ${v === sel ? "selected" : ""}>${h(t)}</option>`;

    document.getElementById("contenido").innerHTML = `
    <section class="dashboard">
        <div class="titulo-seccion">
            <h2>Cómo va la empresa</h2>
            <button type="button" class="btn btn-pdf" data-pdf="general">⬇ Descargar informe PDF</button>
        </div>

        <div class="dashboard-cards">
            ${tarjeta("Vendido hoy", bs(sumarCampo(enPeriodo(baseDatos.ventas, hoy()), "total")))}
            ${tarjeta("Vendido este mes", bs(sumarCampo(enPeriodo(baseDatos.ventas, hoy().slice(0, 7)), "total")))}
            ${tarjeta("Vendido este año", bs(sumarCampo(enPeriodo(baseDatos.ventas, hoy().slice(0, 4)), "total")))}
            ${tarjeta("Productos registrados", baseDatos.productos.length)}
        </div>

        <div class="graficos">
            ${barras("Ventas de los últimos 7 días", dias, bs)}
            ${barras("Ventas de los últimos 6 meses", meses, bs)}
            ${barras("Productos más vendidos (unidades)", top, v => v)}
        </div>

        <h2>Productos por reponer</h2>
        <div class="filtros">
            <select id="rStock" class="buscador" aria-label="Existencias">
                ${[["1", "Queda 1"], ["2", "Quedan 2"], ["3", "Quedan 3"], ["todos", "3 o menos"], ["0", "Agotados"]]
                    .map(([v, t]) => opcion(v, t, reposicion.stock)).join("")}
            </select>
            <select id="rCategoria" class="buscador" aria-label="Categoría">
                ${opcion("", "Todas las categorías", reposicion.categoria)}
                ${baseDatos.categorias.map(c => opcion(c.nombre, c.nombre, reposicion.categoria)).join("")}
            </select>
        </div>
        <div id="listaReponer"></div>
    </section>`;

    listarReponer();
    guardarDatos();
};

function listarReponer() {
    const lista = porReponer();
    document.getElementById("listaReponer").innerHTML =
        `<p>${lista.length} producto(s), primero los más vendidos.
            ${lista.length > 100 ? "Se muestran 100; el PDF los incluye todos." : ""}</p>` +
        tabla(CABECERA_REPONER, lista.slice(0, 100).map(filaReponer), "No hay productos con ese stock.");
}

// ---------- FINANCIAMIENTO ----------

let finanzas = { tipo: "dia", valor: hoy() };

function resumenFinanzas(prefijo) {
    const ventas = enPeriodo(baseDatos.ventas, prefijo);
    const compras = enPeriodo(baseDatos.compras, prefijo);
    const gastos = enPeriodo(baseDatos.gastos, prefijo);
    const ingreso = sumarCampo(ventas, "total");
    const compra = sumarCampo(compras, "total");
    const gasto = sumarCampo(gastos, "monto");
    return { ventas, compras, gastos, ingreso, compra, gasto, balance: ingreso - compra - gasto };
}

const detalleFinanzas = r => [
    ["Ventas", ["Fecha", "Cliente", "Vendedor", "Pago", "Total"],
        r.ventas.map(v => [v.fecha, v.cliente, v.vendedor, v.metodo_pago, bs(v.total)])],
    ["Compras", ["Fecha", "Proveedor", "Producto", "Cantidad", "Total"],
        r.compras.map(c => [c.fecha, c.proveedor, c.producto, c.cantidad, bs(c.total)])],
    ["Gastos", ["Fecha", "Concepto", "Categoría", "Monto"],
        r.gastos.map(g => [g.fecha, g.concepto, g.categoria, bs(g.monto)])]
];

function mostrarFinanzas() {
    const r = resumenFinanzas(finanzas.valor);
    const campo = { dia: "date", mes: "month", anio: "number" }[finanzas.tipo];

    document.getElementById("contenido").innerHTML = `
    <section class="seccion-tabla">
        <div class="titulo-seccion">
            <h2>Financiamiento</h2>
            <button type="button" class="btn btn-pdf" data-pdf="diario">⬇ DESCARGAR INFORME DIARIO</button>
        </div>
        <div class="filtros">
            <select id="gTipo" class="buscador" aria-label="Periodo">
                ${[["dia", "Por día"], ["mes", "Por mes"], ["anio", "Por año"]].map(([v, t]) =>
                    `<option value="${v}" ${v === finanzas.tipo ? "selected" : ""}>${t}</option>`).join("")}
            </select>
            <input id="gValor" class="buscador" type="${campo}" value="${h(finanzas.valor)}" aria-label="Fecha">
        </div>
        <div class="dashboard-cards">
            ${[["Ingresos por ventas", r.ingreso], ["Gastado en compras", r.compra],
                ["Otros gastos", r.gasto], ["Balance (ingresos − egresos)", r.balance]].map(([t, v]) =>
                `<div class="card ${v < 0 ? "negativo" : ""}"><h3>${t}</h3><p>${bs(v)}</p></div>`).join("")}
        </div>
        ${detalleFinanzas(r).map(([t, c, f]) => `<h3>${t}</h3>${tabla(c, f, "Sin registros en este periodo.")}`).join("")}
    </section>`;
}

// ---------- INFORMES PDF ----------

function crearPDF(titulo, archivo, secciones) {
    if (!window.jspdf) return alert("No se cargó la biblioteca PDF. Revisa tu conexión a Internet.");

    const doc = new window.jspdf.jsPDF();
    doc.setFontSize(16);
    doc.text("REPESMA - " + titulo, 14, 16);
    doc.setFontSize(9);
    doc.text("Generado el " + new Date().toLocaleString("es-BO"), 14, 22);
    let y = 30;

    secciones.forEach(([nombre, cabecera, filas]) => {
        if (y > 260) { doc.addPage(); y = 18; }
        doc.setFontSize(12);
        doc.text(nombre, 14, y);
        doc.autoTable({
            startY: y + 3,
            head: [cabecera],
            body: filas.length ? filas : [["Sin registros", ...Array(cabecera.length - 1).fill("")]],
            styles: { fontSize: 8 },
            headStyles: { fillColor: [18, 59, 99] }
        });
        y = doc.lastAutoTable.finalY + 10;
    });

    doc.save(archivo);
}

function informeGeneral() {
    const { dias, meses, top } = datosGraficos();
    const dinero = lista => lista.map(([a, b]) => [a, bs(b)]);

    crearPDF("Informe general", `Informe_REPESMA_${hoy()}.pdf`, [
        ["Ventas de los últimos 7 días", ["Día", "Total"], dinero(dias)],
        ["Ventas de los últimos 6 meses", ["Mes", "Total"], dinero(meses)],
        ["Productos más vendidos", ["Producto", "Unidades"], top],
        ["Productos por reponer (según el filtro elegido)", CABECERA_REPONER, porReponer().map(filaReponer)]
    ]);
}

function informeDiario() {
    const dia = finanzas.tipo === "dia" ? finanzas.valor : hoy();
    const r = resumenFinanzas(dia);

    crearPDF("Informe diario " + dia, `Informe_diario_${dia}.pdf`, [
        ["Resumen del día", ["Concepto", "Monto"], [["Ingresos por ventas", bs(r.ingreso)],
            ["Compras", bs(r.compra)], ["Otros gastos", bs(r.gasto)], ["Balance", bs(r.balance)]]],
        ...detalleFinanzas(r)
    ]);
}

// ---------- PRODUCTOS: filtro por categoría y buscador ----------

let filtroProd = { categoria: "", texto: "" };

function aplicarFiltroProductos() {
    const palabras = filtroProd.texto.split(/\s+/).map(normalizar).filter(Boolean);
    let visibles = 0;

    document.querySelectorAll(".seccion-tabla tbody tr").forEach(fila => {
        const boton = fila.querySelector("[data-indice]");
        if (!boton) return;
        const p = baseDatos.productos[boton.dataset.indice];
        const todo = normalizar(fila.textContent);
        fila.hidden = !((!filtroProd.categoria || p.categoria === filtroProd.categoria) &&
            palabras.every(x => todo.includes(x)));
        if (!fila.hidden) visibles++;
    });

    document.querySelectorAll("[data-categoria]").forEach(b => {
        const activo = b.dataset.categoria === filtroProd.categoria;
        b.className = "btn " + (activo ? "btn-principal" : "btn-secundario");
        b.setAttribute("aria-pressed", activo);
    });

    document.getElementById("conteo").textContent = visibles + " producto(s)";
}

const tablaConVentas = mostrarTabla;

mostrarTabla = function (clave) {
    if (clave === "finanzas") return mostrarFinanzas();

    tablaConVentas(clave);
    if (clave !== "productos") return;

    const buscador = document.getElementById("filtroProductos");
    buscador.id = "buscaProd";
    buscador.value = filtroProd.texto;
    buscador.insertAdjacentHTML("beforebegin", `<div class="filtros categorias">
        ${["", ...baseDatos.categorias.map(c => c.nombre)].map(c =>
            `<button type="button" data-categoria="${h(c)}">${h(c || "Todos")}</button>`).join("")}
        <span id="conteo"></span></div>`);
    aplicarFiltroProductos();
};

// Permite navegar a la nueva pestaña
configuracion.finanzas = { titulo: "Financiamiento", hoja: "Finanzas", columnas: {} };
Object.defineProperty(configuracion, "finanzas", { enumerable: false }); // no se exporta a Excel

// ---------- COMPRAS Y GASTOS: fecha automática y buscador ----------

const formularioBase = abrirFormulario;

abrirFormulario = function (clave, indice = null) {
    formularioBase(clave, indice);
    const form = document.getElementById("camposFormulario");

    const fecha = form.querySelector('[name="fecha"]');
    if (fecha) {
        const anterior = fechaISO(fecha.value);
        fecha.type = "date";
        fecha.value = indice === null ? hoy() : anterior;
    }

    if (clave !== "compras") return;

    const caja = form.querySelector('[data-campo="producto"]');
    const valor = caja.querySelector("input").value;
    caja.innerHTML = "<label>Producto</label>" + controlBuscador(valor);

    const entrada = caja.querySelector('[name="producto"]');
    const lista = caja.querySelector("#listaProductos");
    const campo = n => form.querySelector(`[name="${n}"]`);
    const calcular = () => {
        campo("total").value = (num(campo("cantidad").value) * num(campo("precio_unitario").value)).toFixed(2);
    };
    let encontrados = [];

    entrada.addEventListener("input", () => {
        const palabras = entrada.value.split(/\s+/).map(normalizar).filter(Boolean);
        encontrados = baseDatos.productos.filter(p => {
            const todo = normalizar(etiquetaProducto(p) + p.categoria + p.descripcion);
            return palabras.every(x => todo.includes(x));
        }).slice(0, 30);

        lista.innerHTML = encontrados.map((p, i) => `
            <button type="button" data-i="${i}">${miniatura(p.imagen)}<span>
                <strong>${h(p.marca)} ${h(p.codigo)}</strong>
                <small>${h(textoMedidas(p))} · Stock: ${h(p.stock || "0")}</small>
            </span></button>`).join("") || "<p>No está registrado. Agrégalo primero en Productos.</p>";
        lista.hidden = !palabras.length;
    });

    lista.addEventListener("click", e => {
        const boton = e.target.closest("[data-i]");
        if (!boton) return;
        const p = encontrados[boton.dataset.i];
        entrada.value = etiquetaProducto(p);
        campo("precio_unitario").value = p.precio_compra;
        lista.hidden = true;
        calcular();
    });

    campo("cantidad").addEventListener("input", calcular);
    campo("precio_unitario").addEventListener("input", calcular);
};

// ---------- EVENTOS ----------

document.addEventListener("input", e => {
    const { id, value } = e.target;

    if (id === "rStock") { reposicion.stock = value; listarReponer(); }
    if (id === "rCategoria") { reposicion.categoria = value; listarReponer(); }
    if (id === "buscaProd") { filtroProd.texto = value; aplicarFiltroProductos(); }
    if (id === "gValor") { finanzas.valor = value || hoy(); mostrarFinanzas(); }
    if (id === "gTipo") {
        finanzas = { tipo: value, valor: hoy().slice(0, { dia: 10, mes: 7, anio: 4 }[value]) };
        mostrarFinanzas();
    }
});

document.addEventListener("click", e => {
    const categoria = e.target.closest("[data-categoria]");
    if (categoria) {
        filtroProd.categoria = categoria.dataset.categoria;
        aplicarFiltroProductos();
    }

    const pdf = e.target.closest("[data-pdf]");
    if (pdf) (pdf.dataset.pdf === "diario" ? informeDiario : informeGeneral)();
});

guardarDatos(); // punto de partida del stock
navegar("inicio");
