package com.foodshare.dto;

import com.foodshare.entity.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

/**
 * DTOs for the admin panel (UC-25, UC-26, UC-27, UC-28, UC-29).
 */
public class AdminDtos {

    // ---------- Users ----------

    public record UserAdminDto(
            Long id,
            String name,
            String email,
            String phone,
            String avatarUrl,
            Boolean isActive,
            UserRole role,
            BigDecimal trustScore,
            LocalDateTime createdAt
    ) {
        public static UserAdminDto from(User u) {
            return new UserAdminDto(
                    u.getId(),
                    u.getName(),
                    u.getEmail(),
                    u.getPhone(),
                    u.getAvatarUrl(),
                    u.getIsActive(),
                    u.getRole(),
                    u.getTrustScore(),
                    u.getCreatedAt()
            );
        }
    }

    // ---------- Reports ----------

    public record ReporterSummary(Long id, String name, String email) {
        public static ReporterSummary from(User u) {
            return new ReporterSummary(u.getId(), u.getName(), u.getEmail());
        }
    }

    public record ReportResponse(
            Long id,
            ReporterSummary reporter,
            Long surplusId,
            String surplusTitle,
            String reason,
            String description,
            ReportStatus status,
            String resolvedByName,
            LocalDateTime resolvedAt,
            LocalDateTime createdAt
    ) {
        public static ReportResponse from(Report r) {
            return new ReportResponse(
                    r.getId(),
                    ReporterSummary.from(r.getReporter()),
                    r.getSurplus() != null ? r.getSurplus().getId() : null,
                    r.getSurplus() != null ? r.getSurplus().getTitle() : null,
                    r.getReason(),
                    r.getDescription(),
                    r.getStatus(),
                    r.getResolvedBy() != null ? r.getResolvedBy().getName() : null,
                    r.getResolvedAt(),
                    r.getCreatedAt()
            );
        }
    }

    public record CreateReportRequest(
            Long surplusId,         // optional — user-only reports allowed too
            @NotBlank @Size(max = 80) String reason,
            @Size(max = 1000) String description
    ) {}

    public record UpdateReportStatusRequest(@NotBlank String status) {}

    public record ModerateSurplusRequest(@NotBlank String status) {}

    // ---------- Stats ----------

    /**
     * Single payload that powers the admin dashboard.
     * Counts are grouped by status so the UI can render "X available / Y reserved / …".
     */
    public record PlatformStats(
            long totalUsers,
            long activeUsers,
            long adminUsers,
            Map<String, Long> surplusByStatus,
            Map<String, Long> reservationsByStatus,
            long totalSurplus,
            long totalReservations,
            long completedTransactions,
            long openReports,
            LocalDateTime generatedAt
    ) {}
}
