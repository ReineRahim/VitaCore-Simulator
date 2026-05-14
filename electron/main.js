const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { spawn } = require("child_process");

function createWindow() {
  const win = new BrowserWindow({
    width: 1300,
    height: 850,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const startUrl = process.env.ELECTRON_START_URL;
  if (startUrl) {
    win.loadURL(startUrl);
  } else {
    win.loadFile(path.join(__dirname, "../frontend/welcome.html"));
  }
}

app.whenReady().then(() => {
  createWindow();

  ipcMain.handle("start-simulation", async (event, scenarioId) => {
    // CHANGE THIS PATH after you build Unity
    const unityPath = "/Users/reine/VitaCoreAppFinalApp.app";

    try {
      const child = spawn(unityPath, [`scenario_id=${scenarioId}`], {
        detached: true,
        stdio: "ignore"
      });

      child.unref();

      child.on("error", (error) => {
        console.error("Failed to launch Unity simulation:", error);
        console.error("Unity path:", unityPath);
        console.error("Scenario ID:", scenarioId);
      });

    } catch (error) {
      console.error("Failed to open Unity:", error);
    }

    return { ok: true };
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});