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
        // The repository handles read-only queries, while the manager handles
        // create, update, and delete operations that may use transactions.
        this.repository = new RoomServiceRepository(database);
        this.manager = new RoomServiceManager(database);
    }

    public void handle(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();

        // Route the request by combining its URL path with its HTTP method.
        // This keeps each endpoint's input handling close to its operation.
        try {
            // GET /api/room-services lists service requests. The optional
            // request_type query parameter filters the table shown by the UI.
            if (path.equals("/api/room-services") && method.equals("GET")) {
                String type = QueryParameters.parse(exchange.getRequestURI().getRawQuery()).getOrDefault("request_type", "").trim();

                // Return both the records and the distinct request types used
                // to populate the frontend's filter and suggestion controls.
                JsonResponse.send(exchange, 200, Map.of(
                        "records", this.repository.findRequests(type),
                        "request_types", this.repository.findRequestTypes()
                ));

            // POST creates a new service request and adds its fee to the bill.
            } else if (path.equals("/api/room-services") && method.equals("POST")) {
                // Parse the request body once, then validate every field before
                // passing typed values to the transactional manager.
                JsonNode body = RequestValidation.readObject(exchange);

                this.manager.createRequest(
                        RequestValidation.positiveInteger(body, "booking_code"),
                        RequestValidation.requiredText(body, "request_type", 45),
                        RequestValidation.nonnegativeMoney(body, "request_fee"),
                        RequestValidation.requiredText(body, "request_status", 10),
                        RequestValidation.requiredDate(body, "request_date")
                );

                JsonResponse.send(exchange, 201, Map.of(
                        "message", "Room service request created and fee added to the bill."
                ));

            // PUT updates an existing request identified by the final URL segment.
            } else if (path.matches("/api/room-services/[0-9]+") && method.equals("PUT")) {
                int id = Integer.parseInt(path.substring(path.lastIndexOf('/') + 1));

                if (id <= 0) {
                    throw new IllegalArgumentException("Request ID must be positive.");
                }

                JsonNode body = RequestValidation.readObject(exchange);

                this.manager.updateRequest(
                        id,
                        RequestValidation.positiveInteger(body, "booking_code"),
                        RequestValidation.requiredText(body, "request_type", 45),
                        RequestValidation.nonnegativeMoney(body, "request_fee"),
                        RequestValidation.requiredText(body, "request_status", 10),
                        RequestValidation.requiredDate(body, "request_date")
                );

                JsonResponse.send(exchange, 200, Map.of(
                        "message", "Room service request updated. The existing bill charge is unchanged."
                ));

            // DELETE performs the regular management-screen deletion. It does
            // not require a booking code and does not block completed requests.
            } else if (path.matches("/api/room-services/[0-9]+") && method.equals("DELETE")) {
                int id = Integer.parseInt(path.substring(path.lastIndexOf('/') + 1));

                if (id <= 0) {
                    throw new IllegalArgumentException("Request ID must be positive.");
                }

                this.manager.deleteRequest(id, null, false);

                JsonResponse.send(exchange, 200, Map.of(
                        "message", "Room service request deleted. The charge remains on the bill."
                ));

            // This transaction endpoint finds service requests belonging to one room.
            } else if (path.equals("/api/transactions/room-services-by-room") && method.equals("GET")) {
                String value = QueryParameters.parse(exchange.getRequestURI().getRawQuery())
                        .getOrDefault("room_num", "");

                int number;

                try {
                    number = Integer.parseInt(value);
                } catch (NumberFormatException exception) {
                    throw new IllegalArgumentException(
                            "Room number must be a positive whole number."
                    );
                }

                if (number <= 0) {
                    throw new IllegalArgumentException(
                            "Room number must be a positive whole number."
                    );
                }

                JsonResponse.send(exchange, 200, Map.of(
                        "services", this.repository.findRequestsByRoom(number)
                ));

            // Cancellation supplies both IDs so the manager can confirm that
            // the request belongs to the selected booking. The true flag also
            // prevents completed requests from being cancelled.
            } else if (path.equals("/api/transactions/cancel-room-service")
                    && method.equals("POST")) {
                JsonNode body = RequestValidation.readObject(exchange);

                this.manager.deleteRequest(
                        RequestValidation.positiveInteger(body, "request_id"),
                        RequestValidation.positiveInteger(body, "booking_code"),
                        true
                );

                JsonResponse.send(exchange, 200, Map.of(
                        "message", "Room service request cancelled. The charge remains on the bill."
                ));

            } else {
                // Any path or method not handled above is an unknown endpoint.
                JsonResponse.send(exchange, 404, Map.of(
                        "error", "Endpoint not found."
                ));
            }
        } catch (JsonProcessingException exception) {
            // Malformed JSON cannot be converted into a request object.
            JsonResponse.send(exchange, 400, Map.of(
                    "error", "Invalid JSON request."
            ));
        } catch (NoSuchElementException exception) {
            // The manager uses this exception when the requested record is absent
            // or does not belong to the booking supplied by the caller.
            JsonResponse.send(exchange, 404, Map.of(
                    "error", exception.getMessage()
            ));
        } catch (IllegalArgumentException exception) {
            // Validation failures are client errors, so return HTTP 400.
            JsonResponse.send(exchange, 400, Map.of(
                    "error", exception.getMessage()
            ));
        } catch (SQLException exception) {
            // Database details stay on the server while the browser receives
            // a generic service-unavailable response.
            System.err.println(
                    "Unable to process room service: " + exception.getSQLState()
            );

            JsonResponse.send(exchange, 503, Map.of(
                    "error", "Unable to process room service request."
            ));
        }
    }
}
