package com.koupreng.backend.template.domain;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

@Data
@Entity
@Table(name = "creative_template_assets")
public class CreativeTemplateAsset {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String kind;
    private String mimeType;
    private long fileSize;
    private String fileUrl;
    private String storageKey;
    private String storageProvider;
    private String collection;
    private String tags;
    private String source;
    private String author;
    private String license;
    private String attribution;
    private boolean commercialUse;
    private boolean redistribution;
    private boolean favorite;
    private boolean archived;
    private Instant createdAt = Instant.now();
}
