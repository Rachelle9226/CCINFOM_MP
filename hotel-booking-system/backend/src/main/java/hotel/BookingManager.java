package hotel;

import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.Set;

public class BookingManager {
    private final Database database;

    public BookingManager(Database database) {
        this.database = database;
    }

    public int createBooking(String firstName, String lastName, String contact, String email, String nationality,
            int occupants, LocalDate checkIn, LocalDate checkOut, int roomNumber) throws SQLException {
        // check again here since requests can skip the frontend checks
        BookingDates.validate(checkIn, checkOut);
        if (contact == null || !contact.matches("[0-9]{10}")) {
            throw new IllegalArgumentException("Contact number must contain exactly 10 digits.");
        }
        if (occupants <= 0 || roomNumber <= 0) throw new IllegalArgumentException("Room and occupant count must be positive.");
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) throw new IllegalArgumentException("A valid email address is required.");
        if (!Set.of("Local", "Foreign").contains(nationality)) throw new IllegalArgumentException("Nationality must be Local or Foreign.");
        try (Connection connection = this.database.openConnection()) {
            // save the guest, booking and room status together
            connection.setAutoCommit(false);
            try {
                // lock this room while the booking is checked and saved
                try (PreparedStatement lock = connection.prepareStatement("SELECT room_num FROM room_inventory WHERE room_num = ? FOR UPDATE")) {
                    lock.setInt(1, roomNumber);
                    try (ResultSet results = lock.executeQuery()) {
                        if (!results.next()) throw new IllegalArgumentException("Room not found.");
                    }
                }
                // the dropdown may be outdated, so check availability again
                if (!new RoomAvailability(this.database).isAvailable(connection, roomNumber, occupants, checkIn, checkOut)) {
                    throw new IllegalArgumentException("Room is not available for the selected dates and occupancy.");
                }
                // reuse the guest or create their profile using this transaction
                int guestId = new GuestRepository().findOrCreate(connection, firstName, lastName, contact, email, nationality);
                int bookingCode;
                String sql = "INSERT INTO booking_record (date_check_in, date_check_out, num_occupants, room_num, guest_id) VALUES (?, ?, ?, ?, ?)";
                try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                    statement.setDate(1, Date.valueOf(checkIn));
                    statement.setDate(2, Date.valueOf(checkOut));
                    statement.setInt(3, occupants);
                    statement.setInt(4, roomNumber);
                    statement.setInt(5, guestId);
                    statement.executeUpdate();
                    // get the booking code assigned by MySQL
                    try (ResultSet keys = statement.getGeneratedKeys()) {
                        if (!keys.next()) throw new SQLException("Booking ID was not returned.");
                        bookingCode = keys.getInt(1);
                    }
                }
                try (PreparedStatement update = connection.prepareStatement("UPDATE room_inventory SET room_status = 'Occupied' WHERE room_num = ?")) {
                    update.setInt(1, roomNumber);
                    update.executeUpdate();
                }
                // save all the changes once every step succeeds
                connection.commit();
                return bookingCode;
            } catch (SQLException | RuntimeException exception) {
                // undo pending changes if a transaction step fails
                connection.rollback();
                throw exception;
            }
        }
    }
}
