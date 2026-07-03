const productos = JSON.parse(localStorage.getItem("productos")) || [];
const app = document.getElementById("app");

app.innerHTML = `
  <div class="contenedor">
    <h1>Captura de Productos</h1>

    <div class="bloque-camara">
      <video id="videoCamara" autoplay playsinline></video>
      <p id="mensajeCamara"></p>
      <button id="btnCamara">Abrir cámara</button>
      <button id="btnTomarFoto" style="display:none;">Tomar foto</button>
    </div>

    <img id="previewFoto" alt="Vista previa">

    <div class="panel">
      <input id="nombre" type="text" placeholder="Nombre del producto">
      <input id="precio" type="number" placeholder="Precio">
      <button id="btnGuardar">Guardar producto</button>
      <button id="btnPdf">Descargar PDF</button>
      <button id="btnBorrarHistorial">Borrar historial</button>
    </div>

    <div class="lista" id="lista"></div>
  </div>
`;

const nombreInput = document.getElementById("nombre");
const precioInput = document.getElementById("precio");
const previewFoto = document.getElementById("previewFoto");
const lista = document.getElementById("lista");
const btnCamara = document.getElementById("btnCamara");
const btnTomarFoto = document.getElementById("btnTomarFoto");
const btnGuardar = document.getElementById("btnGuardar");
const btnPdf = document.getElementById("btnPdf");
const btnBorrarHistorial = document.getElementById("btnBorrarHistorial");
const mensajeCamara = document.getElementById("mensajeCamara");
const videoCamara = document.getElementById("videoCamara");

let imagenBase64 = "";
let streamCamara = null;
let camaraAbierta = false;

renderProductos();

async function abrirCamara() {
  cerrarCamara();

  try {
    streamCamara = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });

    videoCamara.srcObject = streamCamara;
    videoCamara.style.display = "block";
    btnTomarFoto.style.display = "inline-block";
    mensajeCamara.textContent = "Toma la foto del producto.";
    btnCamara.textContent = "Cerrar cámara";
    camaraAbierta = true;
  } catch (error) {
    console.error(error);
    mensajeCamara.textContent = "No se pudo abrir la cámara.";
  }
}

function cerrarCamara() {
  if (streamCamara) {
    streamCamara.getTracks().forEach(track => track.stop());
    streamCamara = null;
  }

  videoCamara.srcObject = null;
  videoCamara.style.display = "none";
  btnTomarFoto.style.display = "none";
  camaraAbierta = false;
}

btnCamara.addEventListener("click", () => {
  if (!camaraAbierta) {
    abrirCamara();
  } else {
    cerrarCamara();
    mensajeCamara.textContent = "";
    btnCamara.textContent = "Abrir cámara";
  }
});

btnTomarFoto.addEventListener("click", () => {
  const canvas = document.createElement("canvas");
  canvas.width = videoCamara.videoWidth;
  canvas.height = videoCamara.videoHeight;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(videoCamara, 0, 0, canvas.width, canvas.height);

  imagenBase64 = canvas.toDataURL("image/png");
  previewFoto.src = imagenBase64;
  previewFoto.style.display = "block";

  mensajeCamara.textContent = "Foto tomada correctamente.";
});

btnGuardar.addEventListener("click", () => {
  const nombre = nombreInput.value.trim();
  const precio = Number(precioInput.value);

  if (!nombre || !precio) {
    alert("Escribe nombre y precio.");
    return;
  }

  productos.push({
    nombre,
    precio,
    imagen: imagenBase64 || "https://via.placeholder.com/300x200?text=Sin+Imagen"
  });

  localStorage.setItem("productos", JSON.stringify(productos));
  renderProductos();

  nombreInput.value = "";
  precioInput.value = "";
  previewFoto.style.display = "none";
  previewFoto.src = "";
  imagenBase64 = "";
});

btnPdf.addEventListener("click", async () => {
  if (!productos.length) {
    alert("No hay productos para exportar.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF();

  pdf.setFontSize(18);
  pdf.text("Historial de Productos", 14, 15);

  let y = 25;

  for (let i = 0; i < productos.length; i++) {
    const p = productos[i];

    if (y > 250) {
      pdf.addPage();
      y = 15;
    }

    pdf.setFontSize(12);
    pdf.text(`Nombre: ${p.nombre}`, 14, y);
    pdf.text(`Precio: $${p.precio}`, 14, y + 8);

    if (p.imagen && p.imagen.startsWith("data:image")) {
      try {
        pdf.addImage(p.imagen, "PNG", 14, y + 12, 60, 45);
        y += 65;
      } catch (e) {
        y += 20;
      }
    } else {
      y += 20;
    }
  }

  pdf.save("productos.pdf");
});

btnBorrarHistorial.addEventListener("click", () => {
  if (!confirm("¿Seguro que quieres borrar todo el historial?")) return;

  productos.length = 0;
  localStorage.removeItem("productos");
  renderProductos();
});

function renderProductos() {
  lista.innerHTML = productos.map((p, index) => `
    <div class="tarjeta">
      <img src="${p.imagen}" alt="${p.nombre}">
      <h3>${p.nombre}</h3>
      <p><b>Precio:</b> $${p.precio}</p>
      <button onclick="eliminarProducto(${index})">Eliminar</button>
    </div>
  `).join("");
}

window.eliminarProducto = function(index) {
  productos.splice(index, 1);
  localStorage.setItem("productos", JSON.stringify(productos));
  renderProductos();
};