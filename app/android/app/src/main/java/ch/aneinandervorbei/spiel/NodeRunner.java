package ch.aneinandervorbei.spiel;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.res.AssetManager;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;

/** Kopiert server.js, Spiel und Druckvorlagen aus der App und startet Node.js einmal pro Prozess. */
final class NodeRunner {
    static { System.loadLibrary("native-lib"); System.loadLibrary("node"); }

    private static native int startNode(String[] args, String dataDir, String ipFile);

    static volatile boolean started = false;

    static synchronized void start(Context ctx) {
        if (started) return;
        started = true;
        final Context app = ctx.getApplicationContext();
        Thread t = new Thread(null, () -> {
            try {
                File project = new File(app.getFilesDir(), "nodejs-project");
                File data = new File(app.getFilesDir(), "daten");
                data.mkdirs();
                if (needsCopy(app, project)) { delete(project); copyAssets(app.getAssets(), "nodejs-project", project); markCopied(app, project); }
                writeIps(app);
                startNode(new String[]{"node", new File(project, "server.js").getAbsolutePath()}, data.getAbsolutePath(), ipFile(app).getAbsolutePath());
            } catch (Throwable e) {
                android.util.Log.e("AneinanderVorbei", "Start fehlgeschlagen", e);
            }
        }, "node", 64 * 1024 * 1024);
        t.start();
    }

    static File ipFile(Context c) { return new File(c.getFilesDir(), "adressen.txt"); }

    /** Alle IPv4-Adressen (WLAN, Hotspot) für den QR-Code. Android lässt Node.js das nicht selbst lesen. */
    static String ips() {
        StringBuilder sb = new StringBuilder();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                String n = ni.getName();
                if (n.startsWith("rmnet") || n.startsWith("ccmni") || n.startsWith("dummy") || n.startsWith("tun")) continue; // Mobilfunk, VPN
                for (InetAddress a : Collections.list(ni.getInetAddresses()))
                    if (a instanceof Inet4Address && !a.isLoopbackAddress()) {
                        // WLAN und Hotspot zuerst
                        if (n.startsWith("wlan") || n.startsWith("ap") || n.startsWith("swlan")) sb.insert(0, a.getHostAddress() + " ");
                        else sb.append(a.getHostAddress()).append(' ');
                    }
            }
        } catch (Exception e) { /* keine Adresse */ }
        return sb.toString().trim();
    }

    static void writeIps(Context c) {
        try (OutputStream o = new FileOutputStream(ipFile(c))) { o.write(ips().getBytes("UTF-8")); } catch (Exception e) { /* egal */ }
    }

    private static boolean needsCopy(Context c, File project) {
        try {
            PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            File mark = new File(project, ".version");
            if (!mark.exists()) return true;
            String v;
            try (java.io.FileInputStream in = new java.io.FileInputStream(mark)) { byte[] b = new byte[64]; int n = in.read(b); v = n > 0 ? new String(b, 0, n, "UTF-8") : ""; }
            return !v.equals(String.valueOf(pi.lastUpdateTime));
        } catch (Exception e) { return true; }
    }

    private static void markCopied(Context c, File project) throws Exception {
        PackageInfo pi = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
        try (OutputStream o = new FileOutputStream(new File(project, ".version"))) { o.write(String.valueOf(pi.lastUpdateTime).getBytes("UTF-8")); }
    }

    private static void copyAssets(AssetManager am, String from, File to) throws Exception {
        String[] list = am.list(from);
        if (list == null || list.length == 0) { // Datei
            to.getParentFile().mkdirs();
            try (InputStream in = am.open(from); OutputStream out = new FileOutputStream(to)) {
                byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) out.write(b, 0, n);
            }
            return;
        }
        to.mkdirs();
        for (String f : list) copyAssets(am, from + "/" + f, new File(to, f));
    }

    private static void delete(File f) {
        File[] k = f.listFiles();
        if (k != null) for (File x : k) delete(x);
        f.delete();
    }
}
