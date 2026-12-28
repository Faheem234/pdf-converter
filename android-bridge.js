import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { LocalNotifications } from '@capacitor/local-notifications';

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
    directory: Directory.Documents,
    recursive: true
  });

  alert('PDF saved successfully in Documents/PDF-Converter!');

  return result;
}
