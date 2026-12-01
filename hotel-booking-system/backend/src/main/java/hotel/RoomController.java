package hotel;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.Map;

public class RoomController implements HttpHandler {
    private final RoomRepository roomRepository;
    private final RoomAvailability availability;

    public RoomController(RoomRepository roomRepository, Database database) {
        this.roomRepository = roomRepository;
        this.availability = new RoomAvailability(database);
    }

    public void handle(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();
        try {
            if (path.equals("/api/rooms/available") && method.equals("GET")) {
                Map<String, String> parameters = QueryParameters.parse(exchange.getRequestURI().getRawQuery());
                String type = parameters.getOrDefault("room_type", "").trim();
                int occupants;
                try { occupants = Integer.parseInt(parameters.getOrDefault("num_occupants", "")); }
                catch (NumberFormatException exception) { throw new IllegalArgumentException("Occupants must be a positive whole number."); }
                LocalDate checkIn = LocalDate.parse(parameters.getOrDefault("date_check_in", ""));
                LocalDate checkOut = LocalDate.parse(parameters.getOrDefault("date_check_out", ""));
                JsonResponse.send(exchange, 200, Map.of("records", this.availability.findAvailable(type, occupants, checkIn, checkOut)));
            } else if (path.equals("/api/rooms") && method.equals("GET")) {
                String type = QueryParameters.parse(exchange.getRequestURI().getRawQuery()).getOrDefault("room_type", "").trim();
                Map<String, Object> response = new LinkedHashMap<>();
                response.put("records", this.roomRepository.findRooms(type));
                response.put("room_types", this.roomRepository.findRoomTypes());
                JsonResponse.send(exchange, 200, response);
            } else if (path.equals("/api/rooms") && method.equals("POST")) {
                saveRoom(exchange, null);
            } else if (path.matches("/api/rooms/[0-9]+") && method.equals("PUT")) {
                saveRoom(exchange, parseRoomNumber(path));
            } else if (path.matches("/api/rooms/[0-9]+") && method.equals("DELETE")) {
                int number = parseRoomNumber(path);
                if (this.roomRepository.deleteRoom(number)) {
                    JsonResponse.send(exchange, 200, Map.of("message", "Room deleted."));
                } else {
                    JsonResponse.send(exchange, 404, Map.of("error", "Room not found."));
                }
            } else {
                JsonResponse.send(exchange, 404, Map.of("error", "Endpoint not found."));
            }
        } catch (JsonProcessingException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", "Invalid JSON request."));
        } catch (DateTimeParseException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", "Dates must be valid calendar dates in YYYY-MM-DD format."));
        } catch (IllegalArgumentException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", exception.getMessage()));
        } catch (SQLException exception) {
            if (exception.getSQLState() != null && exception.getSQLState().startsWith("23")) {
                JsonResponse.send(exchange, 409, Map.of("error", "The room already exists or is referenced by another record."));
            } else {
                System.err.println("Unable to update room inventory: " + exception.getSQLState());
                JsonResponse.send(exchange, 503, Map.of("error", "Unable to access room inventory."));
            }
        }
    }

    private int parseRoomNumber(String path) {
        try {
            int number = Integer.parseInt(path.substring(path.lastIndexOf('/') + 1));
            if (number <= 0) throw new NumberFormatException();
            return number;
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException("Room number must be a positive whole number.");
        }
    }

    private void saveRoom(HttpExchange exchange, Integer existingNumber) throws IOException, SQLException {
        JsonNode body = RequestValidation.readObject(exchange);
        int number = existingNumber == null ? RequestValidation.positiveInteger(body, "room_num") : existingNumber;
        String type = RequestValidation.requiredText(body, "room_type", 45);
        int capacity = RequestValidation.positiveInteger(body, "max_capacity");
        BigDecimal rate = RequestValidation.nonnegativeMoney(body, "base_rate");
        String status = RequestValidation.requiredText(body, "room_status", 45);
        boolean saved = existingNumber == null
                ? this.roomRepository.createRoom(number, type, capacity, rate, status)
                : this.roomRepository.updateRoom(number, type, capacity, rate, status);
        if (!saved) {
            JsonResponse.send(exchange, 404, Map.of("error", "Room not found."));
            return;
        }
        JsonResponse.send(exchange, existingNumber == null ? 201 : 200,
                Map.of("message", existingNumber == null ? "Room created." : "Room updated."));
    }
}
