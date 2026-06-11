package com.foodshare.dto;

import com.foodshare.entity.Notification;
import com.foodshare.entity.NotificationType;

import java.time.LocalDateTime;

/**
 * DTOs for the notifications API.
 */
public class NotificationDtos {

    public record NotificationDto(
            Long id,
            NotificationType type,
            String title,
            String message,
            String link,
            Boolean isRead,
            LocalDateTime createdAt
    ) {
        public static NotificationDto from(Notification n) {
            return new NotificationDto(
                    n.getId(),
                    n.getType(),
                    n.getTitle(),
                    n.getMessage(),
                    n.getLink(),
                    n.getIsRead(),
                    n.getCreatedAt()
            );
        }
    }

    public record UnreadCount(long count) {}
}
