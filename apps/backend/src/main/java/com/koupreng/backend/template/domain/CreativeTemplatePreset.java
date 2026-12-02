package com.koupreng.backend.template.domain;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

@Data
@Entity
@Table(name = "creative_template_presets")
public class CreativeTemplatePreset {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String category;
    private String description;
    @Column(columnDefinition = "LONGTEXT")
    private String componentJson;
    private boolean favorite;
    private boolean archived;
    private Instant createdAt = Instant.now();
}
