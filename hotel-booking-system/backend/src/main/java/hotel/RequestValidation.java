package hotel;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public class RequestValidation {
    private static final ObjectMapper mapper = new ObjectMapper();

    public static JsonNode readObject(HttpExchange exchange) throws IOException {
        JsonNode body = mapper.readTree(exchange.getRequestBody());
        if (body == null || !body.isObject()) {
            throw new IllegalArgumentException("A JSON object is required.");
        }
        return body;
    }

    public static String requiredText(JsonNode body, String name, int limit) {
        JsonNode node = body.get(name);
        if (node == null || !node.isTextual() || node.asText().trim().isEmpty()) {
            throw new IllegalArgumentException(name + " is required and must be text.");
        }
        String value = node.asText().trim();
        if (value.length() > limit) {
            throw new IllegalArgumentException(name + " cannot exceed " + limit + " characters.");
        }
        return value;
    }

    public static int positiveInteger(JsonNode body, String name) {
        JsonNode node = body.get(name);
        if (node == null || !(node.isIntegralNumber() || node.isTextual())) {
            throw new IllegalArgumentException(name + " must be a positive whole number.");
        }
        String value = node.asText().trim();
        try {
            if (!value.matches("[0-9]+")) throw new NumberFormatException();
            int number = Integer.parseInt(value);
            if (number <= 0) throw new NumberFormatException();
            return number;
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException(name + " must be a positive whole number.");
        }
    }

    public static BigDecimal nonnegativeMoney(JsonNode body, String name) {
        JsonNode node = body.get(name);
        if (node == null || !node.isNumber()) {
            throw new IllegalArgumentException(name + " must be a nonnegative amount.");
        }
        try {
            BigDecimal amount = node.decimalValue().setScale(2, RoundingMode.UNNECESSARY);
            if (amount.signum() < 0 || amount.precision() > 12) throw new ArithmeticException();
            return amount;
        } catch (ArithmeticException exception) {
            throw new IllegalArgumentException(name + " must be nonnegative with at most two decimal places and ten digits before the decimal.");
        }
    }

    public static LocalDate requiredDate(JsonNode body, String name) {
        String value = requiredText(body, name, 10);
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException(name + " must be a valid date in YYYY-MM-DD format.");
        }
    }

    public static String optionalText(JsonNode body, String name, int limit) {
        JsonNode node = body.get(name);
        if (node == null || node.isNull()) return null;
        if (!node.isTextual()) throw new IllegalArgumentException(name + " must be text.");
        String value = node.asText().trim();
        if (value.isEmpty()) return null;
        if (value.length() > limit) throw new IllegalArgumentException(name + " cannot exceed " + limit + " characters.");
        return value;
    }
}
