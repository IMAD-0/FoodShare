package com.foodshare.repository;

import com.foodshare.entity.User;
import com.foodshare.entity.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    long countByRole(UserRole role);

    long countByIsActiveTrue();

    // -------------------------------------------------------------------
    // Paged, filterable list for the admin panel.
    // When `q` is empty the LIKE predicate is replaced by a no-op.
    // We use `:q = ''` (sentinel) to avoid the NULL/type-inference issue
    // documented in the JDBC fix in setup.md §7.4.
    // -------------------------------------------------------------------
    @Query("""
           SELECT u FROM User u
            WHERE (:q = ''
                   OR LOWER(u.name)  LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%')))
           """)
    Page<User> adminSearchAll(@Param("q") String q, Pageable pageable);

    @Query("""
           SELECT u FROM User u
            WHERE (:q = ''
                   OR LOWER(u.name)  LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (u.role = :role)
           """)
    Page<User> adminSearchByRole(@Param("q") String q, @Param("role") UserRole role, Pageable pageable);
}
