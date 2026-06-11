package com.foodshare.dto;

import com.foodshare.entity.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * All authentication-related DTOs grouped in a single file for easy reading.
 * Each DTO maps 1:1 to a TypeScript interface in `frontend/src/types/index.ts`.
 */
public class AuthDtos {

    // ---------- Requests ----------
    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @Size(max = 40) String phone,
            @Size(max = 255) String address
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    // ---------- Responses ----------
    public record UserDto(
            Long id,
            String name,
            String email,
            String phone,
            String avatarUrl,
            String address,
            Double latitude,
            Double longitude,
            BigDecimal trustScore,
            Boolean isActive,
            UserRole role,
            LocalDateTime createdAt
    ) {
        public static UserDto from(com.foodshare.entity.User u) {
            return new UserDto(
                    u.getId(),
                    u.getName(),
                    u.getEmail(),
                    u.getPhone(),
                    u.getAvatarUrl(),
                    u.getAddress(),
                    u.getLatitude(),
                    u.getLongitude(),
                    u.getTrustScore(),
                    u.getIsActive(),
                    u.getRole(),
                    u.getCreatedAt()
            );
        }
    }

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            String tokenType,
            long expiresIn,
            UserDto user
    ) {}
}
