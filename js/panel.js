"use strict";

// REPESMA - Imagen de inicio y pestaña Panel de administración
// Se carga después de extras.js

Object.defineProperty(configuracion, "admin", {
    value: { titulo: "Panel de administración", columnas: {} } // no se exporta a Excel
});

const panelAdmin = document.getElementById("panelAdmin");

const inicioSinImagen = mostrarInicio;

mostrarInicio = function () {
    panelAdmin.hidden = true;
    inicioSinImagen();

    const panel = document.querySelector("#contenido .dashboard");

    // Imagen rectangular (assets/inicio_repesma.jpeg)
    panel.insertAdjacentHTML("afterbegin",
        `<img class="banner" src="assets/inicio_repesma.jpeg" alt="REPESMA"
              onerror="this.style.display='none'">`);

    // Botón PDF junto a "Productos por reponer"
    const titulo = panel.querySelector(":scope > h2");
    const fila = document.createElement("div");
    fila.className = "titulo-seccion reponer";
    titulo.before(fila);
    fila.append(titulo, panel.querySelector('[data-pdf="general"]'));
};

const tablaSinPanel = mostrarTabla;

mostrarTabla = function (clave) {
    panelAdmin.hidden = clave !== "admin";

    if (clave === "admin") {
        document.getElementById("contenido").innerHTML = "";
        return;
    }

    tablaSinPanel(clave);
};

navegar("inicio");
