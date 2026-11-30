package com.tvremote.app;

import java.io.File;
import java.io.IOException;
import java.text.Normalizer;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

import dadb.AdbKeyPair;
import dadb.AdbShellResponse;
import dadb.Dadb;

/**
 * Same interface as {@link Tv}, but talks plain ADB over the network: for Android devices that are not
 * Android TV / Google TV (cheap Android projectors, boxes) and so have no Google remote service.
 * Needs "USB debugging" and "ADB over network" switched on in the device's developer options.
 */
final class AdbTv extends Tv {
    static final int DEFAULT_PORT = 5555;

    private final File dir;
    private volatile Dadb adb;
    private volatile boolean ready;
    private volatile boolean on = true;
    private volatile String host = "";
    private ScheduledExecutorService poller;
    /** Called with the host before connecting (used to route LAN traffic over Wi-Fi). */
    volatile Consumer<String> beforeConnect;

    AdbTv(File dir) { super(dir); this.dir = dir; }

    static String[] split(String hostPort) {
        String h = hostPort.trim();
        int c = h.lastIndexOf(':');
        if (c > 0 && h.indexOf(':') == c) return new String[]{h.substring(0, c), h.substring(c + 1)};
        return new String[]{h, String.valueOf(DEFAULT_PORT)};
    }

    @Override void setHost(String h) { this.host = h; super.setHost(h); }

    private AdbKeyPair keys() throws IOException {
        File priv = new File(dir, "adbkey"), pub = new File(dir, "adbkey.pub");
        if (!priv.exists() || !pub.exists()) AdbKeyPair.generate(priv, pub);
        return AdbKeyPair.read(priv, pub);
    }

    /** Connects and waits for the on-device "Allow USB debugging?" prompt to be accepted (up to 60 s). */
    @Override synchronized void connect(String hostPort) throws Exception {
        close();
        host = hostPort;
        String[] hp = split(hostPort);
        Tv.log("ADB: spajam se na " + hp[0] + ":" + hp[1]);
        Consumer<String> bc = beforeConnect;
        if (bc != null) bc.accept(hp[0]);
        ExecutorService ex = Executors.newSingleThreadExecutor();
        Future<Dadb> f = ex.submit(() -> {
            Dadb d = Dadb.create(hp[0], Integer.parseInt(hp[1]), keys());
            AdbShellResponse r = d.shell("echo ok");
            if (!r.getAllOutput().contains("ok")) throw new IOException("ADB ne odgovara");
            return d;
        });
        try {
            adb = f.get(60, TimeUnit.SECONDS);
        } catch (java.util.concurrent.TimeoutException e) {
            f.cancel(true);
            Tv.log("ADB: nema odobrenja na uređaju u 60 s");
            throw new IOException("Na uređaju prihvati upit \"Dopusti USB debugging\" (Uvijek dopusti), pa pokušaj ponovno.");
        } catch (java.util.concurrent.ExecutionException e) {
            Throwable c = e.getCause() == null ? e : e.getCause();
            Tv.log("ADB: spajanje nije uspjelo: " + c);
            throw new IOException("ADB: " + (c.getMessage() == null ? c.toString() : c.getMessage()));
        } finally {
            ex.shutdown();
        }
        ready = true;
        Tv.log("ADB: spojeno");
        refreshState();
        poller = Executors.newSingleThreadScheduledExecutor();
        poller.scheduleWithFixedDelay(this::refreshState, 4, 4, TimeUnit.SECONDS);
    }

    private void refreshState() {
        try {
            String out = run("dumpsys power | grep -m1 mWakefulness=");
            if (out != null && !out.isEmpty()) on = out.contains("Awake");
        } catch (Exception ignored) {}
    }

    /** Runs a shell command; a lost connection marks the device as not ready. */
    private String run(String cmd) throws IOException {
        Dadb d = adb;
        if (d == null) throw new IOException("Nema veze");
        try {
            return d.shell(cmd).getAllOutput();
        } catch (IOException e) {
            ready = false;
            Tv.log("ADB: veza prekinuta: " + e.getMessage());
            throw e;
        }
    }

    /** Runs a command, reconnecting once if the connection dropped. */
    private String exec(String cmd) throws Exception {
        if (!ready) connect(host);
        try { return run(cmd); }
        catch (IOException first) { connect(host); return run(cmd); }
    }

    String shell(String cmd) throws Exception { return exec(cmd); }

    @Override boolean isReady() { return ready; }
    @Override boolean isOn() { return ready && on; }

    @Override synchronized void close() {
        ready = false;
        if (poller != null) { poller.shutdownNow(); poller = null; }
        Dadb d = adb;
        adb = null;
        if (d != null) { try { d.close(); } catch (Exception ignored) {} }
    }

    // pairing does not exist in ADB
    @Override synchronized void pairStart(String h) throws Exception { throw new IOException("ADB ne treba uparivanje"); }
    @Override synchronized void pairFinish(String code) throws Exception { throw new IOException("ADB ne treba uparivanje"); }
    @Override synchronized void closePair() {}

    @Override void key(int keyCode) throws Exception {
        Tv.log("ADB tipka " + keyCode);
        exec("input keyevent " + keyCode);
        if (keyCode == 26 || keyCode == 223 || keyCode == 224) {   // power: re-read the state soon
            new Thread(() -> { try { Thread.sleep(1500); } catch (InterruptedException ignored) {} refreshState(); }).start();
        }
    }

    static String quote(String s) { return "'" + s.replace("'", "'\\''") + "'"; }

    /** Opens a link (VIEW intent) or, when it looks like a package id, launches that app. */
    @Override void link(String url) throws Exception {
        Tv.log("ADB otvori " + url);
        String u = url.trim();
        boolean pkg = u.matches("[A-Za-z][A-Za-z0-9_]*(\\.[A-Za-z0-9_]+)+");
        boolean ok;
        if (pkg) {
            ok = exec("monkey -p " + u + " -c android.intent.category.LAUNCHER 1 2>&1").contains("Events injected: 1");
            if (!ok) ok = exec("monkey -p " + u + " -c android.intent.category.LEANBACK_LAUNCHER 1 2>&1").contains("Events injected: 1");
        } else {
            String out = exec("am start -a android.intent.action.VIEW -d " + quote(u) + " 2>&1");
            ok = !out.contains("Error") && !out.contains("Exception");
        }
        if (!ok) { lastError = "ADB: ne mogu otvoriti " + u; lastErrorAt = System.currentTimeMillis(); Tv.log(lastError); }
    }

    /** `input text` is ASCII only: accents are dropped, spaces become %s. */
    static String asciiForInput(String s) {
        String n = Normalizer.normalize(s.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        StringBuilder b = new StringBuilder();
        for (char c : n.toCharArray()) {
            if (c == ' ') b.append("%s");
            else if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || ".,_@:/-".indexOf(c) >= 0) b.append(c);
        }
        return b.toString();
    }

    @Override void text(String s) throws Exception {
        Tv.log("ADB tekst (" + s.length() + " znakova)");
        String a = asciiForInput(s);
        if (!a.isEmpty()) exec("input text " + quote(a));
    }

    /** Opens the device's own Settings app. */
    void openSettings() throws Exception {
        exec("am start -a android.settings.SETTINGS 2>&1");
    }
}
