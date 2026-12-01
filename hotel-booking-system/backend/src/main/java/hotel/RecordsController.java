package hotel;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.Map;

public class RecordsController implements HttpHandler {
    private final BookingRepository bookings;
    private final BookingManager manager;

    public RecordsController(Database database) {
        this.bookings = new BookingRepository(database);
        this.manager = new BookingManager(database);
    }

    public void handle(HttpExchange exchange) throws IOException {
        Map<String, String> parameters = QueryParameters.parse(exchange.getRequestURI().getRawQuery());
        String path = exchange.getRequestURI().getPath();
        Map<String, Object> response = new LinkedHashMap<>();
        try {
            // read and validate the JSON before calling the booking transaction
            if (path.equals("/api/transactions/book-room") && exchange.getRequestMethod().equals("POST")) {
                JsonNode body = RequestValidation.readObject(exchange);
                int code = this.manager.createBooking(
                        RequestValidation.requiredText(body, "first_name", 45),
                        RequestValidation.requiredText(body, "last_name", 45),
                        RequestValidation.requiredText(body, "contact_num", 45),
                        RequestValidation.requiredText(body, "email", 254),
                        RequestValidation.requiredText(body, "nationality", 10),
                        RequestValidation.positiveInteger(body, "num_occupants"),
                        RequestValidation.requiredDate(body, "date_check_in"),
                        RequestValidation.requiredDate(body, "date_check_out"),
                        RequestValidation.positiveInteger(body, "room_num"));
                JsonResponse.send(exchange, 201, Map.of("booking_code", code, "message", "Booking created. Create a bill before adding room service."));
                return;
            } else if (path.equals("/api/bookings") && exchange.getRequestMethod().equals("GET")) {
                // blank date bounds mean load all bookings
                String start = parameters.getOrDefault("start_date", "").trim();
                String end = parameters.getOrDefault("end_date", "").trim();
                if (!start.isEmpty() && !end.isEmpty() && LocalDate.parse(end).isBefore(LocalDate.parse(start))) {
                    throw new IllegalArgumentException("End date must not precede the start date.");
                }
                response.put("records", this.bookings.findBookings(start, end));
            } else {
                // booking PUT and DELETE are not implemented here yet
                JsonResponse.send(exchange, 404, Map.of("error", "Endpoint not found."));
                return;
            }
            JsonResponse.send(exchange, 200, response);
        } catch (JsonProcessingException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", "Invalid JSON request."));
        } catch (DateTimeParseException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", "Dates must be valid calendar dates in YYYY-MM-DD format."));
        } catch (IllegalArgumentException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", exception.getMessage()));
        } catch (SQLException exception) {
            // constraint conflicts get 409; other database errors get 503
            if (exception.getSQLState() != null && exception.getSQLState().startsWith("23")) {
                JsonResponse.send(exchange, 409, Map.of("error", "The guest profile or booking conflicts with another record. Please retry."));
                return;
            }
            System.err.println("Unable to read records: " + exception.getSQLState());
            JsonResponse.send(exchange, 503, Map.of("error", "Unable to load records from the database."));
        }
    }
}
