package com.foodshare.dto;

import com.foodshare.entity.Category;

/**
 * Lightweight Category payload.
 */
public record CategoryDto(
        Long id,
        String name,
        String icon,
        String description
) {
    public static CategoryDto from(Category c) {
        return new CategoryDto(c.getId(), c.getName(), c.getIcon(), c.getDescription());
    }
}
