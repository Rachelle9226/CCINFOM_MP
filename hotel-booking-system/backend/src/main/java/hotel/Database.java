package hotel;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class Database {
    private final String url;
    private final String username;
    private final String password;

    public Database(String url, String username, String password) {
        // Store the connection settings so each repository or manager can open
        // a fresh JDBC connection when it needs to access the database.
        this.url = url;
        this.username = username;
        this.password = password;

        // MySQL requires its JDBC driver to be available before a connection
        // can be opened. Other JDBC URL types can use their own drivers.
        if (url.startsWith("jdbc:mysql:")) {
            try {
                Class.forName("com.mysql.cj.jdbc.Driver");
            } catch (ClassNotFoundException exception) {
                // Fail early with a clear message instead of waiting for a
                // less specific error when DriverManager is called later.
                throw new IllegalStateException(
                        "MySQL JDBC driver is not available.",
                        exception
                );
            }
        }
    }

    public Connection openConnection() throws SQLException {
        // Return a new connection for the caller. Methods that use it are
        // responsible for closing it, normally through try-with-resources.
        return DriverManager.getConnection(this.url, this.username, this.password);
    }
}
