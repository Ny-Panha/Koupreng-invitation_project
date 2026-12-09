package com.koupreng.backend.admin.application;

import com.koupreng.backend.admin.api.dto.*;
import com.koupreng.backend.admin.api.dto.AdminReportingModels.*;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.shared.export.CsvExportUtils;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;

@Service
public class AdminReportSnapshotWriter {
    private final AdminReportingService reporting;
    public AdminReportSnapshotWriter(AdminReportingService reporting) { this.reporting = reporting; }
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public AdminReportExportService.FileResult generate(Authentication auth, AdminReportExportService.Plan plan) throws IOException {
        reporting.requireAdmin(auth);
        Path path = Files.createTempFile("koupreng-report-", "." + plan.format());
        boolean complete = false;
        long rowCount = 0;
        try {
            if (plan.format().equals("xlsx")) {
                try (OutputStream output = Files.newOutputStream(path)) { rowCount = new AdminReportWorkbookWriter(reporting).write(plan, output); }
            } else {
                var snapshot = reporting.snapshot(plan.report(), plan.currentPage() ? plan.filter() : exportFilter(plan.filter(), plan.report()), plan.snapshotId());
                rowCount = plan.currentPage() ? snapshot.getRows().size() : snapshot.getTotalElements();
                if (rowCount > 100_000) throw new ApiException(HttpStatus.BAD_REQUEST, "Export exceeds 100,000 records; narrow the filters");
                if (plan.format().equals("html") && snapshot.getTotalElements() > 20_000)
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Print preview exceeds 20,000 records; narrow filters or use complete XLSX/CSV export");
                try (Writer output = Files.newBufferedWriter(path, StandardCharsets.UTF_8)) {
                    if (plan.legacyCsv()) legacyCsv(output,plan,snapshot);
                    else if (plan.format().equals("csv")) csv(output, plan, snapshot);
                    else html(output, plan, snapshot);
                }
            }
            complete = true; return new AdminReportExportService.FileResult(path, rowCount);
        } finally { if (!complete) Files.deleteIfExists(path); }
    }
    public static AdminReportFilter exportFilter(AdminReportFilter source, String code) {
        var definition = AdminReportCatalog.definition(code);
        String dimension = code.equals("executive") || !definition.dateDimensions().contains(source.dimension()) ? definition.defaultDateDimension() : source.dimension();
        return new AdminReportFilter(source.from(), source.to(), dimension, source.filters().entrySet().stream().filter(e -> definition.filters().contains(e.getKey())).collect(java.util.stream.Collectors.toMap(Map.Entry::getKey,Map.Entry::getValue)), definition.columns().stream().anyMatch(c -> c.key().equals(source.sort())) ? source.sort() : "id", source.direction(), 0, 200, source.asOf());
    }
    @FunctionalInterface public interface RowWriter { void accept(Map<String,Object> row, long number) throws IOException; }
    static void eachRow(AdminReportingService reporting, String code, AdminReportFilter filter, AdminReportResponse snapshot, RowWriter consumer) throws IOException {
        long written = 0;
        List<?> batch = snapshot.getRows();
        while (written < snapshot.getTotalElements()) {
            if (batch.isEmpty()) throw new IOException("Reporting snapshot row count changed unexpectedly");
            for (Object value : batch) {
                @SuppressWarnings("unchecked") Map<String,Object> row = (Map<String,Object>) value;
                consumer.accept(row, ++written);
            }
            if (written < snapshot.getTotalElements()) batch = reporting.exportRows(code, filter, written, 200);
        }
        if (written != snapshot.getTotalElements()) throw new IOException("Reporting snapshot count mismatch");
    }
    static List<List<Object>> metadata(AdminReportExportService.Plan plan, AdminReportResponse snapshot) {
        var definition = snapshot.getDefinition(); var filter = plan.filter();
        return List.of(
            List.of("Brand", "KoupReng E-Invitation"), List.of("Report", definition.code()),
            List.of("Khmer title", definition.titleKm()), List.of("English title", definition.titleEn()),
            List.of("From (inclusive)", Objects.toString(filter.from(), "All time")), List.of("To (exclusive)", Objects.toString(filter.to(), "All time")),
            List.of("Date dimension", snapshot.getMetadata().dateDimension()), List.of("Timezone", AdminReportFilter.ZONE.getId()),
            List.of("Generated at", filter.asOf().atZone(AdminReportFilter.ZONE).toString()), List.of("Snapshot ID", plan.snapshotId()),
            List.of("Scope", plan.currentPage() ? "CURRENT PAGE " + (filter.page() + 1) : "ALL FILTERED RECORDS"), List.of("Matching records", snapshot.getTotalElements()),
            List.of("Applied filters", snapshot.getMetadata().filters().toString()), List.of("Sort", snapshot.getMetadata().sort() + " " + snapshot.getMetadata().direction()), List.of("Units", "Counts / fractions; USD and KHR separate"),
            List.of("Classification", "Confidential — authorized administrative use"), List.of("Source", "System-generated persisted projections"),
            List.of("Version", AdminReportCatalog.VERSION));
    }
    private void csv(Writer output, AdminReportExportService.Plan plan, AdminReportResponse snapshot) throws IOException {
        output.write('\uFEFF');
        var headers = new ArrayList<Object>(); headers.add("Row"); snapshot.getDefinition().columns().forEach(c -> headers.add(c.key()));
        output.write(CsvExportUtils.row(headers.toArray()) + "\r\n");
        RowWriter writeRow = (row, index) -> {
            var values = new ArrayList<Object>(); values.add(index);
            for (var column : snapshot.getDefinition().columns()) values.add(display(row.get(column.key())));
            output.write(CsvExportUtils.row(values.toArray()) + "\r\n");
        };
        if (plan.currentPage()) {
            long index = (long) plan.filter().page() * plan.filter().size();
            for (Object value : snapshot.getRows()) {
                @SuppressWarnings("unchecked") var row = (Map<String,Object>) value;
                writeRow.accept(row, ++index);
            }
        } else eachRow(reporting, plan.report(), exportFilter(plan.filter(), plan.report()), snapshot, writeRow);
    }
    private void legacyCsv(Writer output, AdminReportExportService.Plan plan, AdminReportResponse snapshot) throws IOException {
        output.write('\uFEFF');boolean invitations=plan.report().equals("invitations");
        output.write(invitations ? CsvExportUtils.row("ID","Title","Slug","EventType","Status","ModerationStatus","Owner","EventDate","Venue","CreatedAt","PublishedAt")
            : CsvExportUtils.row("Reference","Type","PackageName","Amount","Currency","Status","Provider","CreatedAt"));
        output.write("\r\n");
        var filter=exportFilter(plan.filter(),plan.report());long written=0;
        while(written<snapshot.getTotalElements()) {
            var batch=reporting.legacyExportRows(plan.report(),filter,written,200);
            if(batch.isEmpty()) throw new IOException("Legacy export snapshot count mismatch");
            for(var row:batch) {
                Object[] values=invitations ? new Object[]{row.get("id"),row.get("title"),row.get("slug"),row.get("eventType"),row.get("status"),row.get("moderationStatus"),row.get("ownerName"),row.get("eventDate"),row.get("venueName"),row.get("createdAt"),row.get("publishedAt")}
                    : new Object[]{row.get("orderCode"),row.get("productType"),row.get("legacyPackageName"),"PAID".equals(row.get("paymentStatus")) ? ("MATCHED".equals(row.get("reconciliationOutcome")) ? row.get("paidAmount") : null) : row.get("expectedAmount"),row.get("currency"),row.get("paymentStatus"),row.get("provider"),row.get("createdAt")};
                output.write(CsvExportUtils.row(values)+"\r\n");written++;
            }
        }
        if(written!=snapshot.getTotalElements()) throw new IOException("Legacy export snapshot count mismatch");
    }
    static String display(Object value) {
        if (value == null) return "";
        if (value instanceof Instant instant) return DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss XXX").format(instant.atZone(AdminReportFilter.ZONE));
        return value.toString();
    }
    static String escape(Object value) {
        return display(value).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
    }
    private void html(Writer output, AdminReportExportService.Plan plan, AdminReportResponse snapshot) throws IOException {
        var definition = snapshot.getDefinition();
        var filter = plan.filter();
        String periodText = (filter.from() == null ? "All" : filter.from().toString())
            + " — "
            + (filter.to() == null ? "All" : filter.to().minusDays(1).toString());
        String printedAt = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm").format(filter.asOf().atZone(AdminReportFilter.ZONE));
        output.write("<!doctype html><html lang=\"km\"><head><meta charset=\"utf-8\"><title>" + escape(definition.titleKm()) + " · " + escape(definition.titleEn()) + "</title><style>");
        output.write("""
          @font-face{font-family:ReportKhmer;src:url('/fonts/reports/KantumruyPro-Regular.ttf') format('truetype');font-weight:400;font-display:block}
          @font-face{font-family:ReportKhmer;src:url('/fonts/reports/KantumruyPro-Bold.ttf') format('truetype');font-weight:700;font-display:block}
          @font-face{font-family:ReportTitle;src:url('/fonts/reports/Moul-Regular.woff2') format('woff2');font-display:swap}
          @page{size:A4 landscape;margin:14mm 12mm 16mm;@bottom-left{content:'KoupReng · របាយការណ៍ផ្លូវការ';font-size:8pt;color:#5a655e}@bottom-right{content:counter(page) ' / ' counter(pages);font-size:8pt;color:#5a655e}}
          *{box-sizing:border-box}
          body{margin:0;padding:18px 22px;background:#ffffff;color:#18211c;font:9.5pt/1.65 ReportKhmer,'Kantumruy Pro',sans-serif}
          .khmer-masthead{border-bottom:2px solid #9c7637;padding-bottom:12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:flex-end;gap:16px}
          .khmer-masthead-left .brand{margin:0;font-size:9pt;font-weight:700;color:#8a6428;letter-spacing:.03em}
          .khmer-masthead-left h1{margin:4px 0 2px;font:15.5pt/1.85 ReportTitle,ReportKhmer,serif;color:#143828}
          .khmer-masthead-left .subtitle{margin:0;font-size:10pt;font-weight:600;color:#4a5850}
          .khmer-meta-pills{display:grid;grid-template-columns:repeat(2,minmax(160px,auto));gap:4px 16px;font-size:8.5pt;color:#425249;background:#faf7f0;border:1px solid #e6dcc7;border-radius:6px;padding:8px 12px}
          .khmer-meta-pills div strong{color:#18211c;font-weight:700}
          h2{font-size:11pt;font-weight:700;color:#143828;margin:14px 0 8px;padding-bottom:4px;border-bottom:1px solid #dfe5e1;break-after:avoid}
          .summary-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:8px;margin:10px 0 14px;break-inside:avoid}
          .summary-card{border:1px solid #dce3de;border-top:2.5px solid #9c7637;border-radius:6px;background:#fcfbf8;padding:8px 10px}
          .summary-card.is-cash{border-top-color:#154230;background:#f4f9f6}
          .summary-card dt{font-size:8pt;color:#55635a;margin:0}
          .summary-card dd{font-size:11.5pt;font-weight:700;color:#14241c;margin:3px 0 0;font-variant-numeric:tabular-nums}
          table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:8.7pt;margin:10px 0}
          thead{display:table-header-group}
          tr{break-inside:avoid;page-break-inside:avoid}
          th,td{border:1px solid #d1dbd5;padding:6px 7px;vertical-align:top;overflow-wrap:anywhere;white-space:normal}
          th{background:#edf3ef;color:#143828;text-align:left;font-weight:700;line-height:1.45}
          th small{display:block;font-weight:500;font-size:7.6pt;color:#52645a}
          tbody tr:nth-child(even){background:#fbfcfa}
          .number{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
          .note{font-size:8.2pt;color:#516058;margin:6px 0}
          .band{break-before:page}
          .signoff-grid{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:24px;padding-top:14px;border-top:1px solid #d9e0dc;break-inside:avoid}
          .signoff-box{text-align:center;font-size:9pt;color:#27342d}
          .signoff-box .place-date{font-size:8.5pt;color:#55635a;margin-bottom:4px}
          .signoff-box strong{display:block;font-size:9.5pt;color:#143828}
          .signoff-line{height:44px;border-bottom:1px dashed #9fb0a6;width:68%;margin:8px auto 4px}
          footer{margin-top:16px;padding-top:8px;border-top:1px solid #e4e9e6;display:flex;justify-content:space-between;font-size:7.6pt;color:#627068}
          svg{max-width:100%;height:auto}img{max-width:100%}
          @media print{body{padding:0}.khmer-meta-pills,.summary-card{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
          """);
        output.write("</style></head><body>");
        output.write("<header class=\"khmer-masthead\"><div class=\"khmer-masthead-left\">");
        output.write("<p class=\"brand\">គូព្រេង · KoupReng Platform &middot; របាយការណ៍ផ្លូវការ</p>");
        output.write("<h1>" + escape(definition.titleKm()) + "</h1>");
        output.write("<p class=\"subtitle\">" + escape(definition.titleEn()) + "</p>");
        output.write("</div><div class=\"khmer-meta-pills\">");
        output.write("<div><span>រយៈពេល / Period:</span><br><strong>" + escape(periodText) + "</strong></div>");
        String basisLabel = switch (snapshot.getMetadata().dateDimension()) {
            case "metric" -> "តាមប្រភេទទិន្នន័យ · ICT";
            case "createdAt" -> "ថ្ងៃបង្កើត · ICT";
            case "paidAt" -> "ថ្ងៃទូទាត់ · ICT";
            case "confirmedAt" -> "ថ្ងៃបញ្ជាក់ · ICT";
            case "eventDate" -> "ថ្ងៃកម្មវិធី · ICT";
            case "publishedAt" -> "ថ្ងៃផ្សាយ · ICT";
            case "activity" -> "ថ្ងៃប្រតិបត្តិការ · ICT";
            default -> snapshot.getMetadata().dateDimension() + " · ICT";
        };
        output.write("<div><span>មូលដ្ឋាន / Basis:</span><br><strong>" + escape(basisLabel) + "</strong></div>");
        output.write("<div><span>ចំនួនកំណត់ត្រា / Records:</span><br><strong>" + snapshot.getTotalElements() + " · " + (plan.currentPage() ? "CURRENT PAGE " + (filter.page() + 1) : "ALL FILTERED RECORDS") + "</strong></div>");
        output.write("<div><span>បោះពុម្ពនៅ / Generated:</span><br><strong>" + escape(printedAt) + "</strong></div>");
        output.write("</div></header>");
        if (!"executive".equals(definition.code())) {
            writeSummaryHtml(output, snapshot.getFilteredSummary());
        } else {
            var cashOnly = new LinkedHashMap<String, Object>();
            if (snapshot.getFilteredSummary().containsKey("confirmedReceiptsByCurrency"))
                cashOnly.put("confirmedReceiptsByCurrency", snapshot.getFilteredSummary().get("confirmedReceiptsByCurrency"));
            if (snapshot.getFilteredSummary().containsKey("totalInvitations"))
                cashOnly.put("totalInvitations", snapshot.getFilteredSummary().get("totalInvitations"));
            if (snapshot.getFilteredSummary().containsKey("totalUsers"))
                cashOnly.put("totalUsers", snapshot.getFilteredSummary().get("totalUsers"));
            writeSummaryHtml(output, cashOnly);
        }
        for (var series : snapshot.getSeries()) {
            writeCountChart(output, series.name(), series.points());
            output.write("<h2>" + escape(series.name()) + " · " + escape(series.dimension()) + "</h2><table><thead><tr><th>រយៈពេល<small>Period</small></th><th>ចំនួន<small>Count</small></th><th>រូបិយប័ណ្ណ<small>Currency</small></th><th class=\"number\">ទឹកប្រាក់<small>Amount</small></th></tr></thead><tbody>");
            for (var point : series.points()) output.write("<tr><td>" + escape(point.get("period")) + "</td><td class=\"number\">" + escape(point.get("count")) + "</td><td>" + escape(point.get("currency")) + "</td><td class=\"number\">" + (Boolean.TRUE.equals(point.get("suppressed")) ? "Suppressed (&lt;5)" : escape(point.get("amount"))) + "</td></tr>");
            output.write("</tbody></table>");
        }
        for (String key : List.of("eventCategoryBreakdown","categories","topUsage","topPurchases","accountStatuses","activeStates","outcomes","statuses")) {
            Object values = snapshot.getFilteredSummary().get(key);
            if (values instanceof List<?> list) {
                var points = new ArrayList<Map<String,Object>>();
                for (Object value : list) if (value instanceof Map<?,?> entry) points.add(Map.of("label",Objects.toString(entry.get("category"),Objects.toString(entry.get("label"),"Unavailable")),"count",entry.containsKey("total") ? entry.get("total") : entry.get("count")));
                writeCountChart(output,key,points);
            }
        }
        var columns = definition.columns(); int bandSize = 7;
        for (int start = 0, band = 0; start < columns.size(); start += bandSize, band++) {
            var selected = new ArrayList<Column>();
            if (start > 0) selected.add(columns.getFirst());
            selected.addAll(columns.subList(start, Math.min(start + bandSize, columns.size())));
            output.write("<section" + (band > 0 ? " class=\"band\"" : "") + "><h2>" + escape(definition.titleKm()) + (band > 0 ? " · តារាងបន្ថែម " + (band + 1) : "") + "</h2><table><thead><tr><th style=\"width:6%\">ល.រ<small>#</small></th>");
            for (var column : selected) output.write("<th>" + escape(column.labelKm()) + "<small>" + escape(column.labelEn()) + "</small></th>");
            output.write("</tr></thead><tbody>");
            eachRow(reporting, plan.report(), exportFilter(plan.filter(), plan.report()), snapshot, (row, number) -> {
                output.write("<tr><td class=\"number\">" + number + "</td>");
                for (var column : selected) output.write("<td" + (List.of("NUMBER", "MONEY", "PERCENT").contains(column.type()) ? " class=\"number\"" : "") + ">" + (row.get(column.key()) == null ? "—" : escape(column.type().equals("PERCENT") ? new java.math.BigDecimal(row.get(column.key()).toString()).multiply(java.math.BigDecimal.valueOf(100)).setScale(2,java.math.RoundingMode.HALF_UP).stripTrailingZeros().toPlainString() + "%" : row.get(column.key()))) + "</td>");
                output.write("</tr>");
            });
            if (snapshot.getTotalElements() == 0) output.write("<tr><td colspan=\"" + (selected.size() + 1) + "\">មិនមានទិន្នន័យ / No matching records</td></tr>");
            output.write("</tbody></table></section>");
        }
        output.write("<section class=\"signoff-grid\">");
        output.write("<div class=\"signoff-box\"><p class=\"place-date\">&nbsp;</p><strong>បានត្រួតពិនិត្យដោយ / Reviewed by</strong><div class=\"signoff-line\"></div><span>ឈ្មោះ និងហត្ថលេខា / Name &amp; Signature</span></div>");
        output.write("<div class=\"signoff-box\"><p class=\"place-date\">រាជធានីភ្នំពេញ, ថ្ងៃទី...... ខែ...... ឆ្នាំ.........</p><strong>អ្នករៀបចំរបាយការណ៍ / Prepared by</strong><div class=\"signoff-line\"></div><span>ឈ្មោះ និងហត្ថលេខា / Name &amp; Signature</span></div>");
        output.write("</section>");
        output.write("<footer><span>គូព្រេង · " + escape(definition.code()) + " · " + escape(plan.snapshotId()) + "</span><span>បន្ទាត់ហត្ថលេខាទទេសម្រាប់ប្រើប្រាស់ផ្ទៃក្នុង (No implied electronic signature)</span></footer></body></html>");
    }
    private void writeCountChart(Writer output, String title, List<Map<String,Object>> points) throws IOException {
        if (points.isEmpty()) return;
        double maximum=points.stream().mapToDouble(point -> ((Number)point.get("count")).doubleValue()).max().orElse(1);
        maximum=Math.max(1,maximum);
        // Twelve bars per figure keeps charts within an A4 page; every point is retained.
        for (int start=0;start<points.size();start+=12) {
            var selected=points.subList(start,Math.min(start+12,points.size()));
            output.write("<h2>"+escape(title)+"</h2><svg role=\"img\" aria-label=\""+escape(title)+"\" viewBox=\"0 0 700 "+(35+selected.size()*28)+"\" style=\"break-inside:avoid\"><title>"+escape(title)+"</title>");
            for(int i=0;i<selected.size();i++) {
                var point=selected.get(i);int y=15+i*28;
                String label=Objects.toString(point.get("period"),Objects.toString(point.get("label"),"—"))+" "+Objects.toString(point.get("currency"),"");
                double count=((Number)point.get("count")).doubleValue();
                output.write("<text x=\"0\" y=\""+(y+14)+"\" font-size=\"11\" fill=\"#27342d\">"+escape(label)+"</text><rect x=\"240\" y=\""+y+"\" width=\""+(380*count/maximum)+"\" height=\"18\" rx=\"3\" fill=\"#154230\"/><text x=\"635\" y=\""+(y+14)+"\" font-size=\"11\" font-weight=\"bold\" fill=\"#18211c\">"+escape(point.get("count"))+"</text>");
            }
            output.write("</svg>");
        }
    }
    private void writeSummaryHtml(Writer output, Map<String,Object> summary) throws IOException {
        output.write("<section><h2>សង្ខេបលទ្ធផល / Summary</h2><dl class=\"summary-grid\">");
        for (var item : summary.entrySet()) {
            if (item.getValue() instanceof Map<?,?> map) {
                boolean isCash = item.getKey().contains("confirmedReceipts");
                for (var value : map.entrySet()) {
                    output.write("<div class=\"summary-card" + (isCash ? " is-cash" : "") + "\"><dt>" + escape(summaryLabelKm(item.getKey())) + " (" + escape(value.getKey()) + ")</dt><dd>" + escape(value.getValue()) + " " + escape(value.getKey()) + "</dd></div>");
                }
            } else if (!(item.getValue() instanceof List<?>)) {
                Object value=item.getValue();
                if(value instanceof Number && (item.getKey().endsWith("Rate") || item.getKey().equals("periodGrowth"))) value=new java.math.BigDecimal(value.toString()).multiply(java.math.BigDecimal.valueOf(100)).setScale(2,java.math.RoundingMode.HALF_UP).stripTrailingZeros().toPlainString()+"%";
                output.write("<div class=\"summary-card\"><dt>" + escape(summaryLabelKm(item.getKey())) + "</dt><dd>" + (value == null ? "—" : escape(value)) + "</dd></div>");
            }
        }
        output.write("</dl></section>");
    }
    private String summaryLabelKm(String key) {
        String code=key.replace("ByCurrency","");if(code.equals("pendingValue")) code="pendingOrderValue";
        final String metricCode=code;
        return AdminReportCatalog.METRICS.stream().filter(metric -> metric.code().equals(metricCode)).findFirst()
            .map(m -> m.labelKm() + " · " + m.labelEn())
            .orElse(key.replaceAll("([a-z])([A-Z])","$1 $2"));
    }
}
