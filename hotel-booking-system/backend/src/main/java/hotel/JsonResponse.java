package hotel;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import java.io.IOException;
import java.io.OutputStream;

public class JsonResponse {
    private static final ObjectMapper mapper = new ObjectMapper();

    public static void send(HttpExchange exchange, int status, Object body) throws IOException {
        // convert the data to JSON bytes before setting the response length
        byte[] json = mapper.writeValueAsBytes(body);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(status, json.length);
        // write the response and close the stream when done
        try (OutputStream output = exchange.getResponseBody()) {
            output.write(json);
        }
    }
}
