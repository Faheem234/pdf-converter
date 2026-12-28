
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

async function saveFile(blob, filename) {
  const base64 = await blobToBase64(blob);

  const result = await Filesystem.writeFile({
    path: `PDF-Converter/${Date.now()}-${filename}`,
    data: base64,
    directory: Directory.Documents,
    recursive: true
  });

  alert('File saved successfully!');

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
