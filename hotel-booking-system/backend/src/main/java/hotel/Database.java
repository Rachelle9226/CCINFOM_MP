package hotel;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class Database {
    private final String url;
    private final String username;
    private final String password;

    public Database(String url, String username, String password) {
        this.url = url;
        this.username = username;
        this.password = password;
        if (url.startsWith("jdbc:mysql:")) {
            try {
                Class.forName("com.mysql.cj.jdbc.Driver");
            } catch (ClassNotFoundException exception) {
                throw new IllegalStateException("MySQL JDBC driver is not available.", exception);
            }
        }
    }

    public Connection openConnection() throws SQLException {
        return DriverManager.getConnection(this.url, this.username, this.password);
    }
}
