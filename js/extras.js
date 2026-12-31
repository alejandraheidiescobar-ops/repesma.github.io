"use strict";

// REPESMA - Compras múltiples, códigos de barras y escáner con cámara
// Se carga después de mejoras.js

// ---------- INICIO: el PDF solo lleva los productos por reponer ----------

informeGeneral = function () {
    crearPDF("Productos por reponer", `Reponer_${hoy()}.pdf`,
        [["Productos por reponer (según el filtro elegido)", CABECERA_REPONER,
            porReponer().map(filaReponer)]]);
};

const inicioAnterior = mostrarInicio;

mostrarInicio = function () {
    inicioAnterior();
    document.querySelector('[data-pdf="general"]').textContent = "⬇ PDF de productos por reponer";
};

// ---------- Buscador común ----------

function encontrarProductos(texto) {
    const palabras = texto.split(/\s+/).map(normalizar).filter(Boolean);
    if (!palabras.length) return [];

    return baseDatos.productos.filter(p => {
        const todo = normalizar([etiquetaProducto(p), p.categoria, p.descripcion].join(" "));
        return palabras.every(x => todo.includes(x));
    }).slice(0, 30);
}

function pintarResultados(caja, lista, texto) {
    caja.innerHTML = lista.map(p => `
        <button type="button" data-x="elegir" data-id="${h(p.id_producto)}">
            ${miniatura(p.imagen)}<span>
            <strong>${h(p.marca)} ${h(p.codigo)}</strong>
            <small>${h(p.id_producto)} · ${h(textoMedidas(p))} · Stock: ${h(p.stock || "0")}</small>
        </span></button>`).join("") || "<p>No hay coincidencias. Regístralo en Productos.</p>";
    caja.hidden = !texto.trim();
}

const buscadorHTML = (id, etiqueta) => `
    <div class="panel campo-formulario">
        <label for="${id}">${etiqueta}</label>
        <input type="search" id="${id}" autocomplete="off" placeholder="Código, marca, medida o ID…">
        <div id="${id}Lista" class="lista-productos" hidden></div>
    </div>`;

// ---------- COMPRAS ----------

const compraVacia = () => ({ id: null, fecha: hoy(), proveedor: "", items: [] });
let compra = compraVacia();

const totalCompra = () => compra.items.reduce((s, i) => s + num(i.cantidad) * num(i.precio), 0);

function mostrarCompras() {
    const grupos = {};
    baseDatos.compras.forEach(c => (grupos[c.id_compra] = grupos[c.id_compra] || []).push(c));
    const historial = Object.entries(grupos)
        .sort((a, b) => fechaISO(b[1][0].fecha).localeCompare(fechaISO(a[1][0].fecha)));

    document.getElementById("contenido").innerHTML = `
    <section class="seccion-tabla">
        <div class="titulo-seccion">
            <h2>${compra.id ? "Editar compra " + h(compra.id) : "Nueva compra"}</h2>
            <button type="button" class="btn btn-secundario" data-x="limpiar">Vaciar formulario</button>
        </div>
        <div class="panel form-grid">
            <div class="campo-formulario">
                <label for="cProv">Proveedor</label>
                <input id="cProv" data-cdato="proveedor" list="listaProv" value="${h(compra.proveedor)}">
                <datalist id="listaProv">${opciones("proveedores")}</datalist>
            </div>
            <div class="campo-formulario">
                <label for="cFecha">Fecha</label>
                <input type="date" id="cFecha" data-cdato="fecha" value="${h(compra.fecha)}">
            </div>
        </div>
        ${buscadorHTML("cBuscar", "Agregar producto")}
        <div class="tabla-contenedor"><table>
            <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio de compra (Bs)</th><th>Subtotal</th><th>Acciones</th></tr></thead>
            <tbody>${compra.items.map((it, i) => `
                <tr><td>${h(it.producto)}</td>
                    <td><input class="num" type="number" min="1" data-i="${i}" data-citem="cantidad" value="${h(it.cantidad)}"></td>
                    <td><input class="num" type="number" min="0" step="any" data-i="${i}" data-citem="precio" value="${h(it.precio)}"></td>
                    <td id="cSub${i}">${bs(num(it.cantidad) * num(it.precio))}</td>
                    <td><button type="button" class="btn-eliminar" data-x="quitar" data-i="${i}">Quitar</button></td></tr>`).join("")
                || `<tr><td colspan="5">Busca un producto para agregarlo.</td></tr>`}
            </tbody>
        </table></div>
        <div class="pie-venta">
            <strong id="cTotal">Total: ${bs(totalCompra())}</strong>
            <button type="button" class="btn btn-principal" data-x="guardar">Guardar compra</button>
        </div>

        <h2>Compras realizadas</h2>
        ${historial.map(([id, filas]) => `
        <details class="panel">
            <summary><strong>${h(filas[0].proveedor)}</strong><span>${h(filas[0].fecha)}</span>
                <span>${filas.length} producto(s)</span><strong>${bs(sumarCampo(filas, "total"))}</strong></summary>
            ${tabla(["Producto", "Cantidad", "Precio", "Subtotal"],
                filas.map(c => [c.producto, c.cantidad, bs(c.precio_unitario), bs(c.total)]), "")}
            <button type="button" class="btn-editar" data-x="editar" data-id="${h(id)}">Editar</button>
            <button type="button" class="btn-eliminar" data-x="eliminar" data-id="${h(id)}">Eliminar</button>
        </details>`).join("") || "<p>Todavía no hay compras.</p>"}
    </section>`;
}

function guardarCompra() {
    if (!compra.proveedor.trim()) return alert("Escribe el proveedor.");
    if (!compra.fecha) return alert("Elige la fecha.");
    if (!compra.items.length) return alert("Agrega al menos un producto.");
    if (compra.items.some(i => num(i.cantidad) <= 0 || num(i.precio) <= 0)) {
        return alert("Cada producto necesita cantidad y precio mayores a 0.");
    }

    const id = compra.id || generarID("compras");
    baseDatos.compras = baseDatos.compras.filter(c => c.id_compra !== id);

    compra.items.forEach(it => {
        baseDatos.compras.push({
            id_compra: id,
            fecha: compra.fecha,
            proveedor: compra.proveedor.trim(),
            producto: it.producto,
            cantidad: String(it.cantidad),
            precio_unitario: num(it.precio).toFixed(2),
            total: (num(it.cantidad) * num(it.precio)).toFixed(2)
        });
        // El último precio queda guardado para la próxima compra
        const p = baseDatos.productos.find(x => x.id_producto === idDe(it.producto));
        if (p) p.precio_compra = num(it.precio).toFixed(2);
    });

    compra = compraVacia();
    guardarDatos(); // suma el stock
    mostrarCompras();
    alert("Compra guardada.");
}

// ---------- CÓDIGOS DE BARRAS ----------

let etiquetas = []; // { id, copias }
let elegido = null;

const productoPorId = id => baseDatos.productos.find(p => p.id_producto === id);

function mostrarBarras() {
    etiquetas = etiquetas.filter(e => productoPorId(e.id));

    document.getElementById("contenido").innerHTML = `
    <section class="seccion-tabla">
        <div class="titulo-seccion">
            <h2>Códigos de barras</h2>
            <button type="button" class="btn btn-pdf" data-x="pdf">⬇ Descargar PDF</button>
        </div>
        ${buscadorHTML("bBuscar", "1. Selecciona un producto")}
        <div class="panel filtros">
            <span id="bElegido">Ningún producto seleccionado</span>
            <label for="bCopias">2. Cantidad de etiquetas</label>
            <input id="bCopias" class="num-copias" type="number" min="1" max="500" value="1">
            <button type="button" class="btn btn-principal" data-x="anadir">Añadir a la hoja</button>
        </div>
        <div class="tabla-contenedor"><table>
            <thead><tr><th>Producto</th><th>Código de barras</th><th>Etiquetas</th><th>Acciones</th></tr></thead>
            <tbody>${etiquetas.map((e, i) => `
                <tr><td>${h(etiquetaProducto(productoPorId(e.id)))}</td>
                    <td><canvas data-barra="${h(e.id)}"></canvas></td><td>${e.copias}</td>
                    <td><button type="button" class="btn-eliminar" data-x="sacar" data-i="${i}">Quitar</button></td></tr>`).join("")
                || `<tr><td colspan="4">La hoja está vacía.</td></tr>`}
            </tbody>
        </table></div>
        <p>${etiquetas.reduce((s, e) => s + e.copias, 0)} etiqueta(s). Entran 24 por hoja tamaño carta.</p>
    </section>`;

    if (window.JsBarcode) document.querySelectorAll("[data-barra]").forEach(c => dibujarBarra(c, c.dataset.barra));
}

function dibujarBarra(lienzo, id) {
    window.JsBarcode(lienzo, id, { format: "CODE128", width: 3, height: 80, fontSize: 24, margin: 30 });
}

function pdfEtiquetas() {
    if (!etiquetas.length) return alert("Añade al menos un producto a la hoja.");
    if (!window.jspdf || !window.JsBarcode) return alert("Faltan las bibliotecas. Revisa tu conexión a Internet.");

    const doc = new window.jspdf.jsPDF({ format: "letter" });
    let n = 0;

    etiquetas.forEach(e => {
        const p = productoPorId(e.id);
        const lienzo = document.createElement("canvas");
        dibujarBarra(lienzo, e.id);
        const imagen = lienzo.toDataURL("image/png");

        for (let k = 0; k < e.copias; k++, n++) {
            if (n && n % 24 === 0) doc.addPage();
            const x = 9 + (n % 3) * 66;
            const y = 11 + Math.floor((n % 24) / 3) * 32;
            doc.addImage(imagen, "PNG", x + 6, y + 1, 54, 22);
            doc.setFontSize(7);
            doc.text(`${p.marca} ${p.codigo} ${textoMedidas(p)}`.slice(0, 48), x + 33, y + 27, { align: "center" });
            doc.setDrawColor(200);
            doc.rect(x, y, 66, 32); // guía de corte
        }
    });

    doc.save(`Codigos_de_barras_${hoy()}.pdf`);
}

// ---------- ESCÁNER CON CÁMARA ----------

let lector = null;
let ultimo = { codigo: "", visto: 0 };

function pitido() {
    try {
        const audio = pitido.audio || (pitido.audio = new AudioContext());
        const tono = audio.createOscillator();
        tono.connect(audio.destination);
        tono.frequency.value = 900;
        tono.start();
        tono.stop(audio.currentTime + 0.12);
    } catch (error) { /* sin sonido */ }
}

function leido(texto) {
    const ahora = Date.now();
    // Mientras la etiqueta siga frente a la cámara no se vuelve a sumar
    const repetido = texto === ultimo.codigo && ahora - ultimo.visto < 2000;
    ultimo = { codigo: texto, visto: ahora };
    if (repetido) return;

    const aviso = document.getElementById("avisoEscaner");
    const p = productoPorId(texto.trim().toUpperCase());

    if (!p) {
        aviso.textContent = "Código no registrado: " + texto;
        return;
    }

    agregarProducto(p);
    document.activeElement.blur(); // evita que salga el teclado en el celular
    pitido();

    const item = venta.items.find(i => idDe(i.producto) === p.id_producto);
    aviso.textContent = `✔ ${p.marca} ${p.codigo} agregado (cantidad: ${item.cantidad}). Total: ${bs(totalVenta())}`;
}

async function abrirEscaner() {
    if (!window.Html5Qrcode) return alert("No se cargó el lector. Revisa tu conexión a Internet.");
    if (document.getElementById("escaner")) return;

    document.body.insertAdjacentHTML("beforeend", `
        <div id="escaner" class="modal" style="display:flex">
            <div class="modal-contenido">
                <div class="modal-cabecera"><h2>Escanear productos</h2></div>
                <div id="lector"></div>
                <p id="avisoEscaner" aria-live="polite">Acerca el código de barras a la cámara.</p>
                <div class="modal-acciones">
                    <button type="button" class="btn btn-pdf" data-x="cerrar">Cerrar cámara</button>
                </div>
            </div>
        </div>`);

    ultimo = { codigo: "", visto: 0 };
    const actual = new window.Html5Qrcode("lector", {
        formatsToSupport: [window.Html5QrcodeSupportedFormats.CODE_128]
    });

    try {
        await actual.start({ facingMode: "environment" },
            { fps: 10, qrbox: { width: 280, height: 130 } }, leido);
        lector = actual;
        // Si se cerró mientras la cámara arrancaba, apagarla
        if (!document.getElementById("escaner")) cerrarEscaner();
    } catch (error) {
        cerrarEscaner();
        alert("No se pudo abrir la cámara. Permite el acceso en el navegador.\n" + error);
    }
}

async function cerrarEscaner() {
    const actual = lector;
    lector = null;
    if (actual) {
        try { await actual.stop(); } catch (error) { console.error(error); }
    }
    document.getElementById("escaner")?.remove();
}

// ---------- CONEXIÓN ----------

Object.defineProperty(configuracion, "barras", {
    value: { titulo: "Códigos de barras", columnas: {} } // no se exporta a Excel
});

const tablaAnterior = mostrarTabla;

mostrarTabla = function (clave) {
    if (clave === "compras") { mostrarCompras(); return guardarDatos(); }
    if (clave === "barras") return mostrarBarras();

    tablaAnterior(clave);
};

// ventas.js llama a mostrarDetalle directamente, así que también se amplía
const detalleAnterior = mostrarDetalle;

mostrarDetalle = function () {
    detalleAnterior();
    document.querySelector("#contenido .titulo-seccion").insertAdjacentHTML("beforeend",
        `<button type="button" class="btn btn-principal" data-x="camara">📷 Escanear con cámara</button>`);
};

document.addEventListener("input", e => {
    const t = e.target;

    if (t.dataset.cdato) compra[t.dataset.cdato] = t.value;

    if (t.dataset.citem) {
        const it = compra.items[t.dataset.i];
        it[t.dataset.citem] = t.value;
        document.getElementById("cSub" + t.dataset.i).textContent = bs(num(it.cantidad) * num(it.precio));
        document.getElementById("cTotal").textContent = "Total: " + bs(totalCompra());
    }

    if (t.id === "cBuscar" || t.id === "bBuscar") {
        pintarResultados(document.getElementById(t.id + "Lista"), encontrarProductos(t.value), t.value);
    }
});

document.addEventListener("click", e => {
    const boton = e.target.closest("[data-x]");
    if (!boton) return;
    const { x, i, id } = boton.dataset;

    if (x === "elegir") {
        const p = productoPorId(id);

        if (boton.closest("#cBuscarLista")) {
            const etiqueta = etiquetaProducto(p);
            const existe = compra.items.find(it => it.producto === etiqueta);
            if (existe) existe.cantidad = num(existe.cantidad) + 1;
            else compra.items.push({ producto: etiqueta, cantidad: 1, precio: p.precio_compra });
            mostrarCompras();
        } else {
            elegido = id;
            document.getElementById("bElegido").textContent = etiquetaProducto(p);
            document.getElementById("bBuscarLista").hidden = true;
        }
    }

    if (x === "quitar") { compra.items.splice(i, 1); mostrarCompras(); }
    if (x === "limpiar") { compra = compraVacia(); mostrarCompras(); }
    if (x === "guardar") guardarCompra();

    if (x === "editar") {
        const filas = baseDatos.compras.filter(c => c.id_compra === id);
        compra = {
            id, fecha: fechaISO(filas[0].fecha), proveedor: filas[0].proveedor,
            items: filas.map(c => ({ producto: c.producto, cantidad: c.cantidad, precio: c.precio_unitario }))
        };
        mostrarCompras();
        window.scrollTo(0, 0);
    }

    if (x === "eliminar" && confirm("¿Eliminar esta compra? El stock se restará.")) {
        baseDatos.compras = baseDatos.compras.filter(c => c.id_compra !== id);
        if (compra.id === id) compra = compraVacia();
        guardarDatos();
        mostrarCompras();
    }

    if (x === "anadir") {
        const copias = Math.min(500, Math.floor(num(document.getElementById("bCopias").value)));
        if (!productoPorId(elegido)) return alert("Primero selecciona un producto.");
        if (copias < 1) return alert("Indica cuántas etiquetas quieres.");
        const existe = etiquetas.find(et => et.id === elegido);
        if (existe) existe.copias += copias;
        else etiquetas.push({ id: elegido, copias });
        elegido = null;
        mostrarBarras();
    }

    if (x === "sacar") { etiquetas.splice(i, 1); mostrarBarras(); }
    if (x === "pdf") pdfEtiquetas();
    if (x === "camara") abrirEscaner();
    if (x === "cerrar") cerrarEscaner();
});

navegar("inicio");
