package com.koupreng.backend.shared.config;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.Address;
import jakarta.mail.BodyPart;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.Multipart;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.mail.MailException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessagePreparator;

/**
 * Provides an HTTPS-based {@link JavaMailSender} backed by Resend (https://api.resend.com/emails)
 * when {@code RESEND_API_KEY} is configured, bypassing blocked outbound SMTP ports on PaaS hosts.
 */
@Configuration
public class ResendMailConfig {

    @Bean
    @Primary
    @ConditionalOnExpression("!'${app.mail.resend.api-key:${RESEND_API_KEY:}}'.trim().isEmpty()")
    public JavaMailSender resendJavaMailSender(
            ObjectMapper objectMapper,
            @Value("${app.mail.resend.api-key:${RESEND_API_KEY:}}") String apiKey,
            @Value("${app.mail.resend.from:${RESEND_FROM_EMAIL:Koupreng <onboarding@resend.dev>}}") String defaultFrom
    ) {
        return new ResendJavaMailSender(objectMapper, apiKey.trim(), defaultFrom.trim());
    }

    static class ResendJavaMailSender implements JavaMailSender {

        private static final Logger log = LoggerFactory.getLogger(ResendJavaMailSender.class);
        private static final URI RESEND_ENDPOINT = URI.create("https://api.resend.com/emails");

        private final ObjectMapper objectMapper;
        private final String apiKey;
        private final String defaultFrom;
        private final HttpClient httpClient;

        ResendJavaMailSender(ObjectMapper objectMapper, String apiKey, String defaultFrom) {
            this.objectMapper = objectMapper;
            this.apiKey = apiKey;
            this.defaultFrom = (defaultFrom == null || defaultFrom.isBlank())
                    ? "Koupreng <onboarding@resend.dev>"
                    : defaultFrom;
            this.httpClient = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(10))
                    .build();
        }

        @Override
        public MimeMessage createMimeMessage() {
            return new MimeMessage((Session) null);
        }

        @Override
        public MimeMessage createMimeMessage(InputStream contentStream) throws MailException {
            try {
                return new MimeMessage((Session) null, contentStream);
            } catch (MessagingException ex) {
                throw new MailSendException("Failed to parse MimeMessage", ex);
            }
        }

        @Override
        public void send(SimpleMailMessage simpleMessage) throws MailException {
            send(new SimpleMailMessage[]{simpleMessage});
        }

        @Override
        public void send(SimpleMailMessage... simpleMessages) throws MailException {
            for (SimpleMailMessage msg : simpleMessages) {
                if (msg == null || msg.getTo() == null || msg.getTo().length == 0) {
                    continue;
                }
                Map<String, Object> payload = new LinkedHashMap<>();
                payload.put("from", defaultFrom);
                payload.put("to", List.of(msg.getTo()));
                payload.put("subject", msg.getSubject() == null ? "" : msg.getSubject());
                payload.put("text", msg.getText() == null ? "" : msg.getText());
                postToResend(payload);
            }
        }

        @Override
        public void send(MimeMessage mimeMessage) throws MailException {
            send(new MimeMessage[]{mimeMessage});
        }

        @Override
        public void send(MimeMessage... mimeMessages) throws MailException {
            for (MimeMessage msg : mimeMessages) {
                if (msg == null) {
                    continue;
                }
                try {
                    Address[] recipients = msg.getRecipients(Message.RecipientType.TO);
                    if (recipients == null || recipients.length == 0) {
                        continue;
                    }
                    List<String> toList = new ArrayList<>();
                    for (Address address : recipients) {
                        toList.add(address.toString());
                    }
                    Map<String, Object> payload = new LinkedHashMap<>();
                    payload.put("from", defaultFrom);
                    payload.put("to", toList);
                    payload.put("subject", msg.getSubject() == null ? "" : msg.getSubject());
                    extractBody(msg.getContent(), msg.getContentType(), payload);
                    if (!payload.containsKey("html") && !payload.containsKey("text")) {
                        payload.put("text", "");
                    }
                    postToResend(payload);
                } catch (MessagingException | IOException ex) {
                    throw new MailSendException("Failed to extract MimeMessage content for Resend", ex);
                }
            }
        }

        @Override
        public void send(MimeMessagePreparator mimeMessagePreparator) throws MailException {
            send(new MimeMessagePreparator[]{mimeMessagePreparator});
        }

        @Override
        public void send(MimeMessagePreparator... mimeMessagePreparators) throws MailException {
            for (MimeMessagePreparator preparator : mimeMessagePreparators) {
                try {
                    MimeMessage msg = createMimeMessage();
                    preparator.prepare(msg);
                    send(msg);
                } catch (Exception ex) {
                    throw new MailSendException("Failed to prepare MimeMessage for Resend", ex);
                }
            }
        }

        private void extractBody(Object content, String contentType, Map<String, Object> payload)
                throws MessagingException, IOException {
            if (content instanceof String text) {
                if (contentType != null && contentType.toLowerCase().contains("text/html")) {
                    payload.put("html", text);
                } else {
                    payload.put("text", text);
                }
                return;
            }
            if (content instanceof Multipart multipart) {
                for (int i = 0; i < multipart.getCount(); i++) {
                    BodyPart part = multipart.getBodyPart(i);
                    extractBody(part.getContent(), part.getContentType(), payload);
                }
            }
        }

        private void postToResend(Map<String, Object> payload) {
            try {
                String json = objectMapper.writeValueAsString(payload);
                HttpRequest request = HttpRequest.newBuilder(RESEND_ENDPOINT)
                        .timeout(Duration.ofSeconds(15))
                        .header("Authorization", "Bearer " + apiKey)
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(json))
                        .build();

                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() < 200 || response.statusCode() >= 300) {
                    log.warn("Resend API returned status {}: {}", response.statusCode(), response.body());
                    throw new MailSendException("Resend API error status=" + response.statusCode());
                }
                log.info("Email sent via Resend API (status={})", response.statusCode());
            } catch (MailException ex) {
                throw ex;
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw new MailSendException("Interrupted while sending email via Resend API", ex);
            } catch (Exception ex) {
                throw new MailSendException("Failed to send email via Resend API", ex);
            }
        }
    }
}
