package hotel;

import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class RoomAvailability {
    private final Database database;

    public RoomAvailability(Database database) {
        this.database = database;
    }

    private static final String CONDITIONS = "r.max_capacity >= ? AND r.room_status IN ('Available', 'Occupied') "
            + "AND (r.room_status = 'Available' OR EXISTS (SELECT 1 FROM booking_record current_booking "
            + "WHERE current_booking.room_num = r.room_num AND current_booking.date_check_out > CURRENT_DATE)) "
            + "AND NOT EXISTS (SELECT 1 FROM booking_record existing WHERE existing.room_num = r.room_num "
            + "AND existing.date_check_in < ? AND existing.date_check_out > ?)";

    public List<Map<String, Object>> findAvailable(String type, int occupants, LocalDate checkIn, LocalDate checkOut) throws SQLException {
        BookingDates.validate(checkIn, checkOut);
        if (type == null || type.isBlank() || type.length() > 45 || occupants <= 0) {
            throw new IllegalArgumentException("Room type and a positive number of occupants are required.");
        }
        String sql = "SELECT r.room_num, r.room_type, r.max_capacity, r.base_rate, r.room_status FROM room_inventory r "
                + "WHERE r.room_type = ? AND " + CONDITIONS + " ORDER BY r.room_num";
        return new SqlReader(this.database).read(sql, List.of(type, occupants, Date.valueOf(checkOut), Date.valueOf(checkIn)));
    }

    public boolean isAvailable(Connection connection, int roomNumber, int occupants, LocalDate checkIn, LocalDate checkOut) throws SQLException {
        BookingDates.validate(checkIn, checkOut);
        String sql = "SELECT r.room_num FROM room_inventory r WHERE r.room_num = ? AND " + CONDITIONS;
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, roomNumber);
            statement.setInt(2, occupants);
            statement.setDate(3, Date.valueOf(checkOut));
            statement.setDate(4, Date.valueOf(checkIn));
            try (ResultSet results = statement.executeQuery()) {
                return results.next();
            }
        }
    }
}
