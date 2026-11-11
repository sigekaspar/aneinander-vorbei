package ch.aneinandervorbei.spiel;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

/** Hält den Spiel-Server am Laufen, auch wenn der Browser vorne ist oder der Bildschirm ausgeht. */
public class ServerService extends Service {
    static final String STOP = "ch.aneinandervorbei.spiel.STOP";
    private static final String CH = "spiel";
    private PowerManager.WakeLock wake;
    private WifiManager.WifiLock wifi;
    private final Handler h = new Handler(Looper.getMainLooper());
    private String lastIps = "";

    static void start(Context c) {
        Intent i = new Intent(c, ServerService.class);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && STOP.equals(intent.getAction())) { stopAll(); return START_NOT_STICKY; }
        Notification n = note(NodeRunner.ips());
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(1, n);
        if (wake == null) {
            wake = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "AneinanderVorbei:server");
            wake.acquire();
            wifi = ((WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE)).createWifiLock(
                Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF, "AneinanderVorbei:wlan");
            wifi.acquire();
        }
        NodeRunner.start(this);
        h.removeCallbacksAndMessages(null);
        h.post(watch);
        return START_STICKY;
    }

    /** Adresse nachführen, wenn WLAN oder Hotspot wechselt. */
    private final Runnable watch = new Runnable() { @Override public void run() {
        String ips = NodeRunner.ips();
        if (!ips.equals(lastIps)) {
            lastIps = ips; NodeRunner.writeIps(ServerService.this);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(1, note(ips));
        }
        checkAlive();
        h.postDelayed(this, 5000);
    }};

    /** Wächter: Antwortet der Server dreimal nicht, startet die App sich selbst neu (Node.js geht nur einmal pro Prozess). */
    private int fails = 0; private long since = System.currentTimeMillis();
    private void checkAlive() {
        if (System.currentTimeMillis() - since < 20000) return; // Startzeit abwarten
        new Thread(() -> {
            boolean ok = false;
            for (int p = 8080; p <= 8085 && !ok; p++)
                try { java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL("http://127.0.0.1:" + p + "/ping").openConnection();
                    c.setConnectTimeout(1500); c.setReadTimeout(1500); ok = c.getResponseCode() == 200; c.disconnect(); } catch (Exception e) { /* nächster Port */ }
            final boolean good = ok;
            h.post(() -> { fails = good ? 0 : fails + 1; if (fails >= 3) restart(); });
        }).start();
    }
    private void restart() {
        android.util.Log.w("AneinanderVorbei", "Server antwortet nicht – Neustart");
        int fl = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        PendingIntent pi = Build.VERSION.SDK_INT >= 26 ? PendingIntent.getForegroundService(this, 2, new Intent(this, ServerService.class), fl) : PendingIntent.getService(this, 2, new Intent(this, ServerService.class), fl);
        AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
        if (am != null) am.set(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 1500, pi);
        h.postDelayed(() -> android.os.Process.killProcess(android.os.Process.myPid()), 200);
    }

    private Notification note(String ips) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null)
            nm.createNotificationChannel(new NotificationChannel(CH, "Spiel läuft", NotificationManager.IMPORTANCE_LOW));
        int fl = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), fl);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, ServerService.class).setAction(STOP), fl);
        String first = ips.isEmpty() ? "" : ips.split(" ")[0];
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat).setContentTitle("Aneinander vorbei läuft")
            .setContentText(first.isEmpty() ? "Nur auf diesem Gerät (kein WLAN)" : "Andere Geräte: http://" + first + ":8080")
            .setContentIntent(open).setOngoing(true)
            .addAction(new Notification.Action.Builder(null, "Beenden", stop).build());
        return b.build();
    }

    private void stopAll() {
        h.removeCallbacksAndMessages(null);
        try { if (wake != null && wake.isHeld()) wake.release(); if (wifi != null && wifi.isHeld()) wifi.release(); } catch (Exception e) { /* egal */ }
        stopForeground(true);
        stopSelf();
        // Node.js lässt sich nur einmal pro Prozess starten: App ganz beenden
        h.postDelayed(() -> android.os.Process.killProcess(android.os.Process.myPid()), 300);
    }

    @Override public IBinder onBind(Intent i) { return null; }
}
