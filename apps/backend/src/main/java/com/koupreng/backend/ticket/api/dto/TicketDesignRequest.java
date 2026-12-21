package com.koupreng.backend.ticket.api.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.*;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TicketDesignRequest(
        @NotNull @Min(0) Long version,
        @NotNull Layout layout,
        @NotBlank @Pattern(regexp = "#[0-9a-fA-F]{6}") String accent,
        @NotNull Font font,
        @NotNull Frame frame,
        @NotNull @Size(max = 100) String header,
        @NotNull @Size(max = 200) String footer,
        @Positive Long backgroundMediaId,
        @Positive Long coverMediaId,
        boolean showGroup,
        boolean showTable,
        boolean showSeatCount,
        @Min(0) @Max(100) Integer coverFocusX,
        @Min(0) @Max(100) Integer coverFocusY,
        Fit coverFit,
        @DecimalMin("0.0") @DecimalMax("0.4") Double backgroundOpacity,
        @Pattern(regexp = "#[0-9a-fA-F]{6}") String primaryColor,
        CornerOrnament cornerOrnament,
        BackgroundPattern backgroundPattern,
        LayoutVariant layoutVariant,
        ScaleTier fontScale,
        ScaleTier qrSize,
        QrPosition qrPosition,
        Boolean showDate,
        Boolean showVenue,
        Boolean showCeremonyLabel,
        @Size(max = 60) String ceremonyLabel,
        Boolean useEventPortrait) {

    public enum Layout { GOLD, PKA_HERITAGE, APSARA, FLORAL, IVORY, CELESTIAL, MINIMAL }
    public enum Font { MOUL, KANTUMRUY, CORMORANT, PREAHVIHEAR, SIEMREAP }
    public enum Frame { DOUBLE, SINGLE, NONE, ORNATE_KBACH }
    public enum Fit { COVER, CONTAIN }
    public enum CornerOrnament { KBACH, LOTUS, FLORAL, GEOMETRIC, NONE }
    public enum BackgroundPattern { SILK, DOTS, BOTANICAL, CELESTIAL, SOLID }
    public enum LayoutVariant { PORTRAIT_TOP, CLASSIC, ARCH_FRAME, COMPACT }
    public enum ScaleTier { SM, MD, LG }
    public enum QrPosition { BOTTOM_CENTER, BOTTOM_RIGHT, SPLIT_BOTTOM }

    // Keep source and stored schema-1 designs compatible when newer fields are absent.
    public TicketDesignRequest(Long version, Layout layout, String accent, Font font, Frame frame,
            String header, String footer, Long backgroundMediaId, Long coverMediaId,
            boolean showGroup, boolean showTable, boolean showSeatCount) {
        this(version, layout, accent, font, frame, header, footer, backgroundMediaId, coverMediaId,
                showGroup, showTable, showSeatCount, null, null, null, null,
                null, null, null, null, null, null, null, null, null, null, null, null);
    }

    public TicketDesignRequest(Long version, Layout layout, String accent, Font font, Frame frame,
            String header, String footer, Long backgroundMediaId, Long coverMediaId,
            boolean showGroup, boolean showTable, boolean showSeatCount,
            Integer coverFocusX, Integer coverFocusY, Fit coverFit, Double backgroundOpacity) {
        this(version, layout, accent, font, frame, header, footer, backgroundMediaId, coverMediaId,
                showGroup, showTable, showSeatCount, coverFocusX, coverFocusY, coverFit, backgroundOpacity,
                null, null, null, null, null, null, null, null, null, null, null, null);
    }

    public static TicketDesignRequest defaults() {
        return new TicketDesignRequest(
                0L, Layout.GOLD, "#956d2c", Font.MOUL, Frame.DOUBLE,
                "សូមគោរពអញ្ជើញ", "សូមបង្ហាញកាតនេះនៅច្រកចូល · Present this ticket at the entrance",
                null, null, false, true, true,
                50, 35, Fit.COVER, 0.12,
                "#fffaf0", CornerOrnament.KBACH, BackgroundPattern.SILK, LayoutVariant.PORTRAIT_TOP,
                ScaleTier.MD, ScaleTier.MD, QrPosition.BOTTOM_CENTER,
                Boolean.TRUE, Boolean.TRUE, Boolean.TRUE, "សិរីមង្គលអាពាហ៍ពិពាហ៍", Boolean.TRUE);
    }

    public TicketDesignRequest withVersion(long revision) {
        return new TicketDesignRequest(revision, layout, accent, font, frame, header, footer,
                backgroundMediaId, coverMediaId, showGroup, showTable, showSeatCount,
                coverFocusX, coverFocusY, coverFit, backgroundOpacity,
                primaryColor, cornerOrnament, backgroundPattern, layoutVariant,
                fontScale, qrSize, qrPosition, showDate, showVenue, showCeremonyLabel, ceremonyLabel, useEventPortrait);
    }
}
