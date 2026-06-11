package com.foodshare.controller;

import com.foodshare.dto.ApiResponse;
import com.foodshare.dto.SurplusDtos.UploadResponse;
import com.foodshare.service.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/uploads")
@RequiredArgsConstructor
public class UploadController {

    private final FileStorageService storage;

    /**
     * POST /api/uploads  (multipart/form-data, field: "file")
     * Returns a public URL the frontend can use in an <img src=…>.
     */
    @PostMapping
    public ResponseEntity<ApiResponse<UploadResponse>> upload(@RequestParam("file") MultipartFile file) {
        FileStorageService.StoredFile stored = storage.save(file);
        return ResponseEntity.ok(ApiResponse.ok(new UploadResponse(stored.url(), stored.filename(), stored.size())));
    }
}
