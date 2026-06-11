package com.foodshare.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

/**
 * Very small file storage: writes uploaded files to ${UPLOAD_DIR:./uploads}
 * and returns a public URL the frontend can use in an <img>.
 *
 * The served path is /uploads/<filename> (see WebConfig → addResourceHandlers).
 */
@Service
public class FileStorageService {

    private final Path root;
    private final String publicPrefix;

    public FileStorageService(
            @Value("${app.upload.dir:./uploads}") String uploadDir,
            @Value("${app.upload.public-prefix:/uploads/}") String publicPrefix
    ) throws IOException {
        this.root = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.publicPrefix = publicPrefix.endsWith("/") ? publicPrefix : publicPrefix + "/";
        Files.createDirectories(this.root);
    }

    public StoredFile save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }
        String original = file.getOriginalFilename();
        String ext = "";
        if (original != null && original.contains(".")) {
            ext = original.substring(original.lastIndexOf('.')).toLowerCase();
        }
        if (!ext.matches("\\.(jpg|jpeg|png|webp|gif)")) {
            throw new IllegalArgumentException("Only JPG, PNG, WEBP and GIF are allowed");
        }
        String filename = UUID.randomUUID() + ext;
        try {
            Path target = root.resolve(filename);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return new StoredFile(publicPrefix + filename, filename, file.getSize());
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file: " + e.getMessage(), e);
        }
    }

    public record StoredFile(String url, String filename, long size) {}
}
