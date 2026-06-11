package com.foodshare.repository;

import com.foodshare.entity.Surplus;
import com.foodshare.entity.SurplusStatus;
import com.foodshare.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface SurplusRepository extends JpaRepository<Surplus, Long> {

    long countByStatus(SurplusStatus status);

    // Donor's own surplus (any status)
    List<Surplus> findByDonorOrderByCreatedAtDesc(User donor);

    // Public listing — only AVAILABLE
    List<Surplus> findByStatusOrderByCreatedAtDesc(SurplusStatus status);

    // Recent public surplus (for the home page)
    List<Surplus> findTop10ByStatusOrderByCreatedAtDesc(SurplusStatus status);

    // -------------------------------------------------------------------
    // Filtered search (no location).
    //
    // IMPORTANT: we use SENTINEL values (0L, "") instead of NULL for the
    // optional parameters. The reason is that PostgreSQL's prepared
    // statements cannot infer the type of a NULL parameter, so the query
    // "(:q IS NULL OR ...)" ends up comparing `text ~~ bytea` and fails.
    // Using `(:q = '' OR ...)` keeps the type as VARCHAR and works in
    // both H2 and PostgreSQL.
    // -------------------------------------------------------------------
    @Query("""
           SELECT s FROM Surplus s
            WHERE s.status = :status
              AND (:categoryId = 0L OR s.category.id = :categoryId)
              AND (:q = '' OR LOWER(s.title) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (s.expirationDateTime <= :expiresBefore)
            ORDER BY s.createdAt DESC
           """)
    List<Surplus> search(@Param("status") SurplusStatus status,
                         @Param("categoryId") Long categoryId,
                         @Param("q") String q,
                         @Param("expiresBefore") LocalDateTime expiresBefore);

    // -------------------------------------------------------------------
    // Location-aware search. Uses a native query because the haversine
    // formula relies on trig functions that are not portable in JPQL.
    //
    // Sentinel:  userLat = 0 AND userLng = 0 means "no location filter".
    // That combination is unrealistic for a real pickup address (it would
    // point to the Atlantic ocean), so it's safe to use as a sentinel.
    //
    // The formula returns the distance in kilometers between the user and
    // each surplus, and we keep only items within :maxDistanceKm.
    // -------------------------------------------------------------------
    @Query(value = """
           SELECT * FROM surplus s
            WHERE s.status = 'AVAILABLE'
              AND s.expiration_datetime > CURRENT_TIMESTAMP
              AND (:categoryId = 0 OR s.category_id = :categoryId)
              AND (:q = '' OR LOWER(s.title) LIKE LOWER('%' || :q || '%'))
              AND (:maxDistanceKm = 0
                   OR 6371 * acos(
                        cos(radians(:userLat)) * cos(radians(s.latitude)) *
                        cos(radians(s.longitude) - radians(:userLng)) +
                        sin(radians(:userLat)) * sin(radians(s.latitude))
                      ) <= :maxDistanceKm)
            ORDER BY s.created_at DESC
           """, nativeQuery = true)
    List<Surplus> searchNearby(@Param("userLat") double userLat,
                               @Param("userLng") double userLng,
                               @Param("maxDistanceKm") double maxDistanceKm,
                               @Param("categoryId") Long categoryId,
                               @Param("q") String q);
}
