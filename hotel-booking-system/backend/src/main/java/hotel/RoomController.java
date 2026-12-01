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

    // Intializes RoomController with RoomRepository for room data and RoomAvailability instance baked by the Database.
    public RoomController(RoomRepository roomRepository, Database database) {
        this.roomRepository = roomRepository;
        this.availability = new RoomAvailability(database);
    }

    // Entry point that processes an incoming HTTP request. May also throw an IOExeption during network operations.
    public void handle(HttpExchange exchange) throws IOException {
        // Extracts the URL path without the query string.
        String path = exchange.getRequestURI().getPath();
        // gets the HTTP request method (GET, POST, DELETE, etc.)
        String method = exchange.getRequestMethod();
        
        try {
            // Request used to search for open rooms
            if (path.equals("/api/rooms/available") && method.equals("GET")) {
                Map<String, String> parameters = QueryParameters.parse(exchange.getRequestURI().getRawQuery());
                String type = parameters.getOrDefault("room_type", "").trim();
                int occupants;
                // Converts num_occupants from text to integer.
                try { 
                    occupants = Integer.parseInt(parameters.getOrDefault("num_occupants", "")); 
                }
                // Throws an error if the the number of occupants are missing or not a valid integer.
                catch (NumberFormatException exception) { 
                    throw new IllegalArgumentException("Occupants must be a positive whole number."); 
                }

                LocalDate checkIn = LocalDate.parse(parameters.getOrDefault("date_check_in", ""));
                LocalDate checkOut = LocalDate.parse(parameters.getOrDefault("date_check_out", ""));

                // Queries the available rooms and sends back an OK JSON respnsoe containing the matching records.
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
                // Parses the room number form the URL Path.
                int number = parseRoomNumber(path);
                
                // Checks if the room is deleted, or not found.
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

    // Extracts the number from the end of a URL path string, then verifies if it's a postive whole number.
    // If not, it throws an error.
    private int parseRoomNumber(String path) {
        try {
            int number = Integer.parseInt(path.substring(path.lastIndexOf('/') + 1));
            // does not accept zeroes and negative numbers.
            if (number <= 0) throw new NumberFormatException();
            return number;
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException("Room number must be a positive whole number.");
        }
    }

    // Creates/ updates a new room from a JSON HTTP request body. 
    private void saveRoom(HttpExchange exchange, Integer existingNumber) throws IOException, SQLException {
        JsonNode body = RequestValidation.readObject(exchange);
        int number = existingNumber == null ? RequestValidation.positiveInteger(body, "room_num") : existingNumber;
        String type = RequestValidation.requiredText(body, "room_type", 45);
        int capacity = RequestValidation.positiveInteger(body, "max_capacity");
        BigDecimal rate = RequestValidation.nonnegativeMoney(body, "base_rate");
        String status = RequestValidation.requiredText(body, "room_status", 45);
        //conditional assignment to store whether the database create or update operation succeeded.
        boolean saved = existingNumber == null
                // if null, insert a new room record.
                ? this.roomRepository.createRoom(number, type, capacity, rate, status)
                // if existingNumber is provided, this modifies the room record
                : this.roomRepository.updateRoom(number, type, capacity, rate, status);
        // checks if the repo reported that no record was created or updated.
        if (!saved) {
            JsonResponse.send(exchange, 404, Map.of("error", "Room not found."));
            return;
        }
        // Sends response 201 = created for a new room, or 200 = for an updated room.
        JsonResponse.send(exchange, existingNumber == null ? 201 : 200,
                Map.of("message", existingNumber == null ? "Room created." : "Room updated."));
    }
}
