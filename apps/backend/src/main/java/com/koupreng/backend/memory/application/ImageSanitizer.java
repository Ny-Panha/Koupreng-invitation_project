package com.koupreng.backend.memory.application;

import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.shared.security.FileUploadValidator;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;

/** Validates uploaded memory photos and strips EXIF/XMP/GPS metadata before storage. */
@Component
public class ImageSanitizer {

    private static final long MAX_BYTES = 5L * 1024L * 1024L;
    private static final int MAX_DIMENSION = 2400;
    private static final Set<String> ALLOWED_MIME = Set.of("image/jpeg", "image/png", "image/webp");

    private final FileUploadValidator fileUploadValidator;

    public ImageSanitizer(FileUploadValidator fileUploadValidator) {
        this.fileUploadValidator = fileUploadValidator;
    }

    public SanitizedImage sanitize(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Image file is required");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "Memory photo must be 5 MB or smaller");
        }
        fileUploadValidator.validateMedia(file);

        String mimeType = file.getContentType() == null ? "" : file.getContentType().trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_MIME.contains(mimeType)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only JPEG, PNG, and WebP images are supported");
        }

        byte[] raw;
        try {
            raw = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded image could not be read");
        }

        if ("image/webp".equals(mimeType)) {
            byte[] stripped = stripWebpMetadata(raw);
            return new SanitizedImage(
                    new ByteArrayMultipartFile("file", safeName(file.getOriginalFilename(), ".webp"), "image/webp", stripped),
                    "image/webp",
                    null,
                    null
            );
        }

        try {
            BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(raw));
            if (decoded == null || decoded.getWidth() <= 0 || decoded.getHeight() <= 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded file is not a valid image");
            }
            if (decoded.getWidth() > 10000 || decoded.getHeight() > 10000) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Image dimensions exceed maximum allowed size");
            }

            BufferedImage scaled = scaleDownIfNeeded(decoded);
            String format = "image/png".equals(mimeType) ? "png" : "jpg";
            BufferedImage clean = new BufferedImage(
                    scaled.getWidth(),
                    scaled.getHeight(),
                    "png".equals(format) ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB
            );
            Graphics2D g = clean.createGraphics();
            if ("jpg".equals(format)) {
                g.setColor(Color.WHITE);
                g.fillRect(0, 0, clean.getWidth(), clean.getHeight());
            }
            g.drawImage(scaled, 0, 0, null);
            g.dispose();

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            if (!ImageIO.write(clean, format, out)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Image could not be processed");
            }
            byte[] cleanBytes = out.toByteArray();
            String ext = "." + format;
            return new SanitizedImage(
                    new ByteArrayMultipartFile("file", safeName(file.getOriginalFilename(), ext), mimeType, cleanBytes),
                    mimeType,
                    clean.getWidth(),
                    clean.getHeight()
            );
        } catch (ApiException apiEx) {
            throw apiEx;
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded image could not be decoded");
        }
    }

    private BufferedImage scaleDownIfNeeded(BufferedImage src) {
        int w = src.getWidth();
        int h = src.getHeight();
        if (w <= MAX_DIMENSION && h <= MAX_DIMENSION) {
            return src;
        }
        double ratio = Math.min((double) MAX_DIMENSION / w, (double) MAX_DIMENSION / h);
        int targetW = Math.max(1, (int) Math.round(w * ratio));
        int targetH = Math.max(1, (int) Math.round(h * ratio));
        BufferedImage resized = new BufferedImage(targetW, targetH,
                src.getColorModel().hasAlpha() ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
        Graphics2D g = resized.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(src, 0, 0, targetW, targetH, null);
        g.dispose();
        return resized;
    }

    /** Strips EXIF and XMP metadata chunks from a RIFF WebP container safely. */
    private byte[] stripWebpMetadata(byte[] raw) {
        if (raw.length < 12
                || !matchesAscii(raw, 0, "RIFF")
                || !matchesAscii(raw, 8, "WEBP")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid WebP image");
        }
        ByteArrayOutputStream chunks = new ByteArrayOutputStream();
        int offset = 12;
        while (offset + 8 <= raw.length) {
            String fourCc = new String(raw, offset, 4, StandardCharsets.US_ASCII);
            int size = (raw[offset + 4] & 0xFF)
                    | ((raw[offset + 5] & 0xFF) << 8)
                    | ((raw[offset + 6] & 0xFF) << 16)
                    | ((raw[offset + 7] & 0xFF) << 24);
            if (size < 0 || offset + 8L + size > raw.length) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Corrupt WebP image");
            }
            int padded = size + (size & 1);
            if (!"EXIF".equals(fourCc) && !"XMP ".equals(fourCc)) {
                chunks.write(raw, offset, Math.min(raw.length - offset, 8 + padded));
            }
            offset += 8 + padded;
        }
        byte[] body = chunks.toByteArray();
        int riffSize = 4 + body.length;
        ByteArrayOutputStream result = new ByteArrayOutputStream(12 + body.length);
        result.writeBytes("RIFF".getBytes(StandardCharsets.US_ASCII));
        result.write(riffSize & 0xFF);
        result.write((riffSize >> 8) & 0xFF);
        result.write((riffSize >> 16) & 0xFF);
        result.write((riffSize >> 24) & 0xFF);
        result.writeBytes("WEBP".getBytes(StandardCharsets.US_ASCII));
        result.writeBytes(body);
        return result.toByteArray();
    }

    private boolean matchesAscii(byte[] data, int offset, String expected) {
        if (offset + expected.length() > data.length) return false;
        for (int i = 0; i < expected.length(); i++) {
            if (data[offset + i] != (byte) expected.charAt(i)) return false;
        }
        return true;
    }

    private String safeName(String original, String ext) {
        String base = original == null ? "memory" : original.replaceAll("[^a-zA-Z0-9._-]", "_");
        int dot = base.lastIndexOf('.');
        String stem = dot > 0 ? base.substring(0, dot) : base;
        if (stem.isBlank()) stem = "memory";
        if (stem.length() > 60) stem = stem.substring(0, 60);
        return stem + ext;
    }

    public record SanitizedImage(MultipartFile file, String mimeType, Integer width, Integer height) {}

    private static final class ByteArrayMultipartFile implements MultipartFile {
        private final String name;
        private final String originalFilename;
        private final String contentType;
        private final byte[] bytes;

        private ByteArrayMultipartFile(String name, String originalFilename, String contentType, byte[] bytes) {
            this.name = name;
            this.originalFilename = originalFilename;
            this.contentType = contentType;
            this.bytes = bytes;
        }

        @Override public String getName() { return name; }
        @Override public String getOriginalFilename() { return originalFilename; }
        @Override public String getContentType() { return contentType; }
        @Override public boolean isEmpty() { return bytes.length == 0; }
        @Override public long getSize() { return bytes.length; }
        @Override public byte[] getBytes() { return bytes; }
        @Override public InputStream getInputStream() { return new ByteArrayInputStream(bytes); }
        @Override public void transferTo(File dest) throws IOException {
            try (FileOutputStream out = new FileOutputStream(dest)) {
                out.write(bytes);
            }
        }
    }
}

