package hotel;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.Map;

public class MetaController implements HttpHandler {
    private final Database database;

    public MetaController(Database database) {
        this.database = database;
    }

    // processes an incoming HTTP exchange and throw an exception during request/response handling.
    public void handle(HttpExchange exchange) throws IOException {
        // Checks the request's URL path is not exactly as /api/meta
        if (!exchange.getRequestURI().getPath().equals("/api/meta")) {
            // path does not match /api/meta
            JsonResponse.send(exchange, 404, Map.of("error", "Endpoint not found."));
            return;
        }
        // Checks if HTTP request method is anything other than "GET"
        if (!exchange.getRequestMethod().equals("GET")) {
            JsonResponse.send(exchange, 405, Map.of("error", "Method not supported."));
            return;
        }
        try (Connection connection = this.database.openConnection()) {
            // tests if the database connection is still active and responsive upto 2 seconds.
            if (!connection.isValid(2)) {
                throw new SQLException("Database connection is not valid.");
            }
            // if hte database connection if active
            JsonResponse.send(exchange, 200, Map.of("database_connected", true));
        } catch (SQLException exception) {
            // Checks for SQLExceptions, the logs the SQL state code to standard error for server-side diagnostics
            System.err.println("Unable to connect to the database: " + exception.getSQLState());
            // sends an error response indicating the database cannot be reached.
            JsonResponse.send(exchange, 503, Map.of("error", "Unable to connect to the database."));
        }
    }
}
