package com.koupreng.backend.music.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koupreng.backend.shared.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

@Component
public class MusicUrlDownloader {

    private static final Logger log = LoggerFactory.getLogger(MusicUrlDownloader.class);
    static final long MAX_AUDIO_BYTES = 15L * 1024L * 1024L;
    private static final int MAX_REDIRECTS = 5;
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(15);
    private static final Duration READ_TIMEOUT = Duration.ofSeconds(60);

    private static final Set<String> MEDIA_PAGE_HOSTS = Set.of(
            "youtube.com",
            "www.youtube.com",
            "m.youtube.com",
            "music.youtube.com",
            "youtu.be",
            "soundcloud.com",
            "www.soundcloud.com",
            "m.soundcloud.com",
            "tiktok.com",
            "www.tiktok.com",
            "vm.tiktok.com",
            "facebook.com",
            "www.facebook.com",
            "fb.watch",
            "vimeo.com",
            "www.vimeo.com"
    );

    private static final Set<String> DIRECT_AUDIO_CONTENT_TYPES = Set.of(
            "audio/mpeg",
            "audio/mp3",
            "audio/wav",
            "audio/x-wav",
            "audio/ogg",
            "application/ogg"
    );

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String ytDlpCommand;
    private final long downloadTimeoutSeconds;

    @org.springframework.beans.factory.annotation.Autowired
    public MusicUrlDownloader(
            ObjectMapper objectMapper,
            @Value("${app.music.yt-dlp-command:yt-dlp}") String ytDlpCommand,
            @Value("${app.music.download-timeout-seconds:120}") long downloadTimeoutSeconds
    ) {
        this(
                objectMapper,
                HttpClient.newBuilder()
                        .connectTimeout(CONNECT_TIMEOUT)
                        .followRedirects(HttpClient.Redirect.NEVER)
                        .build(),
                ytDlpCommand,
                downloadTimeoutSeconds
        );
    }

    MusicUrlDownloader(
            ObjectMapper objectMapper,
            HttpClient httpClient,
            String ytDlpCommand,
            long downloadTimeoutSeconds
    ) {
        this.objectMapper = objectMapper;
        this.httpClient = httpClient;
        this.ytDlpCommand = ytDlpCommand == null || ytDlpCommand.isBlank() ? "yt-dlp" : ytDlpCommand.trim();
        this.downloadTimeoutSeconds = Math.max(15L, downloadTimeoutSeconds);
    }

    public DownloadedAudio download(String rawUrl) {
        URI validated = validateSafePublicUrl(rawUrl);
        String host = validated.getHost().toLowerCase(Locale.ROOT);
        if (isMediaPageHost(host)) {
            return downloadWithYtDlp(validated);
        }
        return downloadDirectOrFallback(validated);
    }

    public URI validateSafePublicUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Song link URL is required");
        }
        String trimmed = rawUrl.trim();
        if (trimmed.length() > 1000 || trimmed.chars().anyMatch(ch -> ch < 0x20 || ch == 0x7F)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Song link URL is invalid");
        }
        URI uri;
        try {
            uri = URI.create(trimmed);
        } catch (IllegalArgumentException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid http:// or https:// song link");
        }
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!"http".equals(scheme) && !"https".equals(scheme)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only http:// and https:// links are allowed");
        }
        if (uri.getUserInfo() != null && !uri.getUserInfo().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Links containing credentials are not allowed");
        }
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Song link host is missing");
        }
        String lowerHost = host.toLowerCase(Locale.ROOT);
        if ("localhost".equals(lowerHost)
                || lowerHost.endsWith(".localhost")
                || lowerHost.endsWith(".local")
                || lowerHost.endsWith(".internal")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Private or local network links are not allowed");
        }
        verifyHostAddressesPublic(host);
        return uri;
    }

    void verifyHostAddressesPublic(String host) {
        InetAddress[] addresses;
        try {
            addresses = InetAddress.getAllByName(host);
        } catch (UnknownHostException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not resolve host from the provided link");
        }
        if (addresses.length == 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not resolve host from the provided link");
        }
        for (InetAddress address : addresses) {
            if (isNonPublicAddress(address)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Private or local network links are not allowed");
            }
        }
    }

    static boolean isNonPublicAddress(InetAddress address) {
        if (address.isAnyLocalAddress()
                || address.isLoopbackAddress()
                || address.isLinkLocalAddress()
                || address.isSiteLocalAddress()
                || address.isMulticastAddress()) {
            return true;
        }
        byte[] raw = address.getAddress();
        if (address instanceof Inet4Address && raw.length == 4) {
            int b0 = raw[0] & 0xFF;
            int b1 = raw[1] & 0xFF;
            // 0.0.0.0/8, 100.64.0.0/10 (CGNAT), 192.0.0.0/24, 198.18.0.0/15
            if (b0 == 0) return true;
            if (b0 == 100 && (b1 & 0xC0) == 64) return true;
            if (b0 == 198 && (b1 == 18 || b1 == 19)) return true;
        }
        if (address instanceof Inet6Address && raw.length == 16) {
            int first = raw[0] & 0xFF;
            // fc00::/7 Unique Local Addresses
            if ((first & 0xFE) == 0xFC) return true;
        }
        return false;
    }

    private boolean isMediaPageHost(String host) {
        if (MEDIA_PAGE_HOSTS.contains(host)) {
            return true;
        }
        return host.endsWith(".youtube.com") || host.endsWith(".soundcloud.com") || host.endsWith(".tiktok.com");
    }

    private DownloadedAudio downloadDirectOrFallback(URI initialUri) {
        URI current = initialUri;
        for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(current)
                    .timeout(READ_TIMEOUT)
                    .header("User-Agent", "KouprengMusicDownloader/1.0")
                    .header("Accept", "audio/mpeg, audio/ogg, audio/wav, */*;q=0.5")
                    .GET()
                    .build();

            HttpResponse<InputStream> response;
            try {
                response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
            } catch (IOException ex) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not connect to the provided song link");
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Song download was interrupted");
            }

            int status = response.statusCode();
            if (status >= 300 && status < 400) {
                closeQuietly(response.body());
                String location = response.headers().firstValue("Location").orElse(null);
                if (location == null || location.isBlank()) {
                    throw new ApiException(HttpStatus.BAD_GATEWAY, "Redirect target is missing");
                }
                URI next = current.resolve(location.trim());
                current = validateSafePublicUrl(next.toString());
                if (isMediaPageHost(current.getHost().toLowerCase(Locale.ROOT))) {
                    return downloadWithYtDlp(current);
                }
                continue;
            }

            if (status < 200 || status >= 300) {
                closeQuietly(response.body());
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Song link returned HTTP " + status);
            }

            String rawContentType = response.headers().firstValue("Content-Type").orElse("");
            String mediaType = normalizeContentType(rawContentType);
            if (mediaType.startsWith("text/html") || mediaType.startsWith("application/xhtml")) {
                closeQuietly(response.body());
                return downloadWithYtDlp(current);
            }

            long declaredLength = response.headers().firstValueAsLong("Content-Length").orElse(-1L);
            if (declaredLength > MAX_AUDIO_BYTES) {
                closeQuietly(response.body());
                throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "Audio file must be 15MB or smaller");
            }

            byte[] bytes = readBounded(response.body());
            String detectedType = detectAudioContentType(bytes, mediaType, current.getPath());
            String extension = extensionForContentType(detectedType);
            String filename = extractFilenameFromUri(current, extension);
            String title = cleanTitleFromFilename(filename);
            return new DownloadedAudio(bytes, filename, detectedType, title, null, null);
        }
        throw new ApiException(HttpStatus.BAD_GATEWAY, "Too many redirects while downloading song");
    }

    private DownloadedAudio downloadWithYtDlp(URI uri) {
        Path tempDir = null;
        try {
            tempDir = Files.createTempDirectory("koupreng-music-dl-");
            Path outputTemplate = tempDir.resolve("track.%(ext)s");
            List<String> command = List.of(
                    ytDlpCommand,
                    "--no-playlist",
                    "--no-config",
                    "--no-warnings",
                    "-f", "bestaudio/best",
                    "--max-filesize", "25M",
                    "-x",
                    "--audio-format", "mp3",
                    "--audio-quality", "128K",
                    "--print-json",
                    "--no-simulate",
                    "-o", outputTemplate.toString(),
                    "--",
                    uri.toString()
            );

            ProcessBuilder builder = new ProcessBuilder(command);
            builder.directory(tempDir.toFile());
            builder.environment().put("PYTHONIOENCODING", "utf-8");

            Process process;
            try {
                process = builder.start();
            } catch (IOException ex) {
                log.warn("yt-dlp executable '{}' is unavailable: {}", ytDlpCommand, ex.getMessage());
                throw new ApiException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "Link downloader (yt-dlp) is not installed on this server. Paste a direct .mp3/.wav/.ogg link or upload an audio file."
                );
            }

            ByteArrayOutputStream stdoutBuf = new ByteArrayOutputStream();
            ByteArrayOutputStream stderrBuf = new ByteArrayOutputStream();
            Thread outReader = Thread.ofVirtual().start(() -> copyStreamBounded(process.getInputStream(), stdoutBuf, 512 * 1024));
            Thread errReader = Thread.ofVirtual().start(() -> copyStreamBounded(process.getErrorStream(), stderrBuf, 64 * 1024));

            boolean finished = process.waitFor(downloadTimeoutSeconds, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                throw new ApiException(HttpStatus.GATEWAY_TIMEOUT, "Song download timed out. Try a shorter track or direct MP3 link.");
            }
            outReader.join(2000);
            errReader.join(2000);

            int exitCode = process.exitValue();
            if (exitCode != 0) {
                String errText = stderrBuf.toString(StandardCharsets.UTF_8).trim();
                log.warn("yt-dlp failed (exit {}) for {}: {}", exitCode, uri.getHost(), truncate(errText, 300));
                if (errText.toLowerCase(Locale.ROOT).contains("file is larger than max-filesize")) {
                    throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "Audio track exceeds the 15MB limit");
                }
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not download audio from the provided link. Check the link and try again.");
            }

            Path audioFile = findAudioFile(tempDir);
            if (audioFile == null) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "No MP3 audio file was produced from the provided link");
            }
            long size = Files.size(audioFile);
            if (size <= 0) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Downloaded audio file is empty");
            }
            if (size > MAX_AUDIO_BYTES) {
                throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "Audio track exceeds the 15MB limit");
            }

            byte[] bytes = Files.readAllBytes(audioFile);
            String title = null;
            String artist = null;
            String duration = null;

            String stdout = stdoutBuf.toString(StandardCharsets.UTF_8);
            JsonNode meta = parseLastJsonLine(stdout);
            if (meta != null) {
                title = firstNonBlank(meta.path("track").asText(null), meta.path("title").asText(null));
                artist = firstNonBlank(
                        meta.path("artist").asText(null),
                        meta.path("creator").asText(null),
                        meta.path("uploader").asText(null),
                        meta.path("channel").asText(null)
                );
                if (meta.path("duration").isNumber()) {
                    duration = formatDuration(meta.path("duration").asLong());
                }
            }

            String safeFile = (title == null || title.isBlank() ? "downloaded-song" : sanitizeFilenameBase(title)) + ".mp3";
            return new DownloadedAudio(bytes, safeFile, "audio/mpeg", title, artist, duration);
        } catch (ApiException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Song download was interrupted");
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not process downloaded song file");
        } finally {
            deleteDirectoryQuietly(tempDir);
        }
    }

    private byte[] readBounded(InputStream input) {
        try (InputStream in = input; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[16 * 1024];
            long total = 0;
            int read;
            while ((read = in.read(buffer)) != -1) {
                total += read;
                if (total > MAX_AUDIO_BYTES) {
                    throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "Audio file must be 15MB or smaller");
                }
                out.write(buffer, 0, read);
            }
            if (total == 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Downloaded audio file is empty");
            }
            return out.toByteArray();
        } catch (ApiException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Could not read audio data from link");
        }
    }

    private String detectAudioContentType(byte[] bytes, String declaredType, String path) {
        if (bytes.length >= 3 && bytes[0] == 'I' && bytes[1] == 'D' && bytes[2] == '3') {
            return "audio/mpeg";
        }
        if (bytes.length >= 2 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xE0) == 0xE0) {
            return "audio/mpeg";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'A' && bytes[10] == 'V' && bytes[11] == 'E') {
            return "audio/wav";
        }
        if (bytes.length >= 4 && bytes[0] == 'O' && bytes[1] == 'g' && bytes[2] == 'g' && bytes[3] == 'S') {
            return "audio/ogg";
        }
        if (DIRECT_AUDIO_CONTENT_TYPES.contains(declaredType)) {
            if ("audio/mp3".equals(declaredType)) return "audio/mpeg";
            if ("audio/x-wav".equals(declaredType)) return "audio/wav";
            if ("application/ogg".equals(declaredType)) return "audio/ogg";
            return declaredType;
        }
        String lowerPath = path == null ? "" : path.toLowerCase(Locale.ROOT);
        if (lowerPath.endsWith(".mp3")) return "audio/mpeg";
        if (lowerPath.endsWith(".wav")) return "audio/wav";
        if (lowerPath.endsWith(".ogg")) return "audio/ogg";
        throw new ApiException(HttpStatus.BAD_REQUEST, "The link does not point to a supported MP3, WAV, or OGG audio file");
    }

    private static String extensionForContentType(String contentType) {
        return switch (contentType) {
            case "audio/wav" -> ".wav";
            case "audio/ogg" -> ".ogg";
            default -> ".mp3";
        };
    }

    private static String normalizeContentType(String raw) {
        if (raw == null || raw.isBlank()) return "";
        int semi = raw.indexOf(';');
        String base = semi >= 0 ? raw.substring(0, semi) : raw;
        return base.trim().toLowerCase(Locale.ROOT);
    }

    private static String extractFilenameFromUri(URI uri, String extension) {
        String path = uri.getPath();
        if (path != null && !path.isBlank()) {
            int slash = path.lastIndexOf('/');
            String last = slash >= 0 ? path.substring(slash + 1) : path;
            if (!last.isBlank()) {
                try {
                    last = URLDecoder.decode(last, StandardCharsets.UTF_8);
                } catch (IllegalArgumentException ignored) {
                    // keep raw segment
                }
                String base = last.replaceFirst("\\.[^.]+$", "");
                String safe = sanitizeFilenameBase(base);
                if (!safe.isBlank()) {
                    return safe + extension;
                }
            }
        }
        return "downloaded-song" + extension;
    }

    private static String cleanTitleFromFilename(String filename) {
        String base = filename.replaceFirst("\\.[^.]+$", "").replace('_', ' ').replace('-', ' ').trim();
        return base.isBlank() ? "Downloaded Song" : base;
    }

    private static String sanitizeFilenameBase(String raw) {
        String cleaned = raw.replaceAll("[/\\\\:*?\"<>|\\p{Cntrl}]+", " ").trim();
        if (cleaned.length() > 140) {
            cleaned = cleaned.substring(0, 140).trim();
        }
        return cleaned.isBlank() ? "downloaded-song" : cleaned;
    }

    private JsonNode parseLastJsonLine(String stdout) {
        if (stdout == null || stdout.isBlank()) return null;
        String[] lines = stdout.split("\\R");
        for (int i = lines.length - 1; i >= 0; i--) {
            String line = lines[i].trim();
            if (line.startsWith("{") && line.endsWith("}")) {
                try {
                    return objectMapper.readTree(line);
                } catch (IOException ignored) {
                    // continue searching
                }
            }
        }
        return null;
    }

    private Path findAudioFile(Path dir) throws IOException {
        try (Stream<Path> stream = Files.list(dir)) {
            return stream
                    .filter(Files::isRegularFile)
                    .filter(p -> {
                        String name = p.getFileName().toString().toLowerCase(Locale.ROOT);
                        return name.endsWith(".mp3") || name.endsWith(".wav") || name.endsWith(".ogg");
                    })
                    .findFirst()
                    .orElse(null);
        }
    }

    static String formatDuration(long totalSeconds) {
        if (totalSeconds <= 0) return null;
        long mins = totalSeconds / 60;
        long secs = totalSeconds % 60;
        return "%d:%02d".formatted(mins, secs);
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return null;
    }

    private static void copyStreamBounded(InputStream in, ByteArrayOutputStream out, int limit) {
        try (InputStream stream = in) {
            byte[] buf = new byte[4096];
            int total = 0;
            int read;
            while ((read = stream.read(buf)) != -1) {
                int remaining = limit - total;
                if (remaining > 0) {
                    int toWrite = Math.min(read, remaining);
                    out.write(buf, 0, toWrite);
                    total += toWrite;
                }
            }
        } catch (IOException ignored) {
            // process ended
        }
    }

    private static void closeQuietly(InputStream in) {
        if (in != null) {
            try {
                in.close();
            } catch (IOException ignored) {
                // ignore
            }
        }
    }

    private static void deleteDirectoryQuietly(Path dir) {
        if (dir == null || !Files.exists(dir)) return;
        try (Stream<Path> walk = Files.walk(dir)) {
            walk.sorted(Comparator.reverseOrder()).forEach(path -> {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                    // ignore
                }
            });
        } catch (IOException ignored) {
            // ignore
        }
    }

    private static String truncate(String value, int max) {
        if (value == null || value.length() <= max) return value;
        return value.substring(0, max) + "...";
    }

    public record DownloadedAudio(
            byte[] bytes,
            String filename,
            String contentType,
            String detectedTitle,
            String detectedArtist,
            String detectedDuration
    ) { }
}
