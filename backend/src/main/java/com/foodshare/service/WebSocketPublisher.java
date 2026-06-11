package com.foodshare.service;

import com.foodshare.dto.NotificationDtos.NotificationDto;
import com.foodshare.security.WebSocketAuthInterceptor;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

/**
 * Thin wrapper around Spring's STOMP messaging template.
 * Sends a notification to {@code /user/{userId}/queue/notifications}.
 */
@Component
@RequiredArgsConstructor
public class WebSocketPublisher {

    private final SimpMessagingTemplate template;

    public void pushToUser(Long userId, NotificationDto payload) {
        template.convertAndSendToUser(
                String.valueOf(userId),
                WebSocketAuthInterceptor.USER_DESTINATION,
                payload
        );
    }
}
