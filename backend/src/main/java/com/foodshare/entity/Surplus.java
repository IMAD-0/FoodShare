package com.foodshare.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Surplus food item posted by a donor.
 * Mirrors the `surplus` table in V2__surplus.sql.
 */
@Entity
@Table(name = "surplus")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Surplus {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 2000)
    private String description;

    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    @Column(nullable = false, length = 80)
    private String quantity;     // e.g. "5 kg", "20 loaves"

    @Column(name = "conservation_duration", length = 80)
    private String conservationDuration; // e.g. "3 days", "1 week"

    @Column(name = "expiration_datetime", nullable = false)
    private LocalDateTime expirationDateTime;

    @Column(name = "pickup_address", nullable = false, length = 255)
    private String pickupAddress;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    @Column(length = 1000)
    private String instructions;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private SurplusStatus status = SurplusStatus.DRAFT;

    // -------- Relationships --------

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donor_id", nullable = false)
    private User donor;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    // -------- Timestamps --------

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
