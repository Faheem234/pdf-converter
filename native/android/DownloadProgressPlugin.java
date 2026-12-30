
package io.github.faheem234.pdfconverter;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.ClipData;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.content.FileProvider;

import java.io.File;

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
        createChannel();

        String fileUri = call.getString("uri");
        String mimeType = call.getString("mimeType", "application/pdf");

        NotificationCompat.Builder builder =
            new NotificationCompat.Builder(getContext(), CHANNEL_ID)
                .setSmallIcon(getContext().getApplicationInfo().icon)
                .setContentTitle("PdfMars")
                .setContentText("Download complete")
                .setOngoing(false)
                .setAutoCancel(true)
                .setProgress(0, 0, false)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT);

        if (fileUri != null && !fileUri.isEmpty()) {
            try {
                Uri sourceUri = Uri.parse(fileUri);
                Uri contentUri;

                if ("content".equals(sourceUri.getScheme())) {
                    contentUri = sourceUri;
                } else {
                    File file = new File(sourceUri.getPath());

                    contentUri = FileProvider.getUriForFile(
                        getContext(),
                        getContext().getPackageName() + ".fileprovider",
                        file
                    );
                }

                Intent openIntent = new Intent(Intent.ACTION_VIEW);
                openIntent.setDataAndType(contentUri, mimeType);
                openIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                openIntent.setClipData(
                    ClipData.newUri(
                        getContext().getContentResolver(),
                        "PdfMars file",
                        contentUri
                    )
                );

                PendingIntent openPendingIntent =
                    PendingIntent.getActivity(
                        getContext(),
                        NOTIFICATION_ID,
                        openIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT |
                        PendingIntent.FLAG_IMMUTABLE
                    );

                builder.addAction(
                    android.R.drawable.ic_menu_view,
                    "OPEN",
                    openPendingIntent
                );

            } catch (Exception error) {
                android.util.Log.e(
                    "PdfMars",
                    "Unable to create file open action",
                    error
                );
            }
        }

        NotificationManager manager =
            (NotificationManager) getContext()
                .getSystemService(Context.NOTIFICATION_SERVICE);

        manager.notify(NOTIFICATION_ID, builder.build());
        call.resolve();
    }
}
