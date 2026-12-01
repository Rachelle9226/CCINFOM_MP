package hotel;

import java.sql.Date;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class BookingRepository {
    private final SqlReader reader;

    public BookingRepository(Database database) {
        this.reader = new SqlReader(database);
    }

    // read the booking with its guest and room details
    public List<Map<String, Object>> findBookings(String start, String end) throws SQLException {
        String sql = "SELECT b.booking_code, b.guest_id, b.room_num, b.date_check_in, b.date_check_out, "
                + "b.num_occupants, g.first_name, g.last_name, g.contact_num, g.email, g.nationality, "
                + "r.room_type, r.base_rate FROM booking_record b "
                + "JOIN guest_profile g ON g.guest_id = b.guest_id "
                + "JOIN room_inventory r ON r.room_num = b.room_num WHERE 1=1";
        List<Object> parameters = new ArrayList<>();
        // the API still supports optional check-in date bounds
        if (!start.isEmpty()) {
            sql += " AND b.date_check_in >= ?";
            parameters.add(Date.valueOf(LocalDate.parse(start)));
        }
        if (!end.isEmpty()) {
            sql += " AND b.date_check_in <= ?";
            parameters.add(Date.valueOf(LocalDate.parse(end)));
        }
        return this.reader.read(sql + " ORDER BY b.date_check_in, b.booking_code", parameters);
    }

    // find stays that overlap the requested dates for this room
    public List<Map<String, Object>> findOverlaps(int roomNumber, LocalDate checkIn, LocalDate checkOut,
            Integer excludedBooking) throws SQLException {
        BookingDates.validate(checkIn, checkOut);
        String sql = "SELECT booking_code FROM booking_record WHERE room_num = ? AND date_check_in < ? AND date_check_out > ?";
        List<Object> parameters = new ArrayList<>();
        parameters.add(roomNumber);
        parameters.add(Date.valueOf(checkOut));
        parameters.add(Date.valueOf(checkIn));
        // leave out this booking if the caller supplies its ID
        if (excludedBooking != null) {
            sql += " AND booking_code <> ?";
            parameters.add(excludedBooking);
        }
        return this.reader.read(sql + " ORDER BY booking_code", parameters);
    }
}
