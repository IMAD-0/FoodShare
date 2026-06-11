package com.foodshare.controller;

import com.foodshare.dto.ApiResponse;
import com.foodshare.dto.CategoryDto;
import com.foodshare.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryRepository categoryRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<CategoryDto>>> list() {
        List<CategoryDto> data = categoryRepository.findAll()
                .stream()
                .map(CategoryDto::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(data));
    }
}
