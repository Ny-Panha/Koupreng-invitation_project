package com.koupreng.backend.telegram.api;

import com.koupreng.backend.telegram.application.*;
import com.koupreng.backend.shared.exception.ApiException;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

@RestController
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name="bearerAuth")
public class TelegramExperienceController {
    private final TelegramMiniSessions sessions;
    private final TelegramScreens screens;
    private final TelegramPreferences preferences;
    private final TelegramAccounts accounts;
    private final TelegramNativeExperience nativeExperience;
    private final com.koupreng.backend.notification.application.TelegramOwnerService owners;
    public TelegramExperienceController(TelegramMiniSessions sessions,TelegramScreens screens,TelegramPreferences preferences,
            TelegramAccounts accounts,TelegramNativeExperience nativeExperience,com.koupreng.backend.notification.application.TelegramOwnerService owners){
        this.sessions=sessions;this.screens=screens;this.preferences=preferences;this.accounts=accounts;this.nativeExperience=nativeExperience;this.owners=owners;
    }
    private String context(String value){if(!java.util.Set.of("user","admin").contains(value))throw new ApiException(HttpStatus.NOT_FOUND,"Unavailable");return value.toUpperCase(Locale.ROOT);}
    @GetMapping("/api/v1/telegram/experience/{context}/config")
    public ResponseEntity<Map<String,Object>> config(@PathVariable String context){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(screens.publicConfig(context(context)));}
    @PostMapping("/api/v1/telegram/experience/{context}/session")
    public ResponseEntity<Map<String,Object>> exchange(@PathVariable String context,@RequestBody TelegramMiniSessions.Exchange exchange){
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(sessions.exchange(context(context),exchange));
    }
    @GetMapping("/api/v1/telegram/experience/{context}/screen")
    public ResponseEntity<TelegramScreens.Screen> screen(@PathVariable String context,Authentication auth,
            @RequestParam(defaultValue="home")String screen,@RequestParam(defaultValue="0")int page,@RequestParam(defaultValue="0")long eventId,
            @RequestParam(defaultValue="")String ref,@RequestParam(defaultValue="")String search,@RequestParam(defaultValue="")String filter,
            @RequestParam(defaultValue="last7")String range){
        var account=account(context(context),auth);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(screens.load(context(context),account,account.telegramId(),new TelegramScreens.Query(screen,page,eventId,ref,search,filter,range)));
    }
    @PutMapping("/api/v1/telegram/experience/{context}/preferences")
    public ResponseEntity<TelegramPreferences.Preferences> save(@PathVariable String context,Authentication auth,@RequestBody TelegramPreferences.Preferences value){
        var account=account(context(context),auth);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(preferences.save(account.userId(),value));
    }
    @DeleteMapping("/api/v1/telegram/experience/{context}/session")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@PathVariable String context,Authentication auth){sessions.revoke(account(context(context),auth).userId());}
    @PostMapping("/api/v1/telegram/experience/user/disconnect")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void disconnect(Authentication auth){account("USER",auth);owners.disconnect(auth);}
    @PostMapping("/api/v1/internal/telegram/admin-update")
    @io.swagger.v3.oas.annotations.Hidden
    public ResponseEntity<Map<String,Object>> admin(@RequestBody JsonNode update){
        // Internal secret is independently enforced by AdminPaymentSecretFilter before this controller.
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(nativeExperience.enabled()?nativeExperience.receive("ADMIN",update):Map.of());
    }
    private TelegramAccounts.Account account(String context,Authentication auth){
        return accounts.authenticated(context,auth);
    }
}
