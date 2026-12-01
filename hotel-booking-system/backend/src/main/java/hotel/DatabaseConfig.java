package hotel;

public class DatabaseConfig {
    private final String url;
    private final String username;
    private final String password;

    public DatabaseConfig() {
        // Use environment variables for deployment-specific settings while
        // keeping sensible local defaults for the database URL and username.
        this.url = environmentOrDefault(
                "DB_URL",
                "jdbc:mysql://127.0.0.1:3306/hotel_management"
        );
        this.username = environmentOrDefault("DB_USER", "root");

        // The password has no safe default, so the application must receive it
        // through the environment before a database connection is created.
        this.password = requireEnvironment("DB_PASSWORD");
    }

    private String environmentOrDefault(String name, String defaultValue) {
        // Treat both a missing variable and a blank value as "not configured".
        String value = System.getenv(name);
        return value == null || value.isBlank() ? defaultValue : value;
    }

    private String requireEnvironment(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            // Keep the configuration failure explicit so the application does
            // not attempt to connect with an empty database password.
            throw new IllegalStateException(
                    name + " must be set before starting the application."
            );
        }
        return value;
    }

    public Database createDatabase() {
        // Convert the validated settings into the shared database service used
        // by controllers, repositories, and managers.
        return new Database(this.url, this.username, this.password);
    }
}
