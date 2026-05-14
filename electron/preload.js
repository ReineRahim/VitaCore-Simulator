const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  startSimulation: (scenarioId) => ipcRenderer.invoke("start-simulation", scenarioId)
});