package hotel;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
import java.util.NoSuchElementException;

public class RoomServiceController implements HttpHandler {
    private final RoomServiceRepository repository;
    private final RoomServiceManager manager;

    public RoomServiceController(Database database) {
        this.repository = new RoomServiceRepository(database);
        this.manager = new RoomServiceManager(database);
    }

    public void handle(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();
        try {
            if (path.equals("/api/room-services") && method.equals("GET")) {
                String type = QueryParameters.parse(exchange.getRequestURI().getRawQuery()).getOrDefault("request_type", "").trim();
                JsonResponse.send(exchange, 200, Map.of("records", this.repository.findRequests(type), "request_types", this.repository.findRequestTypes()));
            } else if (path.equals("/api/room-services") && method.equals("POST")) {
                JsonNode body = RequestValidation.readObject(exchange);
                this.manager.createRequest(RequestValidation.positiveInteger(body, "booking_code"),
                        RequestValidation.requiredText(body, "request_type", 45),
                        RequestValidation.nonnegativeMoney(body, "request_fee"),
                        RequestValidation.requiredText(body, "request_status", 10),
                        RequestValidation.requiredDate(body, "request_date"));
                JsonResponse.send(exchange, 201, Map.of("message", "Room service request created and fee added to the bill."));
            } else if (path.matches("/api/room-services/[0-9]+") && method.equals("PUT")) {
                int id = Integer.parseInt(path.substring(path.lastIndexOf('/') + 1));
                if (id <= 0) throw new IllegalArgumentException("Request ID must be positive.");
                JsonNode body = RequestValidation.readObject(exchange);
                this.manager.updateRequest(id, RequestValidation.positiveInteger(body, "booking_code"),
                        RequestValidation.requiredText(body, "request_type", 45),
                        RequestValidation.nonnegativeMoney(body, "request_fee"),
                        RequestValidation.requiredText(body, "request_status", 10),
                        RequestValidation.requiredDate(body, "request_date"));
                JsonResponse.send(exchange, 200, Map.of("message", "Room service request updated. The existing bill charge is unchanged."));
            } else if (path.matches("/api/room-services/[0-9]+") && method.equals("DELETE")) {
                int id = Integer.parseInt(path.substring(path.lastIndexOf('/') + 1));
                if (id <= 0) throw new IllegalArgumentException("Request ID must be positive.");
                this.manager.deleteRequest(id, null, false);
                JsonResponse.send(exchange, 200, Map.of("message", "Room service request deleted. The charge remains on the bill."));
            } else if (path.equals("/api/transactions/room-services-by-room") && method.equals("GET")) {
                String value = QueryParameters.parse(exchange.getRequestURI().getRawQuery()).getOrDefault("room_num", "");
                int number;
                try { number = Integer.parseInt(value); } catch (NumberFormatException exception) {
                    throw new IllegalArgumentException("Room number must be a positive whole number.");
                }
                if (number <= 0) throw new IllegalArgumentException("Room number must be a positive whole number.");
                JsonResponse.send(exchange, 200, Map.of("services", this.repository.findRequestsByRoom(number)));
            } else if (path.equals("/api/transactions/cancel-room-service") && method.equals("POST")) {
                JsonNode body = RequestValidation.readObject(exchange);
                this.manager.deleteRequest(RequestValidation.positiveInteger(body, "request_id"),
                        RequestValidation.positiveInteger(body, "booking_code"), true);
                JsonResponse.send(exchange, 200, Map.of("message", "Room service request cancelled. The charge remains on the bill."));
            } else {
                JsonResponse.send(exchange, 404, Map.of("error", "Endpoint not found."));
            }
        } catch (JsonProcessingException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", "Invalid JSON request."));
        } catch (NoSuchElementException exception) {
            JsonResponse.send(exchange, 404, Map.of("error", exception.getMessage()));
        } catch (IllegalArgumentException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", exception.getMessage()));
        } catch (SQLException exception) {
            System.err.println("Unable to process room service: " + exception.getSQLState());
            JsonResponse.send(exchange, 503, Map.of("error", "Unable to process room service request."));
        }
    }
}
