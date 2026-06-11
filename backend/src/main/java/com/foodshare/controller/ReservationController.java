package com.foodshare.controller;

import com.foodshare.dto.ApiResponse;
import com.foodshare.dto.ReservationDtos.*;
import com.foodshare.service.ReservationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Reservation REST endpoints.
 *
 *  POST  /api/reservations                 (auth) create, body: { surplusId, message }
 *  GET   /api/reservations/mine            (auth) reservations I made (as beneficiary)
 *  GET   /api/reservations/received        (auth) reservations I received (as donor)
 *  GET   /api/reservations/{id}            (auth) get by id
 *  PUT   /api/reservations/{id}/accept     (auth) donor accepts
 *  PUT   /api/reservations/{id}/reject     (auth) donor rejects
 *  PUT   /api/reservations/{id}/cancel     (auth) beneficiary cancels
 *  PUT   /api/reservations/{id}/confirm    (auth) beneficiary confirms pickup
 *  PUT   /api/reservations/{id}/complete   (auth) donor marks complete
 */
@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    /** Wrapper used only by POST so the surplusId is in the body, not the URL. */
    public record CreateReservationBody(Long surplusId, String message) {}

    @PostMapping
    public ResponseEntity<ApiResponse<ReservationResponse>> create(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody CreateReservationBody body
    ) {
        if (body.surplusId() == null) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("surplusId is required"));
        }
        var req = new CreateReservationRequest(body.message());
        return ResponseEntity.ok(ApiResponse.ok(
                "Reservation created",
                reservationService.create(Long.valueOf(userId), body.surplusId(), req)
        ));
    }

    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<List<ReservationResponse>>> mine(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(ApiResponse.ok(reservationService.listMine(Long.valueOf(userId))));
    }

    @GetMapping("/received")
    public ResponseEntity<ApiResponse<List<ReservationResponse>>> received(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(ApiResponse.ok(reservationService.listReceived(Long.valueOf(userId))));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ReservationResponse>> get(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(reservationService.getById(Long.valueOf(userId), id)));
    }

    @PutMapping("/{id}/accept")
    public ResponseEntity<ApiResponse<ReservationResponse>> accept(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Reservation accepted", reservationService.accept(Long.valueOf(userId), id)));
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<ApiResponse<ReservationResponse>> reject(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Reservation rejected", reservationService.reject(Long.valueOf(userId), id)));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<ReservationResponse>> cancel(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Reservation cancelled", reservationService.cancel(Long.valueOf(userId), id)));
    }

    @PutMapping("/{id}/confirm")
    public ResponseEntity<ApiResponse<ReservationResponse>> confirm(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Pickup confirmed", reservationService.confirmPickup(Long.valueOf(userId), id)));
    }

    @PutMapping("/{id}/complete")
    public ResponseEntity<ApiResponse<ReservationResponse>> complete(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Transaction completed", reservationService.complete(Long.valueOf(userId), id)));
    }
}
