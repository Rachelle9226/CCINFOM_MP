package hotel;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Map;

public class ReportController implements HttpHandler {
    private final InventoryReport inventory;
    private final ServiceReport services;
    private final BookingReport bookings;
    private final BillingReport billing;

    public ReportController(Database database) {
        this.inventory = new InventoryReport(database);
        this.services = new ServiceReport(database);
        this.bookings = new BookingReport(database);
        this.billing = new BillingReport(database);
    }

    public void handle(HttpExchange exchange) throws IOException {
        if (!exchange.getRequestMethod().equals("GET")) {
            JsonResponse.send(exchange, 405, Map.of("error", "Method not supported."));
            return;
        }
        Map<String, String> params = QueryParameters.parse(exchange.getRequestURI().getRawQuery());
        try {
            String path = exchange.getRequestURI().getPath();
            Map<String, Object> report;
            if (path.equals("/api/reports/room-inventory")) {
                int year = readYear(params);
                int month = readNumber(params, "month", 1, 12);
                report = this.inventory.generate(readText(params, "room_type"), year, month);
            } else if (path.equals("/api/reports/room-service")) {
                report = this.services.generate(readText(params, "request_type"),
                        LocalDate.parse(readText(params, "start_date")), LocalDate.parse(readText(params, "end_date")));
            } else if (path.equals("/api/reports/booking-record")) {
                report = this.bookings.generate(readYear(params));
            } else if (path.equals("/api/reports/guest-billing")) {
                report = this.billing.generate(readText(params, "room_type"), readYear(params));
            } else {
                JsonResponse.send(exchange, 404, Map.of("error", "Report not found."));
                return;
            }
            JsonResponse.send(exchange, 200, report);
        } catch (DateTimeParseException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", "Enter valid calendar dates in YYYY-MM-DD format."));
        } catch (IllegalArgumentException exception) {
            JsonResponse.send(exchange, 400, Map.of("error", exception.getMessage()));
        } catch (SQLException exception) {
            System.err.println("Unable to generate report: " + exception.getSQLState());
            JsonResponse.send(exchange, 503, Map.of("error", "Unable to generate report from the database."));
        }
    }

    private int readYear(Map<String, String> params) {
        return readNumber(params, "year", 1900, 2100);
    }

    private int readNumber(Map<String, String> params, String name, int minimum, int maximum) {
        try {
            int value = Integer.parseInt(params.getOrDefault(name, ""));
            if (value >= minimum && value <= maximum) return value;
        } catch (NumberFormatException exception) {
        }
        throw new IllegalArgumentException(name + " must be between " + minimum + " and " + maximum + ".");
    }

    private String readText(Map<String, String> params, String name) {
        String value = params.getOrDefault(name, "").trim();
        if (value.isEmpty() || value.length() > 45) throw new IllegalArgumentException(name + " is required.");
        return value;
    }
}
