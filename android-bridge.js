
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

async function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result;
      resolve(result.split(',')[1]);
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
    directory: Directory.Cache,
    recursive: true
  });

  await Share.share({
    title: filename,
    text: 'Created using PDF Converter',
    url: result.uri,
    dialogTitle: 'Save or share your file'
  });
}

window.AndroidBridge = { saveFile };
