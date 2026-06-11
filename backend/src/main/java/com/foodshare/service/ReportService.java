package com.foodshare.service;

import com.foodshare.dto.AdminDtos.*;
import com.foodshare.entity.*;
import com.foodshare.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * Implements UC-19 — file a report.
 * The "review" side of reports lives in {@link AdminService}.
 */
@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final SurplusRepository surplusRepository;

    @Transactional
    public ReportResponse create(Long reporterId, CreateReportRequest req) {
        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        Surplus surplus = null;
        if (req.surplusId() != null) {
            surplus = surplusRepository.findById(req.surplusId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Surplus not found"));
        }

        Report r = Report.builder()
                .reporter(reporter)
                .surplus(surplus)
                .reason(req.reason())
                .description(req.description())
                .status(ReportStatus.OPEN)
                .build();

        return ReportResponse.from(reportRepository.save(r));
    }
}
