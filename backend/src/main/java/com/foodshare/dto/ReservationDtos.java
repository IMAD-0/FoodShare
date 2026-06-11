package com.foodshare.dto;

import com.foodshare.entity.Category;
import com.foodshare.entity.Reservation;
import com.foodshare.entity.ReservationStatus;
import com.foodshare.entity.Surplus;
import com.foodshare.entity.SurplusStatus;
import com.foodshare.entity.User;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * All reservation-related DTOs.
 */
public class ReservationDtos {

    // ----- Requests -----

    public record CreateReservationRequest(
            @Size(max = 500) String message
    ) {}

    // ----- Responses -----

    public record UserSummary(Long id, String name, String avatarUrl, BigDecimal trustScore) {
        public static UserSummary from(User u) {
            return new UserSummary(u.getId(), u.getName(), u.getAvatarUrl(), u.getTrustScore());
        }
    }

    public record SurplusSummary(
            Long id,
            String title,
            String photoUrl,
            String quantity,
            SurplusStatus status,
            Long categoryId,
            String categoryName,
            String pickupAddress,
            LocalDateTime expirationDateTime
    ) {
        public static SurplusSummary from(Surplus s) {
            Category c = s.getCategory();
            return new SurplusSummary(
                    s.getId(),
                    s.getTitle(),
                    s.getPhotoUrl(),
                    s.getQuantity(),
                    s.getStatus(),
                    c != null ? c.getId()   : null,
                    c != null ? c.getName() : null,
                    s.getPickupAddress(),
                    s.getExpirationDateTime()
            );
        }
    }

    public record ReservationResponse(
            Long id,
            ReservationStatus status,
            String message,
            SurplusSummary surplus,
            UserSummary beneficiary,
            UserSummary donor,
            LocalDateTime pickupScheduledAt,
            LocalDateTime pickupConfirmedAt,
            LocalDateTime completedAt,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        public static ReservationResponse from(Reservation r) {
            return new ReservationResponse(
                    r.getId(),
                    r.getStatus(),
                    r.getMessage(),
                    SurplusSummary.from(r.getSurplus()),
                    UserSummary.from(r.getBeneficiary()),
                    UserSummary.from(r.getDonor()),
                    r.getPickupScheduledAt(),
                    r.getPickupConfirmedAt(),
                    r.getCompletedAt(),
                    r.getCreatedAt(),
                    r.getUpdatedAt()
            );
        }
    }
}
