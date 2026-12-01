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

    public void handle(HttpExchange exchange) throws IOException {
        if (!exchange.getRequestURI().getPath().equals("/api/meta")) {
            JsonResponse.send(exchange, 404, Map.of("error", "Endpoint not found."));
            return;
        }
        if (!exchange.getRequestMethod().equals("GET")) {
            JsonResponse.send(exchange, 405, Map.of("error", "Method not supported."));
            return;
        }
        try (Connection connection = this.database.openConnection()) {
            if (!connection.isValid(2)) {
                throw new SQLException("Database connection is not valid.");
            }
            JsonResponse.send(exchange, 200, Map.of("database_connected", true));
        } catch (SQLException exception) {
            System.err.println("Unable to connect to the database: " + exception.getSQLState());
            JsonResponse.send(exchange, 503, Map.of("error", "Unable to connect to the database."));
        }
    }
}
