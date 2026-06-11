package com.foodshare.controller;

import com.foodshare.dto.ApiResponse;
import com.foodshare.dto.NotificationDtos.*;
import com.foodshare.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<NotificationDto>>> list(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(ApiResponse.ok(notificationService.listMine(Long.valueOf(userId))));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<UnreadCount>> unreadCount(@AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(ApiResponse.ok(new UnreadCount(notificationService.unreadCount(Long.valueOf(userId)))));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<NotificationDto>> markRead(
            @AuthenticationPrincipal String userId,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Marked as read", notificationService.markAsRead(Long.valueOf(userId), id)));
    }

    @PutMapping("/read-all")
    public ResponseEntity<ApiResponse<Map<String, Integer>>> markAllRead(@AuthenticationPrincipal String userId) {
        int updated = notificationService.markAllAsRead(Long.valueOf(userId));
        return ResponseEntity.ok(ApiResponse.ok("All marked as read", Map.of("updated", updated)));
    }
}
