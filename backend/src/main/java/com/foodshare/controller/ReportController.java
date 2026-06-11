package com.foodshare.controller;

import com.foodshare.dto.AdminDtos.*;
import com.foodshare.dto.ApiResponse;
import com.foodshare.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * Public user-facing report endpoints (UC-19).
 * Admin-side review endpoints live in {@link AdminController}.
 *
 *  POST /api/reports  (auth) file a new report
 */
@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @PostMapping
    public ResponseEntity<ApiResponse<ReportResponse>> create(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody CreateReportRequest body
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Report submitted, thank you",
                reportService.create(Long.valueOf(userId), body)
        ));
    }
}
