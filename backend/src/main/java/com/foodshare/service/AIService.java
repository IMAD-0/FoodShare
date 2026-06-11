package com.foodshare.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodshare.dto.AiDtos.*;
import com.foodshare.entity.Surplus;
import com.foodshare.repository.SurplusRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * AI service.
 *
 *   - If `app.gemini.api-key` is configured, calls Google Gemini via the
 *     Spring AI {@code ChatClient} and parses the JSON response.
 *   - Otherwise, falls back to a local heuristic engine so the app still
 *     returns useful results in dev/CI and on the demo deployment.
 *
 * Both paths return the same DTO shape, so the frontend doesn't need to
 * care which one ran (the {@code source} field tells you anyway).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AIService {

    private final ObjectMapper objectMapper;
    private final SurplusRepository surplusRepository;
    private final GeminiClient gemini;

    @Value("${app.gemini.api-key:}")
    private String apiKey;

    // ================================================================
    //  Shelf-life estimation
    // ================================================================
    public ShelfLifeResponse estimateShelfLife(ShelfLifeRequest req) {
        if (gemini.isConfigured()) {
            try {
                return estimateWithGemini(req);
            } catch (ResponseStatusException e) {
                // Let HTTP errors propagate so the frontend sees what went wrong
                throw e;
            } catch (Exception e) {
                log.error("Gemini shelf-life call failed: {}", e.getMessage(), e);
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "AI call failed: " + e.getMessage());
            }
        }
        return heuristicShelfLife(req);
    }

    private ShelfLifeResponse estimateWithGemini(ShelfLifeRequest req) {
        String system = """
            You are a food safety expert. Given a food item (and optionally
            its category and a short description), estimate how long it will
            stay fresh under normal household storage.

            Return ONLY a JSON object with this exact shape, no prose:
            {
              "estimatedHours": <integer>,
              "displayEstimate": "<human label, e.g. 'About 2 days'>",
              "confidence": "low" | "medium" | "high",
              "storageTips": ["<tip1>", "<tip2>", ...],
              "reasoning": "<one or two sentences explaining the estimate>"
            }
            """;
        String user = String.format("""
            Food title: %s
            Category: %s
            Description: %s
            """,
            req.foodTitle(),
            req.category() == null ? "(unknown)" : req.category(),
            req.description() == null ? "" : req.description()
        );

        String json = gemini.chatJson(system, user, "ShelfLifeResponse");
        return parseShelfLife(req.foodTitle(), json);
    }

    private ShelfLifeResponse parseShelfLife(String title, String json) {
        try {
            JsonNode n = objectMapper.readTree(json);
            return new ShelfLifeResponse(
                    title,
                    n.path("estimatedHours").asInt(24),
                    n.path("displayEstimate").asText("About 1 day"),
                    n.path("confidence").asText("medium"),
                    toStringList(n.path("storageTips")),
                    n.path("reasoning").asText(""),
                    "gemini"
            );
        } catch (Exception e) {
            log.warn("Failed to parse Gemini shelf-life JSON, falling back: {}", e.getMessage());
            return heuristicShelfLife(new ShelfLifeRequest(title, null, null));
        }
    }

    /**
     * Local heuristic that maps common food keywords to a reasonable
     * shelf-life range. Used when no API key is configured.
     */
    private ShelfLifeResponse heuristicShelfLife(ShelfLifeRequest req) {
        String t = (req.foodTitle() + " " + Optional.ofNullable(req.category()).orElse("")).toLowerCase();

        int hours;
        List<String> tips = new ArrayList<>();
        String conf;

        if (containsAny(t, "bread", "loaf", "baguette", "bakery", "croissant", "pastry", "cake")) {
            hours = 72; tips.add("Store in a paper bag at room temperature."); tips.add("Avoid plastic — it traps moisture."); conf = "high";
        } else if (containsAny(t, "milk", "yogurt", "yoghurt", "dairy", "cheese")) {
            hours = 72; tips.add("Keep refrigerated below 4°C."); tips.add("Seal tightly after opening."); conf = "high";
        } else if (containsAny(t, "salad", "leafy", "spinach", "lettuce", "herbs")) {
            hours = 48; tips.add("Wash and dry before storing."); tips.add("Wrap in a damp cloth and refrigerate."); conf = "high";
        } else if (containsAny(t, "tomato", "cucumber", "zucchini", "pepper", "vegetable", "produce", "fruit", "apple", "banana", "berry")) {
            hours = 96; tips.add("Refrigerate most fruits and vegetables separately from bananas."); tips.add("Do not wash berries until ready to eat."); conf = "medium";
        } else if (containsAny(t, "rice", "pasta", "couscous", "cooked", "meal", "stew", "soup", "prepared")) {
            hours = 48; tips.add("Refrigerate within 2 hours of cooking."); tips.add("Consume within 2 days, or freeze for longer storage."); conf = "high";
        } else if (containsAny(t, "meat", "chicken", "beef", "fish", "seafood")) {
            hours = 24; tips.add("Keep refrigerated at 0–4°C."); tips.add("Cook or freeze within 24 hours."); conf = "high";
        } else if (containsAny(t, "canned", "jar", "dry", "pantry", "pasta-dry", "rice-dry", "lentil")) {
            hours = 24 * 180; tips.add("Store in a cool, dry place."); tips.add("Check the 'best before' date."); conf = "high";
        } else if (containsAny(t, "juice", "water", "soda", "drink", "beverage")) {
            hours = 24 * 30; tips.add("Refrigerate after opening."); conf = "medium";
        } else {
            hours = 48; tips.add("When in doubt, refrigerate and cover."); conf = "low";
        }

        return new ShelfLifeResponse(
                req.foodTitle(),
                hours,
                prettyHours(hours),
                conf,
                tips,
                "Local heuristic estimate based on the food name and category.",
                "fallback"
        );
    }

    // ================================================================
    //  Recipe suggestions
    // ================================================================
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public RecipesResponse suggestRecipes(RecipesRequest req) {
        // Resolve the ingredient list from either the surplus or the request body.
        List<String> ingredients = new ArrayList<>();
        if (req.surplusId() != null) {
            Surplus s = surplusRepository.findById(req.surplusId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Surplus not found"));
            ingredients.addAll(splitIngredients(s));
        }
        if (req.ingredients() != null) {
            for (String i : req.ingredients()) {
                if (i != null && !i.isBlank()) ingredients.add(i.trim());
            }
        }
        if (ingredients.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide either a surplusId or a list of ingredients");
        }

        int count = req.count() == null ? 3 : Math.min(5, Math.max(1, req.count()));

        if (gemini.isConfigured()) {
            try {
                return recipesWithGemini(ingredients, count);
            } catch (ResponseStatusException e) {
                throw e;
            } catch (Exception e) {
                log.error("Gemini recipe call failed: {}", e.getMessage(), e);
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "AI call failed: " + e.getMessage());
            }
        }
        return heuristicRecipes(ingredients, count);
    }

    private List<String> splitIngredients(Surplus s) {
        // Use the title + description as the basis, plus the category as a hint
        List<String> out = new ArrayList<>();
        if (s.getTitle() != null) out.add(s.getTitle());
        if (s.getDescription() != null) {
            for (String token : s.getDescription().split("[,;\\n]")) {
                String t = token.trim();
                if (!t.isEmpty() && t.length() < 60) out.add(t);
            }
        }
        if (s.getCategory() != null && s.getCategory().getName() != null) {
            out.add(s.getCategory().getName());
        }
        return out;
    }

    private RecipesResponse recipesWithGemini(List<String> ingredients, int count) {
        String system = """
            You are a friendly home cook. Given a list of ingredients,
            suggest %d simple recipes that help the user use them up.
            Prefer recipes that use as many of the listed ingredients
            as possible. Assume the cook has basic pantry staples
            (salt, pepper, oil, water).

            Return ONLY a JSON object with this exact shape, no prose:
            {
              "recipes": [
                {
                  "title": "<name>",
                  "description": "<one-line summary>",
                  "ingredients": ["<item>", ...],
                  "steps": ["<step 1>", "<step 2>", ...],
                  "prepTime": "<e.g. 25 min>",
                  "difficulty": "Easy" | "Medium" | "Hard",
                  "servings": <integer>
                }
              ]
            }
            """.formatted(count);

        String user = "Ingredients:\n- " + String.join("\n- ", ingredients);

        String json = gemini.chatJson(system, user, "RecipesResponse");
        return parseRecipes(ingredients, json);
    }

    private RecipesResponse parseRecipes(List<String> ingredients, String json) {
        try {
            JsonNode root = objectMapper.readTree(json);
            List<RecipeSuggestion> recipes = new ArrayList<>();
            for (JsonNode n : root.path("recipes")) {
                recipes.add(new RecipeSuggestion(
                        n.path("title").asText("Untitled recipe"),
                        n.path("description").asText(""),
                        toStringList(n.path("ingredients")),
                        toStringList(n.path("steps")),
                        n.path("prepTime").asText(""),
                        n.path("difficulty").asText("Easy"),
                        n.path("servings").asInt(2)
                ));
            }
            if (recipes.isEmpty()) throw new IllegalStateException("Empty recipes list");
            return new RecipesResponse(ingredients, recipes, "gemini");
        } catch (Exception e) {
            log.warn("Failed to parse Gemini recipes JSON, falling back: {}", e.getMessage());
            return heuristicRecipes(ingredients, 3);
        }
    }

    /**
     * Local fallback that returns a couple of template recipes based on
     * the detected category. Just enough to make the UI feel real.
     */
    private RecipesResponse heuristicRecipes(List<String> ingredients, int count) {
        String joined = String.join(" ", ingredients).toLowerCase();
        List<RecipeSuggestion> out = new ArrayList<>();

        if (containsAny(joined, "bread", "loaf", "baguette", "bakery")) {
            out.add(new RecipeSuggestion(
                    "Crispy homemade breadcrumbs",
                    "Turn day-old bread into golden breadcrumbs — perfect for coating or topping.",
                    List.of("bread", "olive oil", "salt", "garlic powder (optional)"),
                    List.of(
                            "Tear the bread into chunks and pulse in a food processor.",
                            "Spread on a baking sheet, drizzle with olive oil and salt.",
                            "Bake at 180°C for 8–10 minutes until golden and dry.",
                            "Cool, then store in an airtight jar for up to 2 weeks."
                    ),
                    "15 min", "Easy", 4
            ));
        }

        if (containsAny(joined, "vegetable", "tomato", "zucchini", "pepper", "produce", "fruit", "salad")) {
            out.add(new RecipeSuggestion(
                    "Garden veggie sauté",
                    "A quick, flexible sauté that uses whatever vegetables you have on hand.",
                    List.of("mixed vegetables", "olive oil", "garlic", "salt", "pepper", "herbs"),
                    List.of(
                            "Heat olive oil in a pan over medium-high heat.",
                            "Add minced garlic, cook for 30 seconds.",
                            "Add chopped vegetables; sauté 5–8 minutes until tender-crisp.",
                            "Season with salt, pepper and fresh herbs. Serve warm."
                    ),
                    "15 min", "Easy", 2
            ));
        }

        if (containsAny(joined, "rice", "pasta", "couscous", "cooked", "meal", "prepared")) {
            out.add(new RecipeSuggestion(
                    "Quick fried rice",
                    "Use leftover rice and any vegetables to make a satisfying one-pan meal.",
                    List.of("cooked rice", "vegetables", "egg", "soy sauce", "oil"),
                    List.of(
                            "Heat oil in a wok or large pan.",
                            "Scramble the egg, set aside.",
                            "Stir-fry vegetables 3–4 minutes, add rice and break up clumps.",
                            "Return the egg, drizzle soy sauce, toss and serve."
                    ),
                    "15 min", "Easy", 2
            ));
        }

        if (containsAny(joined, "milk", "yogurt", "cheese", "dairy")) {
            out.add(new RecipeSuggestion(
                    "Creamy pasta sauce",
                    "A 10-minute no-waste sauce using milk and cheese.",
                    List.of("pasta", "milk", "butter", "flour", "cheese", "salt", "pepper"),
                    List.of(
                            "Cook pasta according to package instructions.",
                            "Melt butter in a pan, whisk in flour, cook 1 minute.",
                            "Slowly whisk in milk until smooth and thickened.",
                            "Off heat, stir in cheese. Toss with pasta and serve."
                    ),
                    "20 min", "Easy", 2
            ));
        }

        if (out.isEmpty()) {
            out.add(new RecipeSuggestion(
                    "Simple mixed bowl",
                    "Combine all listed ingredients in a bowl, season to taste, and enjoy.",
                    ingredients,
                    List.of(
                            "Wash and chop the ingredients.",
                            "Combine in a large bowl.",
                            "Drizzle with olive oil and season with salt and pepper.",
                            "Toss and serve."
                    ),
                    "10 min", "Easy", 2
            ));
        }

        return new RecipesResponse(ingredients, out.subList(0, Math.min(count, out.size())), "fallback");
    }

    // ================================================================
    //  Helpers
    // ================================================================
    private static boolean containsAny(String haystack, String... needles) {
        for (String n : needles) if (haystack.contains(n)) return true;
        return false;
    }

    private static List<String> toStringList(JsonNode arr) {
        List<String> out = new ArrayList<>();
        if (arr != null && arr.isArray()) for (JsonNode e : arr) out.add(e.asText(""));
        return out;
    }

    private static String prettyHours(int h) {
        if (h < 24) return "About " + h + " hour" + (h == 1 ? "" : "s");
        int d = h / 24;
        int rem = h % 24;
        if (rem == 0) return "About " + d + " day" + (d == 1 ? "" : "s");
        return "About " + d + " day" + (d == 1 ? "" : "s") + " and " + rem + "h";
    }

    /** Exposed for unit-testing. */
    Map<String, Object> debugLastPrompt() {
        return Map.of("apiKeyConfigured", !apiKey.isBlank());
    }
}
