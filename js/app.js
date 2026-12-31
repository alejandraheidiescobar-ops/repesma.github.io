
"use strict";

// ============================================================
// 1. CONFIGURACIÓN DE LAS HOJAS
// ============================================================

const configuracion = {

    compras: {
        titulo: "Compras",
        hoja: "Compras",
        columnas: {
            id_compra: "ID compra",
            fecha: "Fecha",
            proveedor: "Proveedor",
            producto: "Producto",
            cantidad: "Cantidad",
            precio_unitario: "Precio unitario",
            total: "Total"
        }
    },

    proveedores: {
        titulo: "Proveedores",
        hoja: "Proveedores",
        columnas: {
            id_proveedor: "ID proveedor",
            nombre: "Nombre",
            telefono: "Teléfono",
            direccion: "Dirección",
            correo: "Correo"
        }
    },

    clientes: {
        titulo: "Clientes",
        hoja: "Clientes",
        columnas: {
            id_cliente: "ID cliente",
            nombre: "Nombre",
            telefono: "Teléfono",
            direccion: "Dirección",
            correo: "Correo"
        }
    },

    ventas: {
        titulo: "Ventas",
        hoja: "Ventas",
        columnas: {
            id_venta: "ID venta",
            fecha: "Fecha",
            cliente: "Cliente",
            vendedor: "Vendedor",
            total: "Total",
            metodo_pago: "Método de pago"
        }
    },

    vendedores: {
        titulo: "Vendedores",
        hoja: "Vendedores",
        columnas: {
            id_vendedor: "ID vendedor",
            nombre: "Nombre",
            telefono: "Teléfono",
            correo: "Correo"
        }
    },

    detalle_venta: {
        titulo: "Detalle de venta",
        hoja: "Detalle de venta",
        columnas: {
            id_detalle: "ID detalle",
            id_venta: "ID venta",
            producto: "Producto",
            cantidad: "Cantidad",
            precio_unitario: "Precio unitario",
            subtotal: "Subtotal"
        }
    },

    productos: {
        titulo: "Productos",
        hoja: "Productos",
        columnas: {
            id_producto: "ID producto",
            codigo: "Código",
            marca: "Marca",
            categoria: "Categoría",
            diametro_interior: "Diámetro interior (mm)",
            diametro_exterior: "Diámetro exterior (mm)",
            ancho: "Ancho / altura (mm)",
            perfil: "Perfil",
            longitud: "Longitud (mm)",
            descripcion: "Descripción",
            precio_compra: "Precio compra",
            precio_venta: "Precio venta",
            stock: "Existencias",
            imagen: "Imagen"
        }
    },

    codigos: {
        titulo: "Códigos",
        hoja: "Codigos",
        columnas: {
            id_codigo: "ID código",
            codigo: "Código",
            producto: "Producto",
            tipo: "Tipo de código"
        }
    },

    gastos: {
        titulo: "Gastos",
        hoja: "Gastos",
        columnas: {
            id_gasto: "ID gasto",
            fecha: "Fecha",
            concepto: "Concepto",
            categoria: "Categoría",
            monto: "Monto",
            observaciones: "Observaciones"
        }
    },

    categorias: {
        titulo: "Categorías",
        hoja: "Categorias",
        columnas: {
            id_categoria: "ID categoría",
            nombre: "Nombre",
            descripcion: "Descripción"
        }
    }

};


// ============================================================
// 2. VARIABLES GENERALES
// ============================================================

let baseDatos = {};

let archivoCargado = false;

let pestanaActual = "inicio";


// ============================================================
// 3. INICIALIZAR BASE DE DATOS
// ============================================================

function inicializarBaseDatos() {

    Object.keys(configuracion).forEach(clave => {
        baseDatos[clave] = [];
    });

    baseDatos.categorias = [
        {
            id_categoria: "CAT001",
            nombre: "Rodamientos",
            descripcion: "Categoría de rodamientos"
        },
        {
            id_categoria: "CAT002",
            nombre: "Retenes",
            descripcion: "Categoría de retenes"
        },
        {
            id_categoria: "CAT003",
            nombre: "Correas",
            descripcion: "Categoría de correas"
        }
    ];

}

inicializarBaseDatos();

// Carga el inventario de retenes (archivo js/retenes.js)
if (typeof RETENES_INICIALES !== "undefined") {
    baseDatos.productos = RETENES_INICIALES.map(p => ({ ...p }));
}


// ============================================================
// 4. FUNCIONES AUXILIARES
// ============================================================

function escaparHTML(valor) {

    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);

}


function convertirNumero(valor) {

    const numero = Number(
        String(valor ?? "").replace(",", ".")
    );

    return Number.isFinite(numero) ? numero : 0;

}


function obtenerNombreColumna(clave, campo) {

    return configuracion[clave].columnas[campo] || campo;

}


// ============================================================
// 5. GENERAR IDENTIFICADORES
// ============================================================

function generarID(clave) {

    const prefijos = {
        compras: "COM",
        proveedores: "PRO",
        clientes: "CLI",
        ventas: "VEN",
        vendedores: "VDO",
        detalle_venta: "DET",
        productos: "PRD",
        codigos: "COD",
        gastos: "GAS",
        categorias: "CAT"
    };

    const campoID = Object.keys(
        configuracion[clave].columnas
    )[0];

    const registros = baseDatos[clave] || [];

    let mayor = 0;

    registros.forEach(registro => {

        const valor = String(registro[campoID] || "");

        const numero = parseInt(
            valor.replace(/\D/g, ""),
            10
        );

        if (Number.isFinite(numero) && numero > mayor) {
            mayor = numero;
        }

    });

    return (prefijos[clave] || "ID") +
        String(mayor + 1).padStart(3, "0");

}


// ============================================================
// 6. NAVEGACIÓN
// ============================================================

function navegar(clave) {

    if (clave !== "inicio" && !configuracion[clave]) {
        console.error("Pestaña desconocida:", clave);
        return;
    }

    pestanaActual = clave;

    document.querySelectorAll("[data-tab]").forEach(boton => {

        boton.classList.toggle(
            "active",
            boton.dataset.tab === clave
        );

    });

    if (clave === "inicio") {
        mostrarInicio();
    } else {
        mostrarTabla(clave);
    }

}


// ============================================================
// 7. DASHBOARD
// ============================================================

function actualizarDashboard() {

    const totalProductos = baseDatos.productos.length;

    const totalVentas = baseDatos.ventas.length;

    const totalCompras = baseDatos.compras.length;

    const totalGastos = baseDatos.gastos.reduce(
        (suma, gasto) =>
            suma + convertirNumero(gasto.monto),
        0
    );

    const elementos = {
        totalProductos,
        totalVentas,
        totalCompras,
        totalGastos: totalGastos.toFixed(2)
    };

    Object.entries(elementos).forEach(([id, valor]) => {

        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent = valor;
        }

    });

}


// ============================================================
// 8. MOSTRAR INICIO
// ============================================================

function mostrarInicio() {

    const contenido = document.getElementById("contenido");

    if (!contenido) {
        console.error('No existe el elemento con id="contenido".');
        return;
    }

    contenido.innerHTML = `

        <section class="dashboard">

            <h2>Panel principal</h2>

            <p class="dashboard-intro">
                Bienvenido al sistema de gestión REPESMA.
            </p>

            <div class="dashboard-cards">

                <div class="card">
                    <h3>Productos registrados</h3>
                    <p id="totalProductos">0</p>
                </div>

                <div class="card">
                    <h3>Ventas registradas</h3>
                    <p id="totalVentas">0</p>
                </div>

                <div class="card">
                    <h3>Compras registradas</h3>
                    <p id="totalCompras">0</p>
                </div>

                <div class="card">
                    <h3>Total de gastos</h3>
                    <p id="totalGastos">0.00</p>
                </div>

            </div>

        </section>

    `;

    actualizarDashboard();

}


// ============================================================
// 9. MOSTRAR TABLAS
// ============================================================

function mostrarTabla(clave) {

    const contenido = document.getElementById("contenido");

    if (!contenido) {
        console.error('No existe el elemento con id="contenido".');
        return;
    }

    if (!configuracion[clave]) return;

    const config = configuracion[clave];

    let campos = Object.keys(config.columnas);

    // En Productos las medidas se muestran juntas y la imagen va primero
    if (clave === "productos") {
        campos = ["imagen", "id_producto", "codigo", "marca", "categoria",
            "medidas", "descripcion", "precio_compra", "precio_venta", "stock"];
    }

    const registros = baseDatos[clave] || [];

    let html = `

        <section class="seccion-tabla">

            <div class="titulo-seccion">

                <h2>${escaparHTML(config.titulo)}</h2>

                <button
                    type="button"
                    class="btn btn-principal"
                    data-action="agregar"
                    data-clave="${clave}">

                    + Agregar registro

                </button>

            </div>

            ${clave === "productos" ? `
                <input type="search" id="filtroProductos" class="buscador"
                    placeholder="Buscar código, marca, medida o vehículo…"
                    aria-label="Buscar productos">
            ` : ""}

            ${clave === "detalle_venta" ? `
                <input type="search" id="filtroDetalle" class="buscador"
                    placeholder="Buscar en la columna Producto…"
                    aria-label="Buscar por producto">
            ` : ""}

            <div class="tabla-contenedor">

                <table>

                    <thead>
                        <tr>

                            ${campos.map(campo => `
                                <th>
                                    ${escaparHTML(
                                        campo === "medidas" ? "Medidas" : obtenerNombreColumna(clave, campo)
                                    )}
                                </th>
                            `).join("")}

                            <th>Acciones</th>

                        </tr>
                    </thead>

                    <tbody>

    `;

    if (registros.length === 0) {

        html += `
            <tr>
                <td colspan="${campos.length + 1}">
                    No hay registros disponibles.
                </td>
            </tr>
        `;

    } else {

        registros.forEach((registro, indice) => {

            html += "<tr>";

            campos.forEach(campo => {

                html += `
                    <td>${celda(campo, registro)}</td>
                `;

            });

            html += `

                <td>

                    <button
                        type="button"
                        class="btn-editar"
                        data-action="editar"
                        data-clave="${clave}"
                        data-indice="${indice}">

                        Editar

                    </button>

                    <button
                        type="button"
                        class="btn-eliminar"
                        data-action="eliminar"
                        data-clave="${clave}"
                        data-indice="${indice}">

                        Eliminar

                    </button>

                </td>

            </tr>

            `;

        });

    }

    html += `

                    </tbody>

                </table>

            </div>

        </section>

    `;

    contenido.innerHTML = html;

}


// ============================================================
// 10. ABRIR FORMULARIO
// ============================================================

function abrirFormulario(clave, indice = null) {

    const modal = document.getElementById("modal");

    const formulario = document.getElementById("formulario");

    const camposFormulario =
        document.getElementById("camposFormulario");

    if (!modal || !formulario || !camposFormulario) {

        alert(
            "No se encontró el formulario. " +
            "Revisa los identificadores en index.html."
        );

        console.error("Falta un elemento del formulario.");

        return;

    }

    const config = configuracion[clave];

    if (!config) return;

    const campos = Object.keys(config.columnas);

    const registro = indice !== null
        ? baseDatos[clave][indice]
        : {};

    formulario.dataset.clave = clave;

    formulario.dataset.indice =
        indice === null ? "" : String(indice);

    camposFormulario.innerHTML = "";

    campos.forEach((campo, posicion) => {

        const valor = registro[campo] ?? "";

        const nombre = obtenerNombreColumna(clave, campo);

        const esID = posicion === 0;

        const esTextoLargo = [
            "descripcion",
            "observaciones",
            "direccion"
        ].includes(campo);

        let control = esTextoLargo

            ? `
                <textarea
                    name="${campo}"
                    placeholder="${escaparHTML(nombre)}"
                >${escaparHTML(valor)}</textarea>
            `

            : `
                <input
                    type="text"
                    name="${campo}"
                    value="${escaparHTML(valor)}"
                    placeholder="${escaparHTML(nombre)}"
                    ${esID ? "readonly" : ""}
                >
            `;

        if (clave === "productos" && campo === "categoria") {
            control = selectorCategoria(valor);
        }

        if (clave === "productos" && campo === "imagen") {
            control = controlImagen(valor);
        }

        if (clave === "detalle_venta" && campo === "producto") {
            control = controlBuscador(valor);
        }

        camposFormulario.insertAdjacentHTML(
            "beforeend",
            `

                <div class="campo-formulario" data-campo="${campo}">

                    <label>${escaparHTML(nombre)}</label>

                    ${control}

                </div>

            `
        );

    });

    if (indice === null) {

        const inputID = formulario.querySelector(
            `[name="${campos[0]}"]`
        );

        if (inputID) {
            inputID.value = generarID(clave);
        }

    }

    if (clave === "productos") activarProducto(camposFormulario);
    if (clave === "detalle_venta") activarDetalle(camposFormulario);

    modal.style.display = "flex";

}


// ============================================================
// 11. CERRAR FORMULARIO
// ============================================================

function cerrarFormulario() {

    const modal = document.getElementById("modal");

    const formulario = document.getElementById("formulario");

    if (modal) {
        modal.style.display = "none";
    }

    if (formulario) {
        formulario.reset();
    }

}


// ============================================================
// 12. GUARDAR REGISTROS
// ============================================================

function guardarRegistro(evento) {

    evento.preventDefault();

    const formulario = evento.target;

    const clave = formulario.dataset.clave;

    const indiceTexto = formulario.dataset.indice;

    if (!configuracion[clave]) {

        alert("No se reconoce la tabla que se desea guardar.");

        return;

    }

    const campos = Object.keys(
        configuracion[clave].columnas
    );

    const registro = {};

    campos.forEach(campo => {

        const input = formulario.querySelector(
            `[name="${campo}"]`
        );

        registro[campo] = input
            ? input.value.trim()
            : "";

    });

    if (!campos.slice(1).some(
        campo => registro[campo] !== ""
    )) {

        alert("Introduce al menos un dato antes de guardar.");

        return;

    }

    if (clave === "detalle_venta") {
        const anterior = indiceTexto === ""
            ? null
            : baseDatos[clave][Number(indiceTexto)].producto;

        const registrado = baseDatos.productos.some(
            p => etiquetaProducto(p) === registro.producto
        );

        if (!registrado && registro.producto !== anterior) {
            alert("Elige un producto de la lista de productos registrados.");
            return;
        }
    }

    if (!registro[campos[0]]) {
        registro[campos[0]] = generarID(clave);
    }

    if (indiceTexto === "") {

        baseDatos[clave].push(registro);

    } else {

        const indice = Number(indiceTexto);

        if (
            !Number.isInteger(indice) ||
            !baseDatos[clave][indice]
        ) {

            alert("No se encontró el registro que deseas editar.");

            return;

        }

        baseDatos[clave][indice] = registro;

    }

    cerrarFormulario();

    actualizarDashboard();

    mostrarTabla(clave);

}


// ============================================================
// 13. ELIMINAR REGISTROS
// ============================================================

function eliminarRegistro(clave, indice) {

    if (!baseDatos[clave] || !baseDatos[clave][indice]) {
        return;
    }

    if (!confirm(
        "¿Estás segura de que deseas eliminar este registro?"
    )) {
        return;
    }

    baseDatos[clave].splice(indice, 1);

    actualizarDashboard();

    mostrarTabla(clave);

}


// ============================================================
// 14. IMPORTAR EXCEL
// ============================================================

function importarExcel(evento) {

    const archivo = evento.target.files[0];

    if (!archivo) return;

    if (typeof XLSX === "undefined") {

        alert(
            "No se cargó SheetJS. Comprueba tu conexión a Internet."
        );

        evento.target.value = "";

        return;

    }

    if (!/\.(xlsx|xls)$/i.test(archivo.name)) {

        alert("Selecciona un archivo Excel .xlsx o .xls.");

        evento.target.value = "";

        return;

    }

    const lector = new FileReader();

    lector.onload = function(e) {

        try {

            const datos = new Uint8Array(e.target.result);

            const libro = XLSX.read(datos, {
                type: "array"
            });

            const nuevaBase = {};

            Object.entries(configuracion).forEach(
                ([clave, config]) => {

                    const nombreHoja = libro.SheetNames.find(
                        n => normalizar(n) === normalizar(config.hoja)
                    );

                    const hoja = libro.Sheets[nombreHoja];

                    if (!hoja) {
                        nuevaBase[clave] = [];
                        console.warn("No se encontró la hoja:", config.hoja);
                        return;
                    }

                    const matriz = XLSX.utils.sheet_to_json(
                        hoja,
                        {
                            header: 1,
                            defval: "",
                            raw: false
                        }
                    );

                    const campos = Object.keys(config.columnas);

                    const encabezados = (matriz[0] || []).map(normalizar);

                    const posiciones = campos.map(campo => {
                        const nombres = [campo, config.columnas[campo]];

                        // Archivos antiguos tenían "nombre" en Productos
                        if (clave === "productos" && campo === "marca") {
                            nombres.push("nombre");
                        }

                        return encabezados.findIndex(
                            e => nombres.map(normalizar).includes(e)
                        );
                    });

                    if (encabezados.length && posiciones[0] === -1) {
                        throw new Error(
                            `En la hoja "${config.hoja}" falta la columna "${campos[0]}".`
                        );
                    }

                    nuevaBase[clave] = matriz
                        .slice(1)

                        .filter(fila =>
                            fila.some(valor =>
                                String(valor).trim() !== ""
                            )
                        )

                        .map(fila => {

                            const registro = {};

                            campos.forEach((campo, i) => {

                                registro[campo] = fila[posiciones[i]] ?? "";

                            });

                            return registro;

                        });

                }
            );

            // Actualizar base de datos
            // solamente después de validar las hojas.

            baseDatos = nuevaBase;

            archivoCargado = true;

            const estado = document.getElementById("estadoExcel");

            if (estado) {

                estado.textContent =
                    "Excel cargado: " + archivo.name;

            }

            actualizarDashboard();

            if (pestanaActual === "inicio") {

                mostrarInicio();

            } else {

                mostrarTabla(pestanaActual);

            }

            alert("¡Excel importado correctamente!");

        } catch (error) {

            console.error(
                "ERROR AL IMPORTAR EXCEL:",
                error
            );

            alert(
                "No se pudo importar el Excel.\n\n" +
                "Motivo: " + error.message
            );

        }

    };

    lector.onerror = function() {

        alert(
            "No se pudo leer el archivo desde tu computadora."
        );

    };

    lector.readAsArrayBuffer(archivo);

    evento.target.value = "";

}


// ============================================================
// 15. EXPORTAR EXCEL
// ============================================================

function exportarExcel() {

    if (typeof XLSX === "undefined") {

        alert("No se encuentra cargada la biblioteca Excel.");

        return;

    }

    try {

        const libro = XLSX.utils.book_new();

        Object.entries(configuracion).forEach(
            ([clave, config]) => {

                const campos = Object.keys(config.columnas);

                const encabezados = campos.map(
                    campo => config.columnas[campo]
                );

                const filas = (baseDatos[clave] || []).map(
                    registro =>
                        campos.map(
                            campo => registro[campo] ?? ""
                        )
                );

                const hoja = XLSX.utils.aoa_to_sheet([
                    encabezados,
                    ...filas
                ]);

                XLSX.utils.book_append_sheet(
                    libro,
                    hoja,
                    config.hoja
                );

            }
        );

        const fecha = new Date();

        const nombreArchivo =
            "REPESMA_BD_" +
            fecha.getFullYear() + "_" +
            String(fecha.getMonth() + 1).padStart(2, "0") + "_" +
            String(fecha.getDate()).padStart(2, "0") +
            ".xlsx";

        XLSX.writeFile(libro, nombreArchivo);

        alert("¡Base de datos exportada correctamente!");

    } catch (error) {

        console.error("ERROR AL EXPORTAR:", error);

        alert(
            "No se pudo exportar el Excel.\n\n" +
            error.message
        );

    }

}


// ============================================================
// PRODUCTOS: MEDIDAS, IMAGEN Y BUSCADOR
// ============================================================

function normalizar(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[_\s]+/g, " ")
        .replace(/\bde\b/g, "")
        .replace(/[^a-z0-9]/g, "");
}

function textoMedidas(p) {
    if (normalizar(p.categoria).startsWith("correa")) {
        return [
            p.perfil && `Perfil ${p.perfil}`,
            p.longitud && `L ${p.longitud} mm`,
            p.ancho && `A ${p.ancho} mm`
        ].filter(Boolean).join(" · ");
    }

    const m = [p.diametro_interior, p.diametro_exterior, p.ancho];

    return m.some(Boolean)
        ? m.map(v => v || "?").join(" × ") + " mm"
        : "";
}

function etiquetaProducto(p) {
    return [p.id_producto, p.codigo, p.marca, textoMedidas(p)]
        .filter(Boolean)
        .join(" | ");
}

function miniatura(imagen) {
    return String(imagen).startsWith("data:image/")
        ? `<img class="miniatura" src="${escaparHTML(imagen)}" alt="Imagen del producto">`
        : `<span class="miniatura sin-imagen">Sin foto</span>`;
}

function celda(campo, registro) {
    if (campo === "imagen") return miniatura(registro.imagen);
    if (campo === "medidas") return escaparHTML(textoMedidas(registro));
    return escaparHTML(registro[campo]);
}

function selectorCategoria(valor) {
    const nombres = baseDatos.categorias.map(c => c.nombre);

    if (valor && !nombres.includes(valor)) nombres.push(valor);

    return `<select name="categoria">
        <option value="">Selecciona…</option>
        ${nombres.map(n => `<option ${n === valor ? "selected" : ""}>${escaparHTML(n)}</option>`).join("")}
    </select>`;
}

function controlImagen(valor) {
    return `
        <input type="file" accept="image/*" id="archivoImagen">
        <input type="hidden" name="imagen" value="${escaparHTML(valor)}">
        <div class="vista-imagen">
            <span id="vistaImagen">${miniatura(valor)}</span>
            <button type="button" class="btn-eliminar" id="quitarImagen">Quitar imagen</button>
        </div>`;
}

// Reduce la foto para que quepa en una celda de Excel (máx. 32767 caracteres)
function reducirImagen(archivo, listo) {
    const url = URL.createObjectURL(archivo);
    const img = new Image();

    img.onload = () => {
        const lienzo = document.createElement("canvas");
        let lado = 320;
        let datos;

        do {
            const escala = Math.min(1, lado / Math.max(img.width, img.height));
            lienzo.width = Math.max(1, Math.round(img.width * escala));
            lienzo.height = Math.max(1, Math.round(img.height * escala));

            const ctx = lienzo.getContext("2d");
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, lienzo.width, lienzo.height);
            ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);

            datos = lienzo.toDataURL("image/jpeg", 0.75);
            lado *= 0.8;
        } while (datos.length > 32000);

        URL.revokeObjectURL(url);
        listo(datos);
    };

    img.onerror = () => {
        URL.revokeObjectURL(url);
        alert("No se pudo abrir la imagen. Prueba con un JPG o PNG.");
    };

    img.src = url;
}

function activarProducto(form) {
    const categoria = form.querySelector('[name="categoria"]');

    // Muestra solo las medidas que corresponden a la categoría
    const actualizar = () => {
        const correa = normalizar(categoria.value).startsWith("correa");
        const ocultos = correa
            ? ["diametro_interior", "diametro_exterior"]
            : ["perfil", "longitud"];

        ["diametro_interior", "diametro_exterior", "perfil", "longitud"].forEach(campo => {
            const caja = form.querySelector(`[data-campo="${campo}"]`);
            caja.hidden = ocultos.includes(campo);
            if (caja.hidden) caja.querySelector("input").value = "";
        });
    };

    categoria.addEventListener("change", actualizar);
    actualizar();

    const oculto = form.querySelector('[name="imagen"]');
    const selector = form.querySelector("#archivoImagen");
    const vista = form.querySelector("#vistaImagen");
    const poner = datos => {
        oculto.value = datos;
        vista.innerHTML = miniatura(datos);
    };

    selector.addEventListener("change", () => {
        if (selector.files[0]) reducirImagen(selector.files[0], poner);
    });

    form.querySelector("#quitarImagen").addEventListener("click", () => {
        selector.value = "";
        poner("");
    });
}

function controlBuscador(valor) {
    return `
        <input type="text" name="producto" value="${escaparHTML(valor)}"
            placeholder="Escribe marca, código o medida…" autocomplete="off"
            role="combobox" aria-expanded="false" aria-controls="listaProductos">
        <div id="listaProductos" class="lista-productos" role="listbox" hidden></div>`;
}

function activarDetalle(form) {
    const campo = nombre => form.querySelector(`[name="${nombre}"]`);
    const entrada = campo("producto");
    const lista = form.querySelector("#listaProductos");
    let resultados = [];
    let activo = 0;

    const calcular = () => {
        const total = convertirNumero(campo("cantidad").value) *
            convertirNumero(campo("precio_unitario").value);
        campo("subtotal").value = total.toFixed(2);
    };

    const cerrar = () => {
        lista.hidden = true;
        entrada.setAttribute("aria-expanded", "false");
    };

    const elegir = p => {
        entrada.value = etiquetaProducto(p);
        campo("precio_unitario").value = p.precio_venta;
        calcular();
        cerrar();
    };

    const dibujar = () => {
        lista.innerHTML = resultados.length
            ? resultados.map((p, i) => `
                <button type="button" role="option" data-i="${i}"
                    aria-selected="${i === activo}">
                    ${miniatura(p.imagen)}
                    <span>
                        <strong>${escaparHTML(p.marca)} ${escaparHTML(p.codigo)}</strong>
                        <small>${escaparHTML([p.categoria, textoMedidas(p),
                            "Precio: " + (p.precio_venta || "-"),
                            "Stock: " + (p.stock || "0")].filter(Boolean).join(" · "))}</small>
                    </span>
                </button>`).join("")
            : `<p>No hay coincidencias. Registra el producto en Productos.</p>`;

        lista.hidden = false;
        entrada.setAttribute("aria-expanded", "true");
        lista.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    };

    const buscar = texto => {
        const palabras = texto.split(/\s+/).map(normalizar).filter(Boolean);

        resultados = baseDatos.productos.filter(p => {
            const todo = normalizar([etiquetaProducto(p), p.categoria, p.descripcion].join(" "));
            return palabras.every(palabra => todo.includes(palabra));
        });

        resultados = resultados.slice(0, 50);
        activo = 0;
        dibujar();
    };

    entrada.addEventListener("input", () => buscar(entrada.value));
    entrada.addEventListener("focus", () => buscar(""));
    entrada.addEventListener("blur", cerrar);

    entrada.addEventListener("keydown", e => {
        if (lista.hidden) return;

        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const paso = e.key === "ArrowDown" ? 1 : -1;
            activo = Math.max(0, Math.min(resultados.length - 1, activo + paso));
            dibujar();
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (resultados[activo]) elegir(resultados[activo]);
        } else if (e.key === "Escape") {
            cerrar();
        }
    });

    // Evita que la lista se cierre antes de registrar el clic
    lista.addEventListener("mousedown", e => e.preventDefault());
    lista.addEventListener("click", e => {
        const opcion = e.target.closest("[data-i]");
        if (opcion) elegir(resultados[Number(opcion.dataset.i)]);
    });

    campo("cantidad").addEventListener("input", calcular);
    campo("precio_unitario").addEventListener("input", calcular);
}

// Buscador de la tabla Productos
document.addEventListener("input", e => {
    if (e.target.id !== "filtroProductos") return;

    const palabras = e.target.value.split(/\s+/).map(normalizar).filter(Boolean);

    document.querySelectorAll(".seccion-tabla tbody tr").forEach(fila => {
        const texto = normalizar(fila.textContent);
        fila.hidden = !palabras.every(p => texto.includes(p));
    });
});

// Buscador de la tabla Detalle de venta
document.addEventListener("input", e => {
    if (e.target.id !== "filtroDetalle") return;

    const texto = normalizar(e.target.value);

    document.querySelectorAll(".seccion-tabla tbody tr").forEach(fila => {
        const celdaProducto = fila.cells[2];
        if (celdaProducto) {
            fila.hidden = !normalizar(celdaProducto.textContent).includes(texto);
        }
    });
});


// ============================================================
// 16. CONECTAR EVENTOS
// ============================================================

function iniciarAplicacion() {

    // Navegación
    document.querySelectorAll("[data-tab]").forEach(boton => {

        boton.addEventListener("click", () => {

            navegar(boton.dataset.tab);

        });

    });


    // Importar Excel
    const selectorExcel =
        document.getElementById("archivoExcel");

    if (selectorExcel) {

        selectorExcel.addEventListener(
            "change",
            importarExcel
        );

    } else {

        console.error(
            'No se encontró el input con id="archivoExcel".'
        );

    }


    // Exportar Excel
    const botonExportar =
        document.getElementById("exportarExcel");

    if (botonExportar) {

        botonExportar.addEventListener(
            "click",
            exportarExcel
        );

    }


    // Guardar formulario
    const formulario =
        document.getElementById("formulario");

    if (formulario) {

        formulario.addEventListener(
            "submit",
            guardarRegistro
        );

    }


    // Cerrar modal
    document.querySelectorAll("[data-cerrar-modal]").forEach(boton => {

        boton.addEventListener(
            "click",
            cerrarFormulario
        );

    });


    // Cerrar modal al pulsar fuera
    const modal = document.getElementById("modal");

    if (modal) {

        modal.addEventListener("click", evento => {

            if (evento.target === modal) {
                cerrarFormulario();
            }

        });

    }


    // Acciones de las tablas
    document.addEventListener("click", evento => {

        const boton = evento.target.closest("[data-action]");

        if (!boton) return;

        const accion = boton.dataset.action;

        const clave = boton.dataset.clave;

        const indice = Number(boton.dataset.indice);

        if (accion === "agregar") {
            abrirFormulario(clave);
        }

        if (accion === "editar") {
            abrirFormulario(clave, indice);
        }

        if (accion === "eliminar") {
            eliminarRegistro(clave, indice);
        }

    });


    // Mostrar inicio
    navegar("inicio");

    console.log(
        "Sistema REPESMA iniciado correctamente."
    );

}


// ============================================================
// 17. INICIAR CUANDO EL HTML ESTÉ LISTO
// ============================================================

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        iniciarAplicacion
    );

} else {

    iniciarAplicacion();

}
