
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('tokenAPI', {
    version: '1.0.0'
});
