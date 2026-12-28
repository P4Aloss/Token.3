
const canvas = document.getElementById('tokenCanvas');
const ctx = canvas.getContext('2d');

const imageInput = document.getElementById('imageInput');
const fitButton = document.getElementById('fitButton');
const resetButton = document.getElementById('resetButton');

const imageStatus = document.getElementById('imageStatus');
const zoomValue = document.getElementById('zoomValue');

// Configuración del círculo
const circle = {
    x: 400,
    y: 400,
    radius: 330
};

// Estado de la imagen
let baseImage = null;

let imageState = {
    x: 400,
    y: 400,
    scale: 1,
    fitScale: 1
};

// Estado del movimiento
let dragging = false;
let lastPointer = {
    x: 0,
    y: 0
};

// Dibujar el lienzo

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dibujar las capas de abajo hacia arriba
    const layers = layerManager.getLayers();

    layers.forEach((layer) => {
        if (!layer.visible || !layer.image) return;

        ctx.save();

        // Recorte circular para las imágenes
        ctx.beginPath();
        ctx.arc(
            circle.x,
            circle.y,
            circle.radius,
            0,
            Math.PI * 2
        );
        ctx.clip();

        const width = layer.image.width * layer.scale;
        const height = layer.image.height * layer.scale;

        ctx.translate(layer.x, layer.y);
        ctx.rotate((layer.rotation || 0) * Math.PI / 180);

        ctx.drawImage(
            layer.image,
            -width / 2,
            -height / 2,
            width,
            height
        );

        ctx.restore();
    });

    // Dibujar el contorno del círculo
    ctx.beginPath();
    ctx.arc(
        circle.x,
        circle.y,
        circle.radius,
        0,
        Math.PI * 2
    );

    ctx.strokeStyle = '#aaaaaa';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Actualizar indicador de zoom
    updateZoomDisplay();
}

function updateZoomDisplay() {
    const selectedLayer = layerManager.getSelectedLayer();

    if (!selectedLayer || !selectedLayer.image) {
        zoomValue.textContent = '100%';
        return;
    }

    const percentage =
        (selectedLayer.scale / selectedLayer.fitScale) * 100;

    zoomValue.textContent = `${Math.round(percentage)}%`;

    console.log(
    'Zoom:',
    selectedLayer.scale,
    'FitScale:',
    selectedLayer.fitScale,
    'Porcentaje:',
    percentage
);
}


// Ajustar imagen para cubrir el círculo
function fitImage() {
    const layer = layerManager.getSelectedLayer();

    if (!layer || !layer.image) return;

    const scaleX = (circle.radius * 2) / layer.image.width;
    const scaleY = (circle.radius * 2) / layer.image.height;

    layer.fitScale = Math.max(scaleX, scaleY);
    layer.scale = layer.fitScale;

    layer.x = circle.x;
    layer.y = circle.y;

    render();
}

// Restablecer imagen
function resetImage() {
    fitImage();
}

// Actualizar indicador de zoom
function updateZoomDisplay() {
    const selectedLayer = layerManager.getSelectedLayer();

    if (!selectedLayer || !selectedLayer.image) {
        zoomValue.textContent = '100%';
        return;
    }

    const percentage = selectedLayer.scale * 100;

    zoomValue.textContent = `${Math.round(percentage)}%`;
}

// Importar imagen

imageInput.addEventListener('change', (event) => {
    const file = event.target.files[0];

    if (!file) return;

    const imageURL = URL.createObjectURL(file);
    const newImage = new Image();

    newImage.onload = () => {
        const newLayer = layerManager.createLayer(
            file.name,
            'image',
            {
                image: newImage,
                x: circle.x,
                y: circle.y,
                scale: Math.max(
                    (circle.radius * 2) / newImage.width,
                    (circle.radius * 2) / newImage.height
                )
            }
        );

        newLayer.fitScale = newLayer.scale;

        imageStatus.textContent =
            `${file.name} (${newImage.width} × ${newImage.height})`;

        URL.revokeObjectURL(imageURL);
    };

    newImage.onerror = () => {
        imageStatus.textContent = 'No se pudo cargar la imagen.';
        URL.revokeObjectURL(imageURL);
    };

    newImage.src = imageURL;

    // Permite volver a seleccionar el mismo archivo
    imageInput.value = '';
});


// Convertir coordenadas del ratón a coordenadas del Canvas
function getCanvasPosition(event) {
    const rect = canvas.getBoundingClientRect();

    return {
        x: (event.clientX - rect.left) *
            (canvas.width / rect.width),

        y: (event.clientY - rect.top) *
            (canvas.height / rect.height)
    };
}

// Comenzar a mover la imagen
canvas.addEventListener('pointerdown', (event) => {
    const selectedLayer = layerManager.getSelectedLayer();

    if (!selectedLayer || !selectedLayer.image || selectedLayer.locked) {
        return;
    }

    dragging = true;
    lastPointer = getCanvasPosition(event);

    canvas.setPointerCapture(event.pointerId);
});

// Mover la imagen
canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;

    const selectedLayer = layerManager.getSelectedLayer();

    if (!selectedLayer || !selectedLayer.image) return;

    const pointer = getCanvasPosition(event);

    const deltaX = pointer.x - lastPointer.x;
    const deltaY = pointer.y - lastPointer.y;

    selectedLayer.x += deltaX;
    selectedLayer.y += deltaY;

    lastPointer = pointer;

    render();
});

// Finalizar movimiento
function stopDragging() {
    dragging = false;
}

canvas.addEventListener('pointerup', stopDragging);
canvas.addEventListener('pointercancel', stopDragging);

// Zoom con la rueda del ratón
canvas.addEventListener('wheel', (event) => {
    const selectedLayer = layerManager.getSelectedLayer();

    if (!selectedLayer || !selectedLayer.image || selectedLayer.locked) {
        return;
    }

    event.preventDefault();

    const zoomFactor = event.deltaY < 0 ? 1.08 : 0.92;

    const newScale = selectedLayer.scale * zoomFactor;

 selectedLayer.scale = Math.max(
    selectedLayer.fitScale * 0.01,
    Math.min(selectedLayer.fitScale * 30, newScale)
);

    render();
}, { passive: false });

// Botones
fitButton.addEventListener('click', fitImage);
resetButton.addEventListener('click', resetImage);

// Dibujar el estado inicial
render();


// Exportar el token como PNG

const exportButton = document.getElementById('exportButton');

exportButton.addEventListener('click', () => {
    const layers = layerManager.getLayers();

    const hasImages = layers.some(
        layer => layer.visible && layer.image
    );

    if (!hasImages) {
        alert('Primero debes importar una imagen.');
        return;
    }

    // Crear un Canvas ajustado exactamente al círculo
    const exportCanvas = document.createElement('canvas');

    const diameter = circle.radius * 2;

    exportCanvas.width = diameter;
    exportCanvas.height = diameter;

    const exportCtx = exportCanvas.getContext('2d');

    // Aplicar la máscara circular
    exportCtx.save();

    exportCtx.beginPath();
    exportCtx.arc(
        circle.radius,
        circle.radius,
        circle.radius,
        0,
        Math.PI * 2
    );

    exportCtx.clip();

    // Dibujar todas las capas visibles
    layers.forEach((layer) => {
        if (!layer.visible || !layer.image) return;

        const width = layer.image.width * layer.scale;
        const height = layer.image.height * layer.scale;

        const relativeX = layer.x - circle.x;
        const relativeY = layer.y - circle.y;

        exportCtx.save();

        exportCtx.translate(
            relativeX + circle.radius,
            relativeY + circle.radius
        );

        exportCtx.rotate((layer.rotation || 0) * Math.PI / 180);

        exportCtx.drawImage(
            layer.image,
            -width / 2,
            -height / 2,
            width,
            height
        );

        exportCtx.restore();
    });

    exportCtx.restore();

    // Descargar PNG
    const downloadLink = document.createElement('a');

    downloadLink.download = 'token.png';
    downloadLink.href = exportCanvas.toDataURL('image/png');

    downloadLink.click();
});
console.log('Sistema de capas:', layerManager);


// Elementos del panel de capas
const layersList = document.getElementById('layersList');
const addLayerButton = document.getElementById('addLayerButton');
const layerProperties = document.getElementById('layerProperties');

// Actualizar el panel visual

function updateLayersPanel() {
    layersList.innerHTML = '';

    const layers = layerManager.getLayers();

    layers.forEach((layer) => {
        const item = document.createElement('div');
        item.className = 'layer-item';

        if (layer.id === layerManager.selectedLayerId) {
            item.classList.add('selected');
        }

        // Nombre de la capa
        const name = document.createElement('span');
        name.className = 'layer-name';
        name.textContent = layer.name;

        // Botón para mostrar u ocultar
        const visibility = document.createElement('button');
        visibility.className = 'layer-action';
        visibility.textContent = layer.visible ? '◉' : '○';
        visibility.title = layer.visible ? 'Ocultar' : 'Mostrar';

        visibility.addEventListener('click', (event) => {
            event.stopPropagation();
            layerManager.toggleVisibility(layer.id);
        });

        // Contenedor de las flechas
        const order = document.createElement('div');
        order.className = 'layer-order';

        // Botón para subir
        const up = document.createElement('button');
        up.className = 'layer-action';
        up.textContent = '▲';
        up.title = 'Subir capa';

        up.addEventListener('click', (event) => {
            event.stopPropagation();
            layerManager.moveLayerUp(layer.id);
        });

        // Botón para bajar
        const down = document.createElement('button');
        down.className = 'layer-action';
        down.textContent = '▼';
        down.title = 'Bajar capa';

        down.addEventListener('click', (event) => {
            event.stopPropagation();
            layerManager.moveLayerDown(layer.id);
        });

        order.append(up, down);

        // Botón para eliminar
        const remove = document.createElement('button');
        remove.className = 'layer-action';
        remove.textContent = '✕';
        remove.title = 'Eliminar capa';

        remove.addEventListener('click', (event) => {
            event.stopPropagation();
            layerManager.deleteLayer(layer.id);
        });

        // Seleccionar capa
        item.addEventListener('click', () => {
            layerManager.selectLayer(layer.id);
        });

        // Agregar todos los elementos
        item.append(visibility, name, order, remove);
        layersList.appendChild(item);
    });

    updateLayerProperties();
}


// Mostrar propiedades de la capa seleccionada
function updateLayerProperties() {
    const layer = layerManager.getSelectedLayer();

    layerProperties.innerHTML = '';

    if (!layer) {
        layerProperties.innerHTML = `
            <p class="help-text">
                No hay ninguna capa seleccionada.
            </p>
        `;
        return;
    }

    const title = document.createElement('p');
    title.className = 'help-text';
    title.textContent = `Capa seleccionada: ${layer.name}`;

    const type = document.createElement('p');
    type.className = 'help-text';
    type.textContent = `Tipo: ${layer.type}`;

    layerProperties.append(title, type);
}

// Crear una capa de prueba
addLayerButton.addEventListener('click', () => {
    const name = `Nueva capa ${layerManager.nextId}`;

    layerManager.createLayer(name, 'image');
});

// Conectar el administrador con la interfaz
layerManager.onChange = updateLayersPanel;

// Crear la primera capa
layerManager.createLayer('Imagen base', 'image');

// Renderizar panel inicial
updateLayersPanel();
