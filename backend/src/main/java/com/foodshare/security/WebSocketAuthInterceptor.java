package com.foodshare.security;

import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.NonNull;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Authenticates a STOMP connection by reading the JWT from the
 * {@code Authorization} header (or the {@code Authorization} STOMP
 * native header — both browsers and tools can use either).
 *
 * Once authenticated, the user's id is stored in the STOMP session so
 * {@code SimpMessagingTemplate#convertAndSendToUser(userId, …)} can
 * route messages to the right subscriber.
 */
@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    public static final String USER_DESTINATION = "/queue/notifications";

    private final JwtUtil jwtUtil;

    @Override
    public Message<?> preSend(@NonNull Message<?> message, @NonNull MessageChannel channel) {
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null) return message;

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String token = extractToken(accessor);
            if (token != null) {
                try {
                    Claims claims = jwtUtil.parse(token);
                    String userId = claims.getSubject();
                    String role = claims.get("role", String.class);

                    var auth = new UsernamePasswordAuthenticationToken(
                            userId,
                            null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + role))
                    );
                    accessor.setUser(auth);
                } catch (Exception e) {
                    // Invalid token → reject the CONNECT
                    throw new IllegalArgumentException("Invalid JWT for WebSocket connection");
                }
            }
        }
        return message;
    }

    private String extractToken(StompHeaderAccessor accessor) {
        // Native STOMP header
        List<String> nativeAuth = accessor.getNativeHeader("Authorization");
        if (nativeAuth != null && !nativeAuth.isEmpty()) {
            String v = nativeAuth.get(0);
            return v.startsWith("Bearer ") ? v.substring(7) : v;
        }
        // Standard header (when proxied through SockJS)
        Map<String, Object> session = accessor.getSessionAttributes();
        if (session != null) {
            Object t = session.get("token");
            if (t instanceof String s && !s.isBlank()) return s;
        }
        return null;
    }
}
