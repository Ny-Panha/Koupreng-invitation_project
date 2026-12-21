package com.koupreng.backend.memory.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreatePhotographerPassRequest(@NotBlank @Size(max = 120) String label) {}

