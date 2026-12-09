package com.koupreng.backend.template.domain;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;

import java.time.Instant;

@Getter
@Entity
@Immutable
@Table(name = "creative_template_versions")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CreativeTemplateVersion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, updatable = false)
    private Long templateId;

    @Column(nullable = false, updatable = false)
    private int versionNumber;

    @Column(nullable = false, updatable = false)
    private String name;

    @Column(nullable = false, updatable = false, columnDefinition = "LONGTEXT")
    private String documentJson;

    @Column(nullable = false, updatable = false)
    private Instant publishedAt;

    public CreativeTemplateVersion(Long templateId, int versionNumber, String name, String documentJson) {
        this.templateId = templateId;
        this.versionNumber = versionNumber;
        this.name = name;
        this.documentJson = documentJson;
        this.publishedAt = Instant.now();
    }
}
