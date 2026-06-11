package com.foodshare.repository;

import com.foodshare.entity.Reservation;
import com.foodshare.entity.ReservationStatus;
import com.foodshare.entity.Surplus;
import com.foodshare.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    long countByStatus(ReservationStatus status);

    // Reservations I made (as beneficiary)
    List<Reservation> findByBeneficiaryOrderByCreatedAtDesc(User beneficiary);

    // Reservations I received (as donor)
    List<Reservation> findByDonorOrderByCreatedAtDesc(User donor);

    // Active reservation for a given surplus (PENDING / ACCEPTED / WAITING_PICKUP)
    Optional<Reservation> findFirstBySurplusAndStatusIn(Surplus surplus, List<ReservationStatus> statuses);
}
