package com.foodshare.controller;

import com.foodshare.dto.ApiResponse;
import com.foodshare.dto.SurplusDtos.*;
import com.foodshare.service.SurplusService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Surplus CRUD + discovery endpoints.
 *
 *  GET    /api/surplus                       public, list AVAILABLE
 *         ?categoryId=&q=&lat=&lng=&radius=&expiresWithin=
 *  GET    /api/surplus/recent                public, last 10 AVAILABLE
 *  GET    /api/surplus/mine                  (auth) current donor's list
 *  GET    /api/surplus/{id}                  public, by id
 *  POST   /api/surplus                       (auth) create
 *  PUT    /api/surplus/{id}                  (auth) update — owner only
 *  PUT    /api/surplus/{id}/publish          (auth) DRAFT → AVAILABLE
 *  DELETE /api/surplus/{id}                  (auth) delete — owner only
 */
@RestController
@RequestMapping("/api/surplus")
@RequiredArgsConstructor
public class SurplusController {

    private final SurplusService surplusService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<SurplusResponse>>> list(
            @RequestParam(required = false, defaultValue = "0") Long categoryId,
            @RequestParam(required = false, defaultValue = "") String q,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false, defaultValue = "0") Double radius,
            @RequestParam(name = "expiresWithin", required = false) Integer expiresWithinHours
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                surplusService.listPublic(categoryId, q, lat, lng, radius, expiresWithinHours)
        ));
    }

    @GetMapping("/recent")
    public ResponseEntity<ApiResponse<List<SurplusResponse>>> recent() {
        return ResponseEntity.ok(ApiResponse.ok(surplusService.recentPublic()));
    }

    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<List<SurplusResponse>>> mine(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(ApiResponse.ok(surplusService.listMine(Long.valueOf(userId))));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SurplusResponse>> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(surplusService.getById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SurplusResponse>> create(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody SurplusRequest req
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Surplus created", surplusService.create(Long.valueOf(userId), req)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<SurplusResponse>> update(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id,
            @Valid @RequestBody SurplusRequest req
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Surplus updated", surplusService.update(Long.valueOf(userId), id, req)));
    }

    @PutMapping("/{id}/publish")
    public ResponseEntity<ApiResponse<SurplusResponse>> publish(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Surplus published", surplusService.publish(Long.valueOf(userId), id)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id
    ) {
        surplusService.delete(Long.valueOf(userId), id);
        return ResponseEntity.ok(ApiResponse.ok("Surplus deleted", null));
    }
}
