package com.foodshare.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * Food category (Bakery, Produce, Dairy, …).
 * Seeded in V1__init.sql; managed read-only via the API.
 */
@Entity
@Table(name = "categories")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String name;

    @Column(length = 80)
    private String icon;

    @Column(length = 255)
    private String description;
}
