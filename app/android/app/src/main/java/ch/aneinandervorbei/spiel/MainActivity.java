package ch.aneinandervorbei.spiel;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Startbildschirm: startet den Server und öffnet das Spiel im Browser. */
public class MainActivity extends Activity {
    private final Handler h = new Handler(Looper.getMainLooper());
    private TextView status, adr;
    private Button play, akku;
    private int port = 0;
    private static boolean openedOnce = false;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
        ServerService.start(this);
        setContentView(ui());
    }

    @Override protected void onResume() { super.onResume(); h.post(poll); if (akku != null) akku.setVisibility(needsBattery() ? View.VISIBLE : View.GONE); }
    private boolean needsBattery() { if (Build.VERSION.SDK_INT < 23) return false; PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE); return pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName()); }
    private void askBattery() { if (Build.VERSION.SDK_INT < 23) return;
        try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); }
        catch (Exception e) { try { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception e2) { /* kein Einstellungsfenster */ } } }
    @Override protected void onPause() { super.onPause(); h.removeCallbacksAndMessages(null); }

    private View ui() {
        float d = getResources().getDisplayMetrics().density;
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER_HORIZONTAL);
        l.setPadding((int) (24 * d), (int) (40 * d), (int) (24 * d), (int) (24 * d));
        l.setBackgroundColor(Color.WHITE);
        ImageView icon = new ImageView(this); icon.setImageResource(R.mipmap.ic_launcher);
        l.addView(icon, new LinearLayout.LayoutParams((int) (96 * d), (int) (96 * d)));
        TextView t = text("Aneinander vorbei", 30, true); t.setPadding(0, (int) (16 * d), 0, (int) (8 * d)); l.addView(t);
        status = text("Das Spiel startet …", 17, false); l.addView(status);
        play = button("Spiel öffnen", 0xFFFFD23A, d); play.setEnabled(false);
        play.setOnClickListener(v -> openGame());
        l.addView(play, lp(d, 24));
        adr = text("", 15, false); adr.setPadding(0, (int) (16 * d), 0, 0); l.addView(adr);
        /* Akku-Sparen killt sonst den Server nach einigen Minuten im Hintergrund */
        akku = button("Akku-Sparen ausschalten (empfohlen)", 0xFFFFF5E6, d);
        akku.setOnClickListener(v -> askBattery());
        l.addView(akku, lp(d, 16)); akku.setVisibility(needsBattery() ? View.VISIBLE : View.GONE);
        Button stop = button("Beenden", Color.WHITE, d);
        stop.setOnClickListener(v -> { startService(new Intent(this, ServerService.class).setAction(ServerService.STOP)); finishAndRemoveTask(); });
        l.addView(stop, lp(d, 32));
        TextView hint = text("Das Spiel läuft im Browser. Diese App hält es im Hintergrund am Laufen, auch bei ausgeschaltetem Bildschirm. Tipp: Die Spielleitung auf diesem Handy offen lassen oder auf einem anderen Gerät öffnen; Mitspielende verbinden sich selbst wieder. Ohne WLAN: Hotspot einschalten, die anderen verbinden sich damit.", 13, false);
        hint.setTextColor(0xFF5A5A5A); hint.setPadding(0, (int) (24 * d), 0, 0); l.addView(hint);
        ScrollView s = new ScrollView(this); s.setBackgroundColor(Color.WHITE); s.addView(l); return s;
    }

    private TextView text(String s, int sp, boolean bold) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(0xFF1D1D1D); t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD); return t;
    }
    private Button button(String s, int bg, float d) {
        Button b = new Button(this); b.setText(s); b.setTextSize(19); b.setAllCaps(false); b.setTextColor(0xFF1D1D1D);
        GradientDrawable g = new GradientDrawable(); g.setColor(bg); g.setCornerRadius(16 * d); g.setStroke((int) (2 * d), 0xFF1D1D1D);
        b.setBackground(g); b.setPadding((int) (24 * d), (int) (14 * d), (int) (24 * d), (int) (14 * d)); return b;
    }
    private LinearLayout.LayoutParams lp(float d, int top) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.topMargin = (int) (top * d); return p;
    }

    private void openGame() {
        if (port == 0) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("http://localhost:" + port + "/"))); }
        catch (Exception e) { status.setText("Kein Browser gefunden. Bitte Chrome oder einen anderen Browser installieren."); }
    }

    /** Wartet, bis der Server antwortet, dann Spiel öffnen. */
    private final Runnable poll = new Runnable() { @Override public void run() {
        new Thread(() -> {
            int found = 0;
            for (int p = 8080; p <= 8091 && found == 0; p++) if (ping(p)) found = p;
            final int f = found;
            h.post(() -> {
                String ips = NodeRunner.ips(), first = ips.isEmpty() ? "" : ips.split(" ")[0];
                if (f > 0) {
                    port = f; play.setEnabled(true);
                    status.setText("Das Spiel läuft.");
                    adr.setText(first.isEmpty() ? "Kein WLAN: Andere Geräte können nicht mitspielen. Hotspot einschalten oder mit einem WLAN verbinden."
                        : "Andere Geräte: QR-Code im Spiel scannen\noder im Browser eingeben:\nhttp://" + first + ":" + f);
                    if (!openedOnce) { openedOnce = true; openGame(); }
                    h.postDelayed(poll, 5000);
                } else { status.setText("Das Spiel startet …"); h.postDelayed(poll, 700); }
            });
        }).start();
    }};

    private static boolean ping(int p) {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + p + "/ping").openConnection();
            c.setConnectTimeout(400); c.setReadTimeout(800);
            try (InputStream in = c.getInputStream()) { byte[] b = new byte[256]; int n = in.read(b); return n > 0 && new String(b, 0, n, "UTF-8").contains("aneinander-vorbei"); }
        } catch (Exception e) { return false; }
    }
}
