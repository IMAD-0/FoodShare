package com.foodshare.controller;

import com.foodshare.dto.AiDtos.*;
import com.foodshare.dto.ApiResponse;
import com.foodshare.service.AIService;
import com.foodshare.service.GeminiClient;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * AI endpoints.
 *
 *  POST /api/ai/shelf-life  (auth) estimate how long a food item will stay fresh
 *  POST /api/ai/recipes     (auth) suggest recipes for a surplus or list of ingredients
 *
 * Both endpoints work with a real Gemini key OR fall back to a local
 * heuristic engine (see AIService for details).
 */
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AIController {

    private final AIService aiService;
    private final GeminiClient gemini;

    @PostMapping("/shelf-life")
    public ResponseEntity<ApiResponse<ShelfLifeResponse>> shelfLife(@Valid @RequestBody ShelfLifeRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(aiService.estimateShelfLife(req)));
    }

    @PostMapping("/recipes")
    public ResponseEntity<ApiResponse<RecipesResponse>> recipes(@Valid @RequestBody RecipesRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(aiService.suggestRecipes(req)));
    }

    /** Tiny diagnostic endpoint so the UI can tell the user whether the
     *  backend is talking to Gemini or using the local fallback. */
    @GetMapping("/status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> status() {
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "geminiConfigured", gemini.isConfigured(),
                "model", gemini.getModel()
        )));
    }
}
