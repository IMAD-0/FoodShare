package com.foodshare.dto;

import com.foodshare.entity.Category;
import com.foodshare.entity.Surplus;
import com.foodshare.entity.SurplusStatus;
import com.foodshare.entity.User;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * All surplus-related DTOs.
 */
public class SurplusDtos {

    // --------- Requests ---------

    /**
     * Body for POST /api/surplus and PUT /api/surplus/{id}.
     * The donor is taken from the JWT, NOT the request body.
     */
    public record SurplusRequest(
            @NotBlank @Size(max = 200)   String title,
            @Size(max = 2000)            String description,
            @Size(max = 500)             String photoUrl,
            @NotBlank @Size(max = 80)    String quantity,
            @Size(max = 80)              String conservationDuration,
            @NotNull @Future             LocalDateTime expirationDateTime,
            @NotBlank @Size(max = 255)   String pickupAddress,
            @NotNull @DecimalMin("-90")  @DecimalMax("90")  Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
            @Size(max = 1000)            String instructions,
            @NotNull                     Long categoryId,
            /** Optional: if true, publish immediately instead of saving as draft */
            Boolean publish
    ) {}

    // --------- Responses ---------

    public record DonorSummary(
            Long id,
            String name,
            String avatarUrl,
            BigDecimal trustScore
    ) {
        public static DonorSummary from(User u) {
            return new DonorSummary(u.getId(), u.getName(), u.getAvatarUrl(), u.getTrustScore());
        }
    }

    public record SurplusResponse(
            Long id,
            String title,
            String description,
            String photoUrl,
            String quantity,
            String conservationDuration,
            LocalDateTime expirationDateTime,
            String pickupAddress,
            Double latitude,
            Double longitude,
            String instructions,
            SurplusStatus status,
            Long categoryId,
            String categoryName,
            String categoryIcon,
            DonorSummary donor,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        public static SurplusResponse from(Surplus s) {
            Category c = s.getCategory();
            return new SurplusResponse(
                    s.getId(),
                    s.getTitle(),
                    s.getDescription(),
                    s.getPhotoUrl(),
                    s.getQuantity(),
                    s.getConservationDuration(),
                    s.getExpirationDateTime(),
                    s.getPickupAddress(),
                    s.getLatitude(),
                    s.getLongitude(),
                    s.getInstructions(),
                    s.getStatus(),
                    c != null ? c.getId()       : null,
                    c != null ? c.getName()     : null,
                    c != null ? c.getIcon()     : null,
                    DonorSummary.from(s.getDonor()),
                    s.getCreatedAt(),
                    s.getUpdatedAt()
            );
        }
    }

    public record UploadResponse(
            String url,
            String filename,
            long size
    ) {}
}
