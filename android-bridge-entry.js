
import { Filesystem, Directory } from '@capacitor/filesystem';
import { App } from '@capacitor/app';

async function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(reader.result.split(',')[1]);
    };

    reader.onerror = () => reject(reader.error);

    reader.readAsDataURL(blob);
  });
}
function showSaveToast(message) {
  const toast = document.createElement('div');

  toast.textContent = message;

  toast.style.cssText = `
    position: fixed;
    bottom: 30px;
    left: 50%;
    transform: translateX(-50%);
    background: #198754;
    color: white;
    padding: 14px 22px;
    border-radius: 25px;
    z-index: 999999;
    font-size: 14px;
    font-weight: bold;
    white-space: nowrap;
  `;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2500);
}
async function saveFile(blob, filename) {
  const base64 = await blobToBase64(blob);

  const result = await Filesystem.writeFile({
    path: `PDF-Converter/${Date.now()}-${filename}`,
    data: base64,
    directory: Directory.Documents,
    recursive: true
  });
showSaveToast('File saved successfully!');

const permission = await LocalNotifications.requestPermissions();

if (permission.display === 'granted') {
  await LocalNotifications.schedule({
    notifications: [
      {
        title: 'PdfMars',
        body: `${filename} saved successfully!`,
        id: Date.now() % 2147483647
      }
    ]
  });
}

return result;
}

window.AndroidBridge = {
  saveFile,
  exitApp: () => App.exitApp()
};

App.addListener('backButton', () => {
  if (typeof window.handleAndroidBack === 'function') {
    window.handleAndroidBack();
  }
});
