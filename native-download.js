
(function () {
  if (!window.Capacitor ||
      !window.Capacitor.isNativePlatform()) return;

  const { Filesystem, Share, LocalNotifications } =
    window.Capacitor.Plugins;

  let lastUri = '';

  const style = document.createElement('style');

  style.textContent = `
    #cap-dl-banner {
      position: fixed;
      top: 14px;
      left: 14px;
      right: 14px;
      z-index: 99999;
      background: white;
      color: #1f1f1f;
      border-radius: 16px;
      padding: 14px 18px;
      box-shadow: 0 6px 24px rgba(0,0,0,.22);
      display: none;
      align-items: center;
      justify-content: space-between;
      font-family: system-ui, sans-serif;
    }

    #cap-dl-modal-bg {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,.55);
      z-index: 100000;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    #cap-dl-modal {
      background: white;
      color: #222;
      border-radius: 20px;
      padding: 24px;
      width: 100%;
      max-width: 340px;
    }

    .cap-dl-btn {
      background: none;
      border: none;
      color: #0b57d0;
      font-weight: 600;
      padding: 8px;
      cursor: pointer;
    }
  `;

  document.head.appendChild(style);

  const banner = document.createElement('div');
  banner.id = 'cap-dl-banner';

  banner.innerHTML = `
    <div>
      <div id="cap-dl-title" style="font-weight:600">
        Downloading file...
      </div>
      <div id="cap-dl-sub" style="font-size:12px;color:#666">
        Saving to Documents...
      </div>
    </div>
    <button id="cap-dl-open" class="cap-dl-btn"
      style="display:none">Open</button>
  `;

  document.body.appendChild(banner);

  const modalBg = document.createElement('div');
  modalBg.id = 'cap-dl-modal-bg';

  modalBg.innerHTML = `
    <div id="cap-dl-modal">
      <h3>Download file again?</h3>
      <p id="cap-dl-msg"></p>
      <div style="display:flex;justify-content:flex-end;gap:12px">
        <button id="cap-dl-cancel" class="cap-dl-btn">
          Cancel
        </button>
        <button id="cap-dl-again" class="cap-dl-btn">
          Download again
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modalBg);

  const title = document.getElementById('cap-dl-title');
  const subtitle = document.getElementById('cap-dl-sub');
  const openButton = document.getElementById('cap-dl-open');

  async function initializeNotifications() {
    try {
      if (!LocalNotifications) return;

      const permission =
        await LocalNotifications.checkPermissions();

      if (permission.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }

      await LocalNotifications.createChannel({
        id: 'downloads',
        name: 'PdfMars Downloads',
        description: 'Download status notifications',
        importance: 4
      });
    } catch (error) {
      console.warn('Notification setup:', error);
    }
  }

  initializeNotifications();

  async function notify(id, notificationTitle, body, uri) {
    try {
      if (!LocalNotifications) return;

      await LocalNotifications.schedule({
        notifications: [{
          id,
          title: notificationTitle,
          body,
          channelId: 'downloads',
          extra: { uri: uri || '' }
        }]
      });
    } catch (error) {
      console.warn('Notification failed:', error);
    }
  }

  openButton.onclick = async () => {
    if (!lastUri || !Share) return;

    try {
      await Share.share({ url: lastUri });
    } catch (error) {
      console.warn('Open failed:', error);
    }
  };

  if (LocalNotifications) {
    LocalNotifications.addListener(
      'localNotificationActionPerformed',
      async event => {
        const uri = event.notification?.extra?.uri;

        if (uri && Share) {
          try {
            await Share.share({ url: uri });
          } catch (error) {
            console.warn(error);
          }
        }
      }
    );
  }

  function showBanner(message, filename, showOpen) {
    title.textContent = message;
    subtitle.textContent = filename;
    openButton.style.display = showOpen ? 'inline-block' : 'none';
    banner.style.display = 'flex';
  }

  async function saveBlob(blobUrl, filename) {
    const id = Math.floor(Date.now() % 2147483647);

    showBanner('Downloading file...', filename, false);

    try {
      const response = await fetch(blobUrl);

      if (!response.ok) {
        throw new Error('Unable to read download file');
      }

      const blob = await response.blob();

      const reader = new FileReader();

      const base64 = await new Promise((resolve, reject) => {
        reader.onload = () => {
          resolve(reader.result.split(',')[1]);
        };

        reader.onerror = () => reject(reader.error);

        reader.readAsDataURL(blob);
      });

      const saved = await Filesystem.writeFile({
        path: `PDF-Converter/${filename}`,
        data: base64,
        directory: 'DOCUMENTS',
        recursive: true
      });

      lastUri = saved.uri;

      await notify(
        id,
        'Download complete',
        `${filename} • Tap to open`,
        saved.uri
      );

      showBanner('File downloaded', filename, true);

      setTimeout(() => {
        banner.style.display = 'none';
      }, 5000);

    } catch (error) {
      console.error('Download failed:', error);

      showBanner('Download failed', 'Please try again', false);

      setTimeout(() => {
        banner.style.display = 'none';
      }, 4000);
    }
  }

  async function handleDownload(blobUrl, filename) {
    try {
      const stat = await Filesystem.stat({
        path: `PDF-Converter/${filename}`,
        directory: 'DOCUMENTS'
      });

      document.getElementById('cap-dl-msg').textContent =
        `${filename} already exists (${(stat.size / 1048576).toFixed(2)} MB).`;

      modalBg.style.display = 'flex';

      document.getElementById('cap-dl-cancel').onclick = () => {
        modalBg.style.display = 'none';
      };

      document.getElementById('cap-dl-again').onclick = () => {
        modalBg.style.display = 'none';
        saveBlob(blobUrl, filename);
      };

    } catch (error) {
      await saveBlob(blobUrl, filename);
    }
  }

  const originalClick = HTMLAnchorElement.prototype.click;

  HTMLAnchorElement.prototype.click = function () {
    if (
      this.hasAttribute('download') &&
      this.href &&
      this.href.startsWith('blob:')
    ) {
      handleDownload(
        this.href,
        this.getAttribute('download') || 'PdfMars-file.pdf'
      );

      return;
    }

    return originalClick.apply(this, arguments);
  };

})();
