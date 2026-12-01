package hotel;

public class DatabaseConfig {
    private final String url;
    private final String username;
    private final String password;

    public DatabaseConfig() {
        this.url = environmentOrDefault("DB_URL", "jdbc:mysql://127.0.0.1:3306/hotel_management");
        this.username = environmentOrDefault("DB_USER", "root");
        this.password = requireEnvironment("DB_PASSWORD");
    }

    private String environmentOrDefault(String name, String defaultValue) {
        String value = System.getenv(name);
        return value == null || value.isBlank() ? defaultValue : value;
    }

    private String requireEnvironment(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(name + " must be set before starting the application.");
        }
        return value;
    }

    public Database createDatabase() {
        return new Database(this.url, this.username, this.password);
    }
}
