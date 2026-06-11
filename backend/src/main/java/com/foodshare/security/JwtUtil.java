package com.foodshare.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.Map;

/**
 * Stateless JWT helper.
 *  - Access token:  short-lived (default 60 min), sent as `Authorization: Bearer …`
 *  - Refresh token: long-lived (default 14 days), used to obtain new access tokens
 *
 * The secret must be at least 32 bytes after Base64 decoding (HMAC-SHA-256).
 */
@Component
public class JwtUtil {

    private final SecretKey key;
    private final long accessTtlMinutes;
    private final long refreshTtlDays;
    private final String issuer;

    public JwtUtil(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.access-token-ttl-minutes}") long accessTtlMinutes,
            @Value("${app.jwt.refresh-token-ttl-days}") long refreshTtlDays,
            @Value("${app.jwt.issuer}") String issuer
    ) {
        this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        this.accessTtlMinutes = accessTtlMinutes;
        this.refreshTtlDays = refreshTtlDays;
        this.issuer = issuer;
    }

    public String generateAccessToken(Long userId, String email, String role) {
        return buildToken(userId, email, role, "access",
                Instant.now().plus(accessTtlMinutes, ChronoUnit.MINUTES));
    }

    public String generateRefreshToken(Long userId, String email, String role) {
        return buildToken(userId, email, role, "refresh",
                Instant.now().plus(refreshTtlDays, ChronoUnit.DAYS));
    }

    private String buildToken(Long userId, String email, String role, String type, Instant expiry) {
        return Jwts.builder()
                .issuer(issuer)
                .subject(String.valueOf(userId))
                .claims(Map.of(
                        "email", email,
                        "role", role,
                        "type", type
                ))
                .issuedAt(Date.from(Instant.now()))
                .expiration(Date.from(expiry))
                .signWith(key)
                .compact();
    }

    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .requireIssuer(issuer)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public long getAccessTtlSeconds() {
        return accessTtlMinutes * 60;
    }
}
