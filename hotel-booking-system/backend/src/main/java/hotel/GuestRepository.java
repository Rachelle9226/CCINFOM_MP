package hotel;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public class GuestRepository {
    public int findOrCreate(Connection connection, String firstName, String lastName, String contactNumber,
            String email, String nationality) throws SQLException {
        // reuse an existing guest ID without replacing their profile
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT guest_id FROM guest_profile WHERE email = ?")) {
            statement.setString(1, email);
            try (ResultSet results = statement.executeQuery()) {
                if (results.next()) return results.getInt("guest_id");
            }
        }
        // no matching email, so create the guest on the booking's connection
        String sql = "INSERT INTO guest_profile (first_name, last_name, contact_num, email, nationality) VALUES (?, ?, ?, ?, ?)";
        try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setString(1, firstName);
            statement.setString(2, lastName);
            statement.setString(3, contactNumber);
            statement.setString(4, email);
            statement.setString(5, nationality);
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) throw new SQLException("Guest ID was not returned.");
                return keys.getInt(1);
            }
        }
    }
}
