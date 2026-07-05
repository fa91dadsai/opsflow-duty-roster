const { app, BrowserWindow, ipcMain, dialog, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

let mainWindow;

// Define directory and file for storing app data securely on user's disk
const dataDir = app.getPath('userData');
const backupsDir = path.join(dataDir, 'backups');
const dataFilePath = path.join(dataDir, 'bottle_vault_data.json');

// IPC Handlers for Local JSON File storage (Option B)
ipcMain.handle('get-local-data', async () => {
  try {
    if (fs.existsSync(dataFilePath)) {
      const data = fs.readFileSync(dataFilePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error reading local data file:', error);
  }
  return null;
});

ipcMain.handle('save-local-data', async (event, data) => {
  try {
    // Ensure directory exists
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing local data file:', error);
    return false;
  }
});

ipcMain.handle('show-touch-keyboard', async () => {
  try {
    if (process.platform === 'win32') {
      exec('start "" "C:\\Program Files\\Common Files\\microsoft shared\\ink\\TabTip.exe"');
    }
    return true;
  } catch (error) {
    console.error('Error launching touch keyboard:', error);
    return false;
  }
});

ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.handle('show-notification', async (event, title, body) => {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show();
    return true;
  }
  return false;
});

ipcMain.handle('export-data', async (event, csvData, filename) => {
  try {
    const { filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Data',
      defaultPath: filename,
      filters: [
        { name: 'CSV Files', extensions: ['csv'] },
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (filePath) {
      fs.writeFileSync(filePath, csvData, 'utf8');
      return { success: true, filePath };
    }
    return { success: false, canceled: true };
  } catch (error) {
    console.error('Error exporting data:', error);
    return { success: false, error: error.message };
  }
});

// IPC Handler for Silent Printing (Thermal Printer support)
ipcMain.handle('print-label', async (event, htmlContent) => {
  try {
    // Create a hidden, temporary browser window for printing
    let printWindow = new BrowserWindow({
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    });

    const tempPath = path.join(app.getPath('temp'), `print_label_${Date.now()}.html`);
    fs.writeFileSync(tempPath, htmlContent, 'utf8');

    await printWindow.loadFile(tempPath);

    return new Promise((resolve) => {
      printWindow.webContents.on('did-finish-load', () => {
        printWindow.webContents.print({ silent: false, margins: { marginType: 'none' } }, (success, errorType) => {
          printWindow.close();
          if (!success) console.error('Print failed:', errorType);
          resolve(success);
        });
      });
    });
  } catch (error) {
    console.error('Error during printing:', error);
    return false;
  }
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1300,
    height: 850,
    fullscreen: true,
    frame: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs')
    },
    autoHideMenuBar: true,
    title: "Ceen Bottle Vault",
    icon: path.join(__dirname, 'public/favicon.svg')
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:3007');
    // Enable DevTools in development mode
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Setup Automated Daily Backup (Shadow Backup)
  setupAutomatedBackup();
}

function setupAutomatedBackup() {
  const TWELVE_HOURS = 12 * 60 * 60 * 1000;
  
  setInterval(() => {
    try {
      if (fs.existsSync(dataFilePath)) {
        if (!fs.existsSync(backupsDir)) {
          fs.mkdirSync(backupsDir, { recursive: true });
        }
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(backupsDir, `bottle_vault_backup_${timestamp}.json`);
        
        fs.copyFileSync(dataFilePath, backupPath);
        console.log(`Automated shadow backup created: ${backupPath}`);
        
        // Optional: Keep only last 10 backups
        const files = fs.readdirSync(backupsDir)
          .filter(f => f.startsWith('bottle_vault_backup_'))
          .sort()
          .reverse();
          
        if (files.length > 10) {
          for (let i = 10; i < files.length; i++) {
            fs.unlinkSync(path.join(backupsDir, files[i]));
          }
        }
      }
    } catch (error) {
      console.error('Failed to create automated backup:', error);
    }
  }, TWELVE_HOURS);
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
