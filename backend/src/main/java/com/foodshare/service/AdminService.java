package com.foodshare.service;

import com.foodshare.dto.AdminDtos.*;
import com.foodshare.entity.*;
import com.foodshare.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Implements UC-25 (manage users), UC-26 (moderate surplus),
 * UC-27 (review reports), UC-28 (view stats), UC-29 (ban/unban).
 */
@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final SurplusRepository surplusRepository;
    private final ReservationRepository reservationRepository;
    private final ReportRepository reportRepository;

    // --------------- Users (UC-25, UC-29) ---------------

    @Transactional(readOnly = true)
    public List<UserAdminDto> listUsers(String q, String role, int page, int size) {
        String safeQ = q == null ? "" : q.trim();
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<User> result;
        if (role == null || role.trim().isEmpty()) {
            result = userRepository.adminSearchAll(safeQ, pageable);
        } else {
            try {
                UserRole r = UserRole.valueOf(role.trim().toUpperCase());
                result = userRepository.adminSearchByRole(safeQ, r, pageable);
            } catch (IllegalArgumentException e) {
                result = Page.empty();
            }
        }
        return result.getContent().stream().map(UserAdminDto::from).toList();
    }

    @Transactional
    public UserAdminDto toggleUserStatus(Long adminId, Long userId) {
        if (adminId.equals(userId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot change your own status");
        }
        User u = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        u.setIsActive(!u.getIsActive());
        return UserAdminDto.from(userRepository.save(u));
    }

    // --------------- Surplus moderation (UC-26) ---------------

    @Transactional
    public Object moderateSurplus(Long id, String status) {
        Surplus s = surplusRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Surplus not found"));
        SurplusStatus newStatus;
        try {
            newStatus = SurplusStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status: " + status);
        }
        // Forbid ADMIN from flipping to DRAFT — drafts are private to the donor.
        if (newStatus == SurplusStatus.DRAFT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot moderate a surplus to DRAFT");
        }
        s.setStatus(newStatus);
        return com.foodshare.dto.SurplusDtos.SurplusResponse.from(surplusRepository.save(s));
    }

    // --------------- Reports (UC-27) ---------------

    @Transactional(readOnly = true)
    public List<ReportResponse> listReports() {
        return reportRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(ReportResponse::from)
                .toList();
    }

    @Transactional
    public ReportResponse updateReportStatus(Long adminId, Long reportId, String newStatus) {
        Report r = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));
        ReportStatus target;
        try {
            target = ReportStatus.valueOf(newStatus.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status: " + newStatus);
        }
        r.setStatus(target);
        if (target == ReportStatus.RESOLVED || target == ReportStatus.REVIEWED) {
            r.setResolvedAt(LocalDateTime.now());
            r.setResolvedBy(userRepository.findById(adminId).orElse(null));
        }
        return ReportResponse.from(reportRepository.save(r));
    }

    // --------------- Stats (UC-28) ---------------

    @Transactional(readOnly = true)
    public PlatformStats getStats() {
        Map<String, Long> surplusByStatus = new HashMap<>();
        for (SurplusStatus st : SurplusStatus.values()) {
            surplusByStatus.put(st.name(), surplusRepository.countByStatus(st));
        }

        Map<String, Long> reservationsByStatus = new HashMap<>();
        for (ReservationStatus st : ReservationStatus.values()) {
            reservationsByStatus.put(st.name(), reservationRepository.countByStatus(st));
        }

        return new PlatformStats(
                userRepository.count(),
                userRepository.countByIsActiveTrue(),
                userRepository.countByRole(UserRole.ADMIN),
                surplusByStatus,
                reservationsByStatus,
                surplusRepository.count(),
                reservationRepository.count(),
                reservationRepository.countByStatus(ReservationStatus.COMPLETED),
                reportRepository.countByStatus(ReportStatus.OPEN),
                LocalDateTime.now()
        );
    }
}
