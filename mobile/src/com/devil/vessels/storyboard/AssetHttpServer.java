package com.devil.vessels.storyboard;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Lightweight embedded loopback HTTP/1.1 server serving assets/www/ inside the APK
 * with full Byte-Range (206 Partial Content) support so all 27 chapters (215 minutes)
 * of neural female voice MP3 narration, bg_music.ogg, ES modules, and WebP manga
 * plates play and seek instantaneously 100% offline.
 */
final class AssetHttpServer {
    private static final String ASSET_ROOT = "www";
    private final AssetManager assets;
    private ServerSocket serverSocket;
    private ExecutorService pool;
    private volatile boolean running = false;
    private int port = 0;

    AssetHttpServer(AssetManager assets) {
        this.assets = assets;
    }

    int start() throws IOException {
        if (running) return port;
        serverSocket = new ServerSocket(0, 32, InetAddress.getByName("127.0.0.1"));
        port = serverSocket.getLocalPort();
        running = true;
        pool = Executors.newCachedThreadPool();
        Thread acceptThread = new Thread(this::acceptLoop, "vessels-asset-http");
        acceptThread.setDaemon(true);
        acceptThread.start();
        return port;
    }

    void stop() {
        running = false;
        closeQuietly(serverSocket);
        if (pool != null) {
            pool.shutdownNow();
            pool = null;
        }
    }

    private void acceptLoop() {
        while (running) {
            try {
                final Socket client = serverSocket.accept();
                if (pool != null) {
                    pool.execute(() -> handleClient(client));
                } else {
                    closeQuietly(client);
                }
            } catch (IOException ignored) {
                if (!running) break;
            }
        }
    }

    private void handleClient(Socket socket) {
        try {
            socket.setTcpNoDelay(true);
            BufferedReader reader = new BufferedReader(
                    new InputStreamReader(socket.getInputStream(), StandardCharsets.US_ASCII));
            OutputStream out = socket.getOutputStream();

            String requestLine = reader.readLine();
            if (requestLine == null || requestLine.isEmpty()) return;

            String[] parts = requestLine.split(" ");
            if (parts.length < 2) return;
            String method = parts[0].toUpperCase(Locale.US);
            String rawTarget = parts[1];

            Map<String, String> headers = new HashMap<>();
            String line;
            while ((line = reader.readLine()) != null && !line.isEmpty()) {
                int idx = line.indexOf(':');
                if (idx > 0) {
                    headers.put(line.substring(0, idx).trim().toLowerCase(Locale.US),
                            line.substring(idx + 1).trim());
                }
            }

            if (!"GET".equals(method) && !"HEAD".equals(method)) {
                writeSimple(out, "405 Method Not Allowed", "text/plain", "Method Not Allowed");
                return;
            }

            int qIdx = rawTarget.indexOf('?');
            String path = qIdx >= 0 ? rawTarget.substring(0, qIdx) : rawTarget;
            path = URLDecoder.decode(path, "UTF-8");
            if (path.equals("/") || path.isEmpty()) path = "/index.html";
            if (path.contains("..")) {
                writeSimple(out, "403 Forbidden", "text/plain", "Forbidden");
                return;
            }
            while (path.startsWith("/")) path = path.substring(1);
            String assetPath = ASSET_ROOT + "/" + path;
            String mime = guessMime(path);
            boolean isHead = "HEAD".equals(method);

            // Prefer openFd() for uncompressed media assets (instant seeking with zero RAM bloat!)
            AssetFileDescriptor afd = null;
            try {
                afd = assets.openFd(assetPath);
            } catch (IOException ignored) {
                // Asset is compressed or missing — try open() below
            }

            if (afd != null) {
                long total = afd.getLength();
                String rangeHdr = headers.get("range");
                long start = 0;
                long end = total - 1;
                boolean isPartial = false;
                if (rangeHdr != null && rangeHdr.startsWith("bytes=")) {
                    String spec = rangeHdr.substring(6).split(",")[0].trim();
                    int dash = spec.indexOf('-');
                    if (dash >= 0) {
                        String sPart = spec.substring(0, dash).trim();
                        String ePart = spec.substring(dash + 1).trim();
                        try {
                            if (!sPart.isEmpty()) {
                                start = Long.parseLong(sPart);
                                if (!ePart.isEmpty()) end = Math.min(total - 1, Long.parseLong(ePart));
                            } else if (!ePart.isEmpty()) {
                                long suffix = Long.parseLong(ePart);
                                start = Math.max(0, total - suffix);
                            }
                            if (start <= end && start < total) {
                                isPartial = true;
                            } else {
                                writeSimple(out, "416 Range Not Satisfiable", "text/plain", "Invalid range");
                                afd.close();
                                return;
                            }
                        } catch (NumberFormatException ignored) {
                            // Serve full response
                        }
                    }
                }
                long length = end - start + 1;
                StringBuilder hdr = new StringBuilder();
                hdr.append(isPartial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
                hdr.append("Content-Type: ").append(mime).append("\r\n");
                hdr.append("Accept-Ranges: bytes\r\n");
                if (isPartial) {
                    hdr.append("Content-Range: bytes ").append(start).append('-').append(end)
                            .append('/').append(total).append("\r\n");
                }
                hdr.append("Content-Length: ").append(length).append("\r\n");
                hdr.append("Cache-Control: no-cache\r\n");
                hdr.append("Connection: close\r\n\r\n");
                out.write(hdr.toString().getBytes(StandardCharsets.US_ASCII));

                if (!isHead) {
                    InputStream is = afd.createInputStream();
                    try {
                        long skipped = 0;
                        while (skipped < start) {
                            long n = is.skip(start - skipped);
                            if (n <= 0) break;
                            skipped += n;
                        }
                        byte[] buf = new byte[64 * 1024];
                        long remaining = length;
                        while (remaining > 0) {
                            int r = is.read(buf, 0, (int) Math.min(buf.length, remaining));
                            if (r <= 0) break;
                            out.write(buf, 0, r);
                            remaining -= r;
                        }
                    } finally {
                        closeQuietly(is);
                    }
                } else {
                    afd.close();
                }
                out.flush();
                return;
            }

            // Fallback for compressed text/html/css/js assets
            InputStream is;
            try {
                is = assets.open(assetPath);
            } catch (IOException e) {
                writeSimple(out, "404 Not Found", "text/plain", "Not Found: " + path);
                return;
            }
            try {
                ByteArrayOutputStream baos = new ByteArrayOutputStream();
                byte[] buf = new byte[32 * 1024];
                int n;
                while ((n = is.read(buf)) >= 0) baos.write(buf, 0, n);
                byte[] data = baos.toByteArray();
                String hdr = "HTTP/1.1 200 OK\r\n"
                        + "Content-Type: " + mime + "\r\n"
                        + "Content-Length: " + data.length + "\r\n"
                        + "Accept-Ranges: bytes\r\n"
                        + "Cache-Control: no-cache\r\n"
                        + "Connection: close\r\n\r\n";
                out.write(hdr.getBytes(StandardCharsets.US_ASCII));
                if (!isHead) out.write(data);
                out.flush();
            } finally {
                closeQuietly(is);
            }
        } catch (IOException ignored) {
            // Client aborted stream (normal during MP3 seek)
        } finally {
            closeQuietly(socket);
        }
    }

    private static void writeSimple(OutputStream out, String status, String mime, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        String hdr = "HTTP/1.1 " + status + "\r\n"
                + "Content-Type: " + mime + "; charset=utf-8\r\n"
                + "Content-Length: " + bytes.length + "\r\n"
                + "Connection: close\r\n\r\n";
        out.write(hdr.getBytes(StandardCharsets.US_ASCII));
        out.write(bytes);
        out.flush();
    }

    private static String guessMime(String path) {
        String low = path.toLowerCase(Locale.US);
        if (low.endsWith(".html")) return "text/html; charset=utf-8";
        if (low.endsWith(".css")) return "text/css; charset=utf-8";
        if (low.endsWith(".js") || low.endsWith(".mjs")) return "application/javascript; charset=utf-8";
        if (low.endsWith(".json")) return "application/json; charset=utf-8";
        if (low.endsWith(".webmanifest")) return "application/manifest+json; charset=utf-8";
        if (low.endsWith(".webp")) return "image/webp";
        if (low.endsWith(".png")) return "image/png";
        if (low.endsWith(".jpg") || low.endsWith(".jpeg")) return "image/jpeg";
        if (low.endsWith(".svg")) return "image/svg+xml";
        if (low.endsWith(".mp3")) return "audio/mpeg";
        if (low.endsWith(".ogg")) return "audio/ogg";
        if (low.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static void closeQuietly(Closeable c) {
        if (c != null) {
            try { c.close(); } catch (IOException ignored) {}
        }
    }
}
