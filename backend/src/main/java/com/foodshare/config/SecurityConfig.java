package com.foodshare.config;

import com.foodshare.security.JwtAuthFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableMethodSecurity   // enables @PreAuthorize("hasRole('ADMIN')") on the admin controller
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    @Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // -------------------------------------------------------------
                        // CORS preflight (browsers send an OPTIONS request before any
                        // cross-origin POST/PUT/DELETE). Without this rule, OPTIONS
                        // would hit `anyRequest().authenticated()` and the browser
                        // would see a 403 before the real request was even sent.
                        // -------------------------------------------------------------
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Public endpoints
                        .requestMatchers(
                                "/api/auth/register",
                                "/api/auth/login",
                                "/api/auth/refresh",
                                "/api/auth/ping",
                                "/actuator/health",
                                "/error"
                        ).permitAll()

                        // -------------------------------------------------------------
                        // Public reads of surplus + categories.
                        //
                        // IMPORTANT: `/api/surplus/mine` and `/api/surplus/received`
                        // (and the reservation `/mine` / `/received`) are AUTH-only,
                        // so the wildcard `/api/surplus/*` would otherwise match
                        // them. We list the truly public reads explicitly to avoid
                        // the conflict.
                        // -------------------------------------------------------------
                        .requestMatchers(HttpMethod.GET,
                                "/api/categories",
                                "/api/categories/**",
                                "/api/surplus",
                                "/api/surplus/recent"
                        ).permitAll()
                        // Only numeric IDs (e.g. /api/surplus/123) are public;
                        // /api/surplus/mine etc. fall through to authenticated().
                        .requestMatchers(HttpMethod.GET, "/api/surplus/{id:\\d+}").permitAll()
                        // Same for reservations: only numeric detail ids are public? No,
                        // reservations are never public — keep them all authenticated.

                        // Uploaded files (images) are public
                        .requestMatchers("/uploads/**").permitAll()

                        // Admin endpoints require ADMIN role (defense in depth:
                        // the @PreAuthorize on the controller enforces it too).
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        // Everything else requires a valid JWT
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cfg = new CorsConfiguration();
        cfg.setAllowedOrigins(Arrays.asList(allowedOrigins.split(",")));
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("*"));
        cfg.setExposedHeaders(List.of("Authorization"));
        cfg.setAllowCredentials(true);
        cfg.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cfg);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration cfg) throws Exception {
        return cfg.getAuthenticationManager();
    }
}
