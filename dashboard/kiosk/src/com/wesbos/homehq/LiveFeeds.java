package com.wesbos.homehq;

import android.content.Context;
import android.net.Uri;
import android.util.Log;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.json.JSONObject;

/**
 * Lets the bundled dashboard read a private calendar and photo album without a computer. The page
 * can't fetch these itself: Google and Apple don't allow it from a web page.
 *
 * The links are in files/links.json, which only this app (and root) can read:
 *   {"calendar": "https://calendar.google.com/...ics", "album": "https://www.icloud.com/sharedalbum/#..."}
 * They are never given to the page or logged. Answers only these, for the bundled site only:
 *   /live/status              which links are set
 *   /live/calendar            the calendar file
 *   /live/album               the album's photo list
 *   /live/photo/GUID/CHECKSUM one photo, kept in the cache folder
 */
class LiveFeeds {
  private static final String LINKS = "links.json";
  private static final String FIRST_HOST = "p01-sharedstreams.icloud.com"; // redirects to the right one
  private static final Pattern ALBUM_HOST = Pattern.compile("p\\d+-sharedstreams\\.icloud\\.com");
  private static final Pattern TOKEN = Pattern.compile("[A-Za-z0-9_-]{8,200}");
  private static final Pattern GUID = Pattern.compile("[A-Za-z0-9-]{8,64}");
  private static final Pattern CHECKSUM = Pattern.compile("[A-Za-z0-9]{8,80}");
  private static final int TIMEOUT_MS = 20000, REDIRECT = 330;
  private static final int MAX_BYTES = 25 * 1024 * 1024;
  private static final long MAX_CACHE = 250L * 1024 * 1024;

  private final Context context;
  private volatile String albumHost = FIRST_HOST;

  LiveFeeds(Context context) {
    this.context = context.getApplicationContext();
  }

  /** Runs on a WebView background thread, so it may block. */
  WebResourceResponse answer(Uri u) {
    List<String> path = u.getPathSegments();
    String what = path.size() > 1 ? path.get(1) : "";
    try {
      if (what.equals("status")) {
        JSONObject links = links();
        JSONObject out = new JSONObject();
        out.put("calendar", !links.optString("calendar").isEmpty());
        out.put("album", !links.optString("album").isEmpty());
        return ok("application/json", "no-store", bytes(out.toString()));
      }
      if (what.equals("calendar")) return ok("text/calendar", "no-store", read(get(calendarUrl())));
      if (what.equals("album")) {
        return ok("application/json", "no-store", bytes(album("webstream", "{\"streamCtag\":null}").toString()));
      }
      if (what.equals("photo") && path.size() == 4) return photo(path.get(2), path.get(3));
      return error(404, "Not Found");
    } catch (Exception e) {
      Log.w(MainActivity.TAG, "Live " + what + " failed: " + e.getClass().getSimpleName()); // messages can hold the link
      return error(502, "Unavailable");
    }
  }

  private JSONObject links() throws Exception {
    File f = new File(context.getFilesDir(), LINKS);
    return f.exists() ? new JSONObject(new String(read(new FileInputStream(f)), "UTF-8")) : new JSONObject();
  }

  private String calendarUrl() throws Exception {
    URL u = new URL(links().getString("calendar").trim());
    if (!u.getProtocol().equals("https") || !u.getHost().equals("calendar.google.com") || !u.getPath().endsWith(".ics")) {
      throw new IOException("not a calendar link");
    }
    return u.toString();
  }

  private String token() throws Exception {
    String link = links().getString("album").trim();
    String token = link.substring(link.indexOf('#') + 1).split(";")[0];
    if (!link.startsWith("https://www.icloud.com/") || !TOKEN.matcher(token).matches()) throw new IOException("not an album link");
    return token;
  }

  private JSONObject album(String call, String body) throws Exception {
    String token = token();
    for (int i = 0; i < 3; i++) {
      HttpURLConnection c = (HttpURLConnection) new URL("https://" + albumHost + "/" + token + "/sharedstreams/" + call).openConnection();
      c.setConnectTimeout(TIMEOUT_MS);
      c.setReadTimeout(TIMEOUT_MS);
      c.setDoOutput(true);
      c.setRequestProperty("Content-Type", "text/plain");
      c.getOutputStream().write(bytes(body));
      int code = c.getResponseCode();
      if (code != 200 && code != REDIRECT) throw new IOException("album answered " + code);
      JSONObject data = new JSONObject(new String(read(c.getInputStream()), "UTF-8"));
      if (code == 200) return data;
      String next = data.getString("X-Apple-MMe-Host");
      if (!ALBUM_HOST.matcher(next).matches()) throw new IOException("unexpected album server");
      albumHost = next;
    }
    throw new IOException("album kept redirecting");
  }

  private WebResourceResponse photo(String guid, String checksum) throws Exception {
    if (!GUID.matcher(guid).matches() || !CHECKSUM.matcher(checksum).matches()) return error(404, "Not Found");
    File dir = new File(context.getCacheDir(), "photos"), file = new File(dir, checksum + ".jpg");
    if (!file.exists()) {
      JSONObject item = album("webasseturls", "{\"photoGuids\":[\"" + guid + "\"]}").getJSONObject("items").getJSONObject(checksum);
      URL url = new URL("https://" + item.getString("url_location") + item.getString("url_path"));
      if (!url.getHost().endsWith(".icloud-content.com")) throw new IOException("unexpected photo server");
      byte[] image = read(get(url.toString()));
      dir.mkdirs();
      trim(dir);
      File part = File.createTempFile("photo", ".part", dir);
      try (FileOutputStream out = new FileOutputStream(part)) {
        out.write(image);
      }
      if (!part.renameTo(file)) throw new IOException("could not save photo");
    }
    file.setLastModified(System.currentTimeMillis());
    return ok("image/jpeg", "private, max-age=31536000, immutable", new FileInputStream(file));
  }

  /** Removes the photos shown longest ago once the folder is full. */
  private static synchronized void trim(File dir) {
    File[] files = dir.listFiles();
    if (files == null) return;
    Arrays.sort(files, (a, b) -> Long.compare(b.lastModified(), a.lastModified()));
    long total = 0;
    for (File f : files) {
      total += f.length();
      if (total > MAX_CACHE) f.delete();
    }
  }

  private static InputStream get(String url) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
    c.setConnectTimeout(TIMEOUT_MS);
    c.setReadTimeout(TIMEOUT_MS);
    if (c.getResponseCode() != 200) throw new IOException("answered " + c.getResponseCode());
    return c.getInputStream();
  }

  private static byte[] read(InputStream in) throws IOException {
    try (InputStream s = in) {
      ByteArrayOutputStream out = new ByteArrayOutputStream();
      byte[] buf = new byte[16384];
      for (int n; (n = s.read(buf)) > 0; ) {
        out.write(buf, 0, n);
        if (out.size() > MAX_BYTES) throw new IOException("too big");
      }
      return out.toByteArray();
    }
  }

  private static byte[] bytes(String s) throws IOException {
    return s.getBytes("UTF-8");
  }

  private static WebResourceResponse ok(String type, String cache, byte[] body) {
    return ok(type, cache, new ByteArrayInputStream(body));
  }

  private static WebResourceResponse ok(String type, String cache, InputStream body) {
    Map<String, String> headers = new HashMap<>();
    headers.put("Cache-Control", cache);
    return new WebResourceResponse(type, type.startsWith("image/") ? null : "utf-8", 200, "OK", headers, body);
  }

  private static WebResourceResponse error(int code, String reason) {
    return new WebResourceResponse("text/plain", "utf-8", code, reason, new HashMap<>(), new ByteArrayInputStream(new byte[0]));
  }
}
