package com.koupreng.backend.telegram.infrastructure;

import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.Map;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

@Component
public class TelegramBotTransport {
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final JsonMapper mapper=JsonMapper.builder().build();
    public boolean call(String token,String method,Map<String,?> payload){
        if(token==null||token.isBlank())return false;
        try{
            var request=HttpRequest.newBuilder(URI.create("https://api.telegram.org/bot"+token+"/"+method))
                    .timeout(Duration.ofSeconds(5)).header("Content-Type","application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(payload))).build();
            var response=client.send(request,HttpResponse.BodyHandlers.ofString());
            var body=mapper.readTree(response.body());
            return response.statusCode()==200 && body.path("ok").asBoolean(false)
                    || method.equals("editMessageText") && body.path("description").asString("").contains("message is not modified");
        }catch(InterruptedException interrupted){Thread.currentThread().interrupt();return false;}
        catch(java.io.IOException|RuntimeException unavailable){return false;} // Never log URLs containing credentials.
    }
}
