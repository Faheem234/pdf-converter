
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { App } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { registerPlugin, Capacitor } from '@capacitor/core';

const DownloadProgress = registerPlugin('DownloadProgress');
const IncomingFile = registerPlugin('IncomingFile');

const CHUNK_SIZE = 512 * 1024;

// Convert only one small Blob chunk to Base64.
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

function getMimeType(filename) {
  const extension = filename.split('.').pop().toLowerCase();

  const mimeTypes = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    bmp: 'image/bmp'
  };

  return mimeTypes[extension] || 'application/octet-stream';
}

async function saveFile(blob, filename) {
  let canNotify = false;
  let filePath = null;
  let fileCreated = false;

  try {
    const permission = await LocalNotifications.requestPermissions();
    canNotify = permission.display === 'granted';
  } catch (error) {
    console.log('Notification permission unavailable:', error);
  }

  if (canNotify) {
    try {
      await DownloadProgress.start();
    } catch (error) {
      console.log('Progress notification unavailable:', error);
      canNotify = false;
    }
  }

  try {
    filePath = `PDF-Converter/${Date.now()}-${filename}`;

    let result = null;
    let lastProgress = -1;

    // Write the PDF in small chunks.
    for (
      let offset = 0;
      offset < blob.size;
      offset += CHUNK_SIZE
    ) {
      const end = Math.min(offset + CHUNK_SIZE, blob.size);

      const chunk = blob.slice(offset, end);

      const base64 = await blobToBase64(chunk);

      if (offset === 0) {
        // Create the file using the first chunk.
        result = await Filesystem.writeFile({
          path: filePath,
          data: base64,
          directory: Directory.Documents,
          recursive: true,
          encoding: Encoding.BASE64
        });

        fileCreated = true;

      } else {
        // Append each remaining chunk.
        await Filesystem.appendFile({
          path: filePath,
          data: base64,
          directory: Directory.Documents,
          encoding: Encoding.BASE64
        });
      }

      // Update download progress.
      if (canNotify) {
        const progress = Math.min(
          95,
          Math.floor((end / blob.size) * 95)
        );

        if (progress !== lastProgress) {
          lastProgress = progress;

          try {
            await DownloadProgress.update({ progress });
          } catch (error) {
            console.log('Progress update failed:', error);
          }
        }
      }
    }

    if (canNotify) {
      try {
        await DownloadProgress.complete({
          uri: result.uri,
          mimeType: getMimeType(filename)
        });
      } catch (error) {
        console.log('Completion notification failed:', error);
      }
    }

    showSaveToast('File saved successfully!');

    return result;

  } catch (error) {

    // Remove an incomplete file if saving failed.
    if (fileCreated && filePath) {
      try {
        await Filesystem.deleteFile({
          path: filePath,
          directory: Directory.Documents
        });
      } catch (cleanupError) {
        console.log('Incomplete file cleanup failed:', cleanupError);
      }
    }

    throw error;
  }
}

// Receive a PDF or image selected from another Android app.
async function getPendingFile() {
  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  const file = await IncomingFile.getPendingFile();

  if (!file || !file.path) {
    return null;
  }

  return {
    name: file.name,
    mimeType: file.mimeType,
    path: file.path,
    url: Capacitor.convertFileSrc(file.path)
  };
}

window.AndroidBridge = {
  saveFile,
  getPendingFile,
  exitApp: () => App.exitApp()
};

App.addListener('backButton', () => {
  if (typeof window.handleAndroidBack === 'function') {
    window.handleAndroidBack();
  }
});
