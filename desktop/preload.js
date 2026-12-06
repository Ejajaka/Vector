const { contextBridge, ipcRenderer } = require('electron');

/**
 * Deliberately tiny surface: the renderer only learns that it is running
 * inside the desktop shell and can listen for menu-driven navigation.
 */
contextBridge.exposeInMainWorld('vectorDesktop', {
  isDesktop: true,
  platform: process.platform,
  onNavigate: (callback) => {
    const handler = (_event, tab) => callback(tab);
    ipcRenderer.on('vector:navigate', handler);
    return () => ipcRenderer.removeListener('vector:navigate', handler);
  },
  // Supabase session backup. localStorage is still the primary store; this
  // gives the desktop a second copy that survives renderer crashes/clears.
  session: {
    get: (key) => ipcRenderer.invoke('vector:session-get', key),
    set: (key, value) => ipcRenderer.invoke('vector:session-set', key, value),
    remove: (key) => ipcRenderer.invoke('vector:session-remove', key),
  },
});
