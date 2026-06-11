package com.foodshare.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * DTOs for the AI endpoints (UC-23 estimate shelf life, UC-24 suggest recipes).
 */
public class AiDtos {

    // ---------- Shelf-life estimation ----------

    public record ShelfLifeRequest(
            @NotBlank @Size(max = 200) String foodTitle,
            @Size(max = 80)            String category,    // e.g. "Bakery", "Produce", …
            @Size(max = 200)           String description // optional context
    ) {}

    public record ShelfLifeResponse(
            String foodTitle,
            /** Hours the food is likely to stay fresh. */
            int    estimatedHours,
            /** Pretty label, e.g. "About 2 days". */
            String displayEstimate,
            /** Confidence of the estimate ("low" / "medium" / "high"). */
            String confidence,
            /** Bullet-point storage tips, e.g. "Keep refrigerated" */
            List<String> storageTips,
            /** Free-text reasoning from the model. */
            String reasoning,
            /** "gemini" or "fallback" — useful for debugging in dev. */
            String source
    ) {}

    // ---------- Recipe suggestions ----------

    public record RecipesRequest(
            /** Either provide a surplusId OR an explicit list of ingredients. */
            Long surplusId,
            @Size(max = 20) List<String> ingredients,
            @Positive Integer count
    ) {}

    public record RecipeSuggestion(
            String title,
            String description,
            List<String> ingredients,
            List<String> steps,
            String prepTime,    // e.g. "20 min"
            String difficulty,  // "Easy" / "Medium" / "Hard"
            Integer servings
    ) {}

    public record RecipesResponse(
            List<String> ingredients,
            List<RecipeSuggestion> recipes,
            String source
    ) {}
}
