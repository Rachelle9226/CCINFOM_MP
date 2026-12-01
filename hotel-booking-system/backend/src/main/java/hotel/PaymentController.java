package hotel;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.Map;
import java.util.NoSuchElementException;

// Controller for payment endpoints: looking up unpaid bills and recording payments
public class PaymentController implements HttpHandler {
    private final BillingRepository billingRepository;
    private final BillingService billingService;

    public PaymentController(Database database) {
        this.billingRepository = new BillingRepository(database);
        this.billingService = new BillingService(database);
    }

    // Routes GET and POST transaction requests and turns exceptions into JSON HTTP responses
    public void handle(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();
        try {
            if (path.equals("/api/transactions/outstanding-bills") && method.equals("GET")) {
                String email = QueryParameters.parse(exchange.getRequestURI().getRawQuery()).getOrDefault("email", "").trim();
                if (email.isEmpty() || email.length() > 254 || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
                    throw new IllegalArgumentException("A valid guest email address is required.");
                }
                JsonResponse.send(exchange, 200, Map.of("bills", this.billingRepository.findOutstandingByEmail(email)));
            } else if (path.equals("/api/transactions/pay-bill") && method.equals("POST")) {
                // Parse and validate request fields, then apply the payment to the bill
                JsonNode body = RequestValidation.readObject(exchange);
                int billingId = RequestValidation.positiveInteger(body, "billing_id");
                BigDecimal amount = RequestValidation.nonnegativeMoney(body, "payment_amount");
                String paymentMethod = RequestValidation.requiredText(body, "payment_method", 45);
                this.billingService.applyPayment(billingId, amount, paymentMethod);
                JsonResponse.send(exchange, 200, Map.of("message", "Payment recorded."));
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
            // Log SQL state internally and return a generic 503 error to the client
            System.err.println("Unable to process payment: " + exception.getSQLState());
            JsonResponse.send(exchange, 503, Map.of("error", "Unable to process payment."));
        }
    }
}
