package com.foodshare;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * FoodShare — REST API entry point.
 *
 * Run locally:
 *   mvn spring-boot:run
 *
 * Profiles:
 *   default → embedded H2 (zero setup)
 *   postgres → PostgreSQL via env vars (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD)
 */
@SpringBootApplication
@EnableScheduling   // activates the background jobs in ScheduledService
public class FoodShareApplication {

    public static void main(String[] args) {
        SpringApplication.run(FoodShareApplication.class, args);
    }
}
