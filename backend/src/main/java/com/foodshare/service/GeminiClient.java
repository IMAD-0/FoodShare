package com.foodshare.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Thin wrapper around the Google Gemini REST API
 * (https://ai.google.dev/gemini-api/docs/text-generation).
 *
 * If {@code app.gemini.api-key} is missing or blank, {@link #isConfigured()}
 * returns false and callers can fall back to their local heuristic.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class GeminiClient {

    private final ObjectMapper objectMapper;

    @Value("${app.gemini.api-key:}")
    private String apiKey;

    @Value("${app.gemini.model:gemini-2.0-flash}")
    private String model;

    @Value("${app.gemini.timeout-seconds:30}")
    private int timeoutSeconds;

    private HttpClient http;

    @PostConstruct
    void logStatus() {
        if (isConfigured()) {
            log.info("✅ Gemini AI is ENABLED — model={}, key={}…{}",
                    model,
                    apiKey.substring(0, Math.min(6, apiKey.length())),
                    apiKey.substring(Math.max(0, apiKey.length() - 4)));
        } else {
            log.warn("⚠️  Gemini AI is DISABLED — no API key configured. AI endpoints will use the local fallback.");
        }
    }

    private HttpClient http() {
        if (http == null) {
            http = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(15))
                    .build();
        }
        return http;
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    /** Exposed for the /api/ai/status diagnostic endpoint. */
    public String getModel() {
        return model;
    }

    /**
     * Calls Gemini and asks it to respond with valid JSON for the given
     * {@code responseShape} (a short hint, used in the system prompt).
     *
     * @return the raw JSON string returned by the model
     * @throws ResponseStatusException on any non-2xx / parse error
     */
    public String chatJson(String system, String user, String responseShape) throws ResponseStatusException {
        if (!isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Gemini API key is not configured");
        }

        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                + model + ":generateContent?key=" + apiKey;

        Map<String, Object> body = Map.of(
                "systemInstruction", Map.of("parts", List.of(Map.of("text", system))),
                "contents", List.of(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", user + "\n\nRespond with valid JSON for " + responseShape + "."))
                )),
                "generationConfig", Map.of(
                        "temperature", 0.4,
                        "responseMimeType", "application/json"
                )
        );

        try {
            String payload = objectMapper.writeValueAsString(body);
            log.debug("Gemini request to model={}, payload length={}", model, payload.length());

            HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> res = http().send(req, HttpResponse.BodyHandlers.ofString());

            log.debug("Gemini response status={}, body length={}", res.statusCode(), res.body().length());

            if (res.statusCode() / 100 != 2) {
                log.error("Gemini call failed: status={} body={}", res.statusCode(), res.body());
                // Try to extract a helpful error message from the Gemini error response
                String detail = "HTTP " + res.statusCode();
                try {
                    JsonNode errRoot = objectMapper.readTree(res.body());
                    String errMsg = errRoot.path("error").path("message").asText(null);
                    if (errMsg != null) detail = errMsg;
                } catch (Exception ignored) {}
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Gemini API error: " + detail);
            }

            JsonNode root = objectMapper.readTree(res.body());
            JsonNode textNode = root
                    .path("candidates").path(0)
                    .path("content").path("parts").path(0)
                    .path("text");

            if (textNode.isMissingNode() || textNode.isNull()) {
                log.error("Gemini returned an empty response. Full body: {}", res.body());
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini returned an empty response");
            }

            log.debug("Gemini returned valid JSON (length={})", textNode.asText().length());
            return textNode.asText();
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            log.error("Gemini call threw: {}", e.getMessage(), e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini call failed: " + e.getMessage());
        }
    }
}
