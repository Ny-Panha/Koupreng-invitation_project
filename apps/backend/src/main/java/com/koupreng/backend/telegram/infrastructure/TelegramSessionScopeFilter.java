package com.koupreng.backend.telegram.infrastructure;

import com.koupreng.backend.telegram.application.TelegramMiniSessions;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

/** A Mini App token cannot become a general website/admin bearer token. */
public final class TelegramSessionScopeFilter extends OncePerRequestFilter {
    private final TelegramMiniSessions sessions;
    public TelegramSessionScopeFilter(TelegramMiniSessions sessions) { this.sessions=sessions; }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var auth=SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken token && token.getToken().hasClaim("telegram_context")) {
            String context=token.getToken().getClaimAsString("telegram_context");
            String id=token.getToken().getClaimAsString("telegram_session");
            String path=request.getRequestURI().substring(request.getContextPath().length());
            boolean allowed=("USER".equals(context) || "ADMIN".equals(context))
                    && path.startsWith("/api/v1/telegram/experience/"+context.toLowerCase(java.util.Locale.ROOT)+"/")
                    && id != null && sessions.active(id,context,token.getName());
            if (!allowed) { response.sendError(403); return; }
        }
        chain.doFilter(request,response);
    }
}
