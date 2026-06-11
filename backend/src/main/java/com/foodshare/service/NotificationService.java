package com.foodshare.service;

import com.foodshare.dto.NotificationDtos.*;
import com.foodshare.entity.Notification;
import com.foodshare.entity.NotificationType;
import com.foodshare.entity.User;
import com.foodshare.repository.NotificationRepository;
import com.foodshare.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * Owns the in-app notification stream and publishes to the WebSocket
 * so subscribers receive updates in real time.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final WebSocketPublisher publisher;

    // -------- Public API (used by REST controller) --------

    @Transactional(readOnly = true)
    public List<NotificationDto> listMine(Long userId) {
        User user = getUserOrThrow(userId);
        return notificationRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(NotificationDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        User user = getUserOrThrow(userId);
        return notificationRepository.countByUserAndIsReadFalse(user);
    }

    @Transactional
    public NotificationDto markAsRead(Long userId, Long id) {
        int updated = notificationRepository.markAsRead(id, userId);
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found");
        }
        return notificationRepository.findById(id)
                .map(NotificationDto::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
    }

    @Transactional
    public int markAllAsRead(Long userId) {
        return notificationRepository.markAllAsRead(userId);
    }

    // -------- Internal API (called by other services) --------

    /**
     * Persists a notification and pushes it to the WebSocket topic for
     * that user (if they're connected). Safe to call from any service.
     */
    @Transactional
    public void notify(Long userId, NotificationType type, String title, String message, String link) {
        User user = getUserOrThrow(userId);
        Notification n = Notification.builder()
                .user(user)
                .type(type)
                .title(title)
                .message(message)
                .link(link)
                .isRead(false)
                .build();
        n = notificationRepository.save(n);
        NotificationDto dto = NotificationDto.from(n);
        try {
            publisher.pushToUser(userId, dto);
        } catch (Exception e) {
            log.warn("WebSocket push failed for user {}: {}", userId, e.getMessage());
        }
    }

    private User getUserOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}
