
package io.github.faheem234.pdfconverter;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DownloadProgress")
public class DownloadProgressPlugin extends Plugin {

    private static final String CHANNEL_ID = "pdfmars_downloads";
    private static final int NOTIFICATION_ID = 2345;

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "PdfMars Downloads",
                NotificationManager.IMPORTANCE_LOW
            );

            NotificationManager manager =
                (NotificationManager) getContext()
                    .getSystemService(Context.NOTIFICATION_SERVICE);

            manager.createNotificationChannel(channel);
        }
    }

    @PluginMethod
    public void start(PluginCall call) {
        createChannel();

        Notification notification =
            new NotificationCompat.Builder(getContext(), CHANNEL_ID)
                .setSmallIcon(getContext().getApplicationInfo().icon)
                .setContentTitle("PdfMars")
                .setContentText("Preparing download...")
                .setOngoing(true)
                .setProgress(100, 0, true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build();

        NotificationManager manager =
            (NotificationManager) getContext()
                .getSystemService(Context.NOTIFICATION_SERVICE);

        manager.notify(NOTIFICATION_ID, notification);
        call.resolve();
    }

    @PluginMethod
    public void update(PluginCall call) {
        int progress = call.getInt("progress", 0);
        progress = Math.max(0, Math.min(100, progress));

        Notification notification =
            new NotificationCompat.Builder(getContext(), CHANNEL_ID)
                .setSmallIcon(getContext().getApplicationInfo().icon)
                .setContentTitle("PdfMars")
                .setContentText("Downloading... " + progress + "%")
                .setOngoing(true)
                .setProgress(100, progress, false)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build();

        NotificationManager manager =
            (NotificationManager) getContext()
                .getSystemService(Context.NOTIFICATION_SERVICE);

        manager.notify(NOTIFICATION_ID, notification);
        call.resolve();
    }

    @PluginMethod
    public void complete(PluginCall call) {
        Notification notification =
            new NotificationCompat.Builder(getContext(), CHANNEL_ID)
                .setSmallIcon(getContext().getApplicationInfo().icon)
                .setContentTitle("PdfMars")
                .setContentText("Download complete")
                .setOngoing(false)
                .setAutoCancel(true)
                .setProgress(0, 0, false)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .build();

        NotificationManager manager =
            (NotificationManager) getContext()
                .getSystemService(Context.NOTIFICATION_SERVICE);

        manager.notify(NOTIFICATION_ID, notification);
        call.resolve();
    }
}

