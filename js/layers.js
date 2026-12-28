
class LayerManager {
    constructor() {
        this.layers = [];
        this.selectedLayerId = null;
        this.nextId = 1;
    }

    // Crear una nueva capa
    createLayer(name, type, properties = {}) {
    const layer = {
    id: this.nextId++,
    name,
    type,
    visible: true,
    locked: false,

    // Imagen propia de esta capa
    image: null,

    // Posición y tamaño
    x: 400,
    y: 400,
    scale: 1,
    fitScale: 1,
        rotation: 0,

        ...properties
    };

        this.layers.push(layer);

        this.selectedLayerId = layer.id;

        this.notifyChange();

        return layer;
    }

    // Obtener todas las capas
    getLayers() {
        return this.layers;
    }

    // Obtener una capa por su ID
    getLayer(id) {
        return this.layers.find(layer => layer.id === id);
    }

    // Obtener la capa seleccionada
    getSelectedLayer() {
        return this.getLayer(this.selectedLayerId);
    }

    // Seleccionar una capa
    selectLayer(id) {
        if (!this.getLayer(id)) return;

        this.selectedLayerId = id;

        this.notifyChange();
    }

    // Mostrar u ocultar una capa
    toggleVisibility(id) {
        const layer = this.getLayer(id);

        if (!layer) return;

        layer.visible = !layer.visible;

        this.notifyChange();
    }

    // Eliminar una capa
    deleteLayer(id) {
        const index = this.layers.findIndex(
            layer => layer.id === id
        );

        if (index === -1) return;

        this.layers.splice(index, 1);

        if (this.selectedLayerId === id) {
            const newSelection = this.layers[
                Math.min(index, this.layers.length - 1)
            ];

            this.selectedLayerId = newSelection
                ? newSelection.id
                : null;
        }

        this.notifyChange();
    }

    // Subir una capa en el orden visual

moveLayerUp(id) {
    const index = this.layers.findIndex(
        layer => layer.id === id
    );

    if (index <= 0) return;

    const current = this.layers[index];

    this.layers.splice(index, 1);
    this.layers.splice(index - 1, 0, current);

    this.notifyChange();
}

moveLayerDown(id) {
    const index = this.layers.findIndex(
        layer => layer.id === id
    );

    if (index === -1 || index === this.layers.length - 1) {
        return;
    }

    const current = this.layers[index];

    this.layers.splice(index, 1);
    this.layers.splice(index + 1, 0, current);

    this.notifyChange();
}


    // Avisar al editor cuando cambia el sistema
    
    notifyChange() {
    if (typeof this.onChange === 'function') {
        this.onChange(this.layers, this.selectedLayerId);
    }

    if (typeof render === 'function') {
        render();
    }
}

}

// Crear una instancia global para el editor
const layerManager = new LayerManager();
