package com.foodshare.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.lang.NonNull;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Paths;

/**
 * Serves uploaded files from ${app.upload.dir} at the URL prefix /uploads/**.
 * E.g.  ./uploads/abc.png  →  http://localhost:8080/uploads/abc.png
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    @Override
    public void addResourceHandlers(@NonNull ResourceHandlerRegistry registry) {
        String absolute = Paths.get(uploadDir).toAbsolutePath().toString();
        if (!absolute.endsWith("/")) absolute += "/";
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:" + absolute);
    }
}
