package com.foodshare.service;

import com.foodshare.dto.SurplusDtos.*;
import com.foodshare.entity.Category;
import com.foodshare.entity.Surplus;
import com.foodshare.entity.SurplusStatus;
import com.foodshare.entity.User;
import com.foodshare.repository.CategoryRepository;
import com.foodshare.repository.SurplusRepository;
import com.foodshare.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SurplusService {

    private final SurplusRepository surplusRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    // --------------- Queries ---------------

    /**
     * Public listing of AVAILABLE surplus, with optional filters.
     *
     * @param categoryId        filter by category, or 0 for "all"
     * @param q                 text search on title, or "" for none
     * @param userLat           user's latitude (0 = ignore location)
     * @param userLng           user's longitude (0 = ignore location)
     * @param maxDistanceKm     max distance in km (0 = no limit)
     * @param expiresWithinHours filter "expiring within X hours" (null = no filter)
     */
    @Transactional(readOnly = true)
    public List<SurplusResponse> listPublic(Long categoryId,
                                            String q,
                                            Double userLat,
                                            Double userLng,
                                            Double maxDistanceKm,
                                            Integer expiresWithinHours) {
        String safeQ = q == null ? "" : q.trim();
        long safeCat = categoryId == null ? 0L : categoryId;

        // --- FIX APPLIED HERE ---
        // Instead of passing null (which causes the PostgreSQL bytea error),
        // we pass a far-future sentinel date. Since no food item will expire
        // in the year 9999, "expiration_datetime <= 9999-12-31" is always true,
        // effectively disabling the filter just like "IS NULL" would.
        LocalDateTime expiresBefore = expiresWithinHours == null
                ? LocalDateTime.of(9999, 12, 31, 23, 59, 59)
                : LocalDateTime.now().plusHours(expiresWithinHours);

        // Use the location-aware native query only when all geo params are present.
        boolean hasLocation = userLat != null && userLng != null && maxDistanceKm != null
                && !(userLat == 0 && userLng == 0);

        List<Surplus> rows = hasLocation
                ? surplusRepository.searchNearby(userLat, userLng, maxDistanceKm, safeCat, safeQ)
                : surplusRepository.search(SurplusStatus.AVAILABLE, safeCat, safeQ, expiresBefore);

        return rows.stream().map(SurplusResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<SurplusResponse> recentPublic() {
        return surplusRepository.findTop10ByStatusOrderByCreatedAtDesc(SurplusStatus.AVAILABLE)
                .stream()
                .map(SurplusResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SurplusResponse getById(Long id) {
        return SurplusResponse.from(getOrThrow(id));
    }

    @Transactional(readOnly = true)
    public List<SurplusResponse> listMine(Long userId) {
        User user = getUserOrThrow(userId);
        return surplusRepository.findByDonorOrderByCreatedAtDesc(user)
                .stream()
                .map(SurplusResponse::from)
                .toList();
    }

    // --------------- Mutations ---------------

    @Transactional
    public SurplusResponse create(Long userId, SurplusRequest req) {
        User donor = getUserOrThrow(userId);
        Category category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown category"));

        SurplusStatus initial = Boolean.TRUE.equals(req.publish())
                ? SurplusStatus.AVAILABLE
                : SurplusStatus.DRAFT;

        Surplus s = Surplus.builder()
                .title(req.title())
                .description(req.description())
                .photoUrl(req.photoUrl())
                .quantity(req.quantity())
                .conservationDuration(req.conservationDuration())
                .expirationDateTime(req.expirationDateTime())
                .pickupAddress(req.pickupAddress())
                .latitude(req.latitude())
                .longitude(req.longitude())
                .instructions(req.instructions())
                .status(initial)
                .donor(donor)
                .category(category)
                .build();

        return SurplusResponse.from(surplusRepository.save(s));
    }

    @Transactional
    public SurplusResponse update(Long userId, Long id, SurplusRequest req) {
        Surplus s = getOrThrow(id);
        ensureOwner(s, userId);
        ensureMutable(s);

        Category category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown category"));

        s.setTitle(req.title());
        s.setDescription(req.description());
        s.setPhotoUrl(req.photoUrl());
        s.setQuantity(req.quantity());
        s.setConservationDuration(req.conservationDuration());
        s.setExpirationDateTime(req.expirationDateTime());
        s.setPickupAddress(req.pickupAddress());
        s.setLatitude(req.latitude());
        s.setLongitude(req.longitude());
        s.setInstructions(req.instructions());
        s.setCategory(category);

        return SurplusResponse.from(surplusRepository.save(s));
    }

    @Transactional
    public SurplusResponse publish(Long userId, Long id) {
        Surplus s = getOrThrow(id);
        ensureOwner(s, userId);
        if (s.getStatus() != SurplusStatus.DRAFT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only DRAFT surplus can be published");
        }
        s.setStatus(SurplusStatus.AVAILABLE);
        return SurplusResponse.from(surplusRepository.save(s));
    }

    @Transactional
    public void delete(Long userId, Long id) {
        Surplus s = getOrThrow(id);
        ensureOwner(s, userId);
        if (s.getStatus() == SurplusStatus.RESERVED || s.getStatus() == SurplusStatus.WAITING_PICKUP) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete surplus with an active reservation");
        }
        surplusRepository.delete(s);
    }

    // --------------- Helpers ---------------

    private Surplus getOrThrow(Long id) {
        return surplusRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Surplus not found"));
    }

    private User getUserOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private void ensureOwner(Surplus s, Long userId) {
        if (!s.getDonor().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not the owner of this surplus");
        }
    }

    private void ensureMutable(Surplus s) {
        if (s.getStatus() == SurplusStatus.PICKED_UP
                || s.getStatus() == SurplusStatus.EXPIRED
                || s.getStatus() == SurplusStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Surplus in status " + s.getStatus() + " cannot be edited");
        }
    }
}
