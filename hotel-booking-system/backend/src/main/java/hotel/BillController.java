package hotel;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Map;
import java.util.NoSuchElementException;

// Handles HTTP requests for /api/bills endpoints
public class BillController implements HttpHandler {
    private final BillingRepository repository;
    private final BillCreationService billCreation;
    
    // Initializes data access and bill creation dependencies from the shared database
    public BillController(Database database) {
        this.repository = new BillingRepository(database);
        this.billCreation = new BillCreationService(database);
    }
    public void handle(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();
        try {
            if (path.equals("/api/bills") && method.equals("GET")) {
                String status = QueryParameters.parse(exchange.getRequestURI().getRawQuery()).getOrDefault("billing_status", "").trim();
                JsonResponse.send(exchange, 200, Map.of("records", this.repository.findBills(status)));
            } else if (path.equals("/api/bills") && method.equals("POST")) {
                JsonNode body = RequestValidation.readObject(exchange);
                String paidDate = RequestValidation.optionalText(body, "date_paid", 10);
                LocalDate datePaid = paidDate == null ? null : LocalDate.parse(paidDate);
                this.billCreation.createBill(RequestValidation.positiveInteger(body, "booking_code"),
                        RequestValidation.nonnegativeMoney(body, "incidental_fees"),
                        RequestValidation.nonnegativeMoney(body, "amount_paid"),
                        RequestValidation.optionalText(body, "payment_method", 45),
                        RequestValidation.requiredText(body, "billing_status", 45),
                        RequestValidation.requiredDate(body, "date_issued"), datePaid);
                JsonResponse.send(exchange, 201, Map.of("message", "Bill created."));
            } else {
                JsonResponse.send(exchange, 404, Map.of("error", "Endpoint not found."));
            }
        } catch (JsonProcessingException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", "Invalid JSON request."));
        } catch (DateTimeParseException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", "Date paid must be a valid calendar date."));
        } catch (NoSuchElementException exception) {
            JsonResponse.send(exchange, 404, Map.of("error", exception.getMessage()));
        } catch (IllegalArgumentException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", exception.getMessage()));
        } catch (SQLException exception) {
            if (exception.getSQLState() != null && exception.getSQLState().startsWith("23")) {
                JsonResponse.send(exchange, 409, Map.of("error", "This booking already has a bill or references an invalid record."));
            } else {
                System.err.println("Unable to access billing: " + exception.getSQLState());
                JsonResponse.send(exchange, 503, Map.of("error", "Unable to access billing records."));
            }
        }
    }
}
