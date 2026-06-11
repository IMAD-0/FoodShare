package com.foodshare.controller;

import com.foodshare.dto.AdminDtos.*;
import com.foodshare.dto.ApiResponse;
import com.foodshare.service.AdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Admin REST endpoints. Every method requires `ROLE_ADMIN` (UC-25/26/27/28/29).
 *
 *  GET   /api/admin/stats                       platform statistics
 *  GET   /api/admin/users?q=&role=&page=&size= paged user list
 *  PUT   /api/admin/users/{id}/toggle-status    ban / unban
 *  GET   /api/admin/reports                     all reports (newest first)
 *  PUT   /api/admin/reports/{id}/status         change a report's status
 *  PUT   /api/admin/surplus/{id}/status         change a surplus' status (moderation)
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<PlatformStats>> stats() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getStats()));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<UserAdminDto>>> users(
            @RequestParam(required = false, defaultValue = "") String q,
            @RequestParam(required = false, defaultValue = "") String role,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.listUsers(q, role, page, size)));
    }

    //@PutMapping("/users/{id}/toggle-status")
    //public ResponseEntity<ApiResponse<UserAdminDto>> toggleUser(@PathVariable Long id) {
        // We never call the service with the admin id from the request — the
        // service is hard-wired to refuse self-toggling. The admin id here is
        // informational; adminService.toggleUserStatus uses it only for the
        // self-toggle guard.
   //     return ResponseEntity.ok(ApiResponse.ok("User status updated", adminService.toggleUserStatus(0L, id)));
    //}

    @PutMapping("/users/{id}/toggle-status")
    public ResponseEntity<ApiResponse<UserAdminDto>> toggleUser(
            @AuthenticationPrincipal String adminId,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok("User status updated",
                adminService.toggleUserStatus(Long.valueOf(adminId), id)));
    }

    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<List<ReportResponse>>> reports() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.listReports()));
    }

    @PutMapping("/reports/{id}/status")
    public ResponseEntity<ApiResponse<ReportResponse>> updateReport(
            @AuthenticationPrincipal String adminId,
            @PathVariable Long id,
            @Valid @RequestBody UpdateReportStatusRequest body
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Report status updated",
                adminService.updateReportStatus(Long.valueOf(adminId), id, body.status())
        ));
    }

    @PutMapping("/surplus/{id}/status")
    public ResponseEntity<ApiResponse<Object>> moderateSurplus(
            @PathVariable Long id,
            @Valid @RequestBody ModerateSurplusRequest body
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Surplus status updated",
                adminService.moderateSurplus(id, body.status())
        ));
    }
}
