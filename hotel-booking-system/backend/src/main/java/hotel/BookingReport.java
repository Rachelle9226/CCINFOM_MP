package hotel;

import java.sql.Date;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class BookingReport {
    private final SqlReader reader;
    private final RoomRepository rooms;

    public BookingReport(Database database) {
        this.reader = new SqlReader(database);
        this.rooms = new RoomRepository(database);
    }

    // count bookings by check-in year, not nights or occupants
    public Map<String, Object> generate(int year) throws SQLException {
        String sql = "SELECT b.booking_code, b.guest_id, b.room_num, r.room_type, b.date_check_in, "
                + "b.date_check_out, b.num_occupants FROM booking_record b "
                + "JOIN room_inventory r ON r.room_num = b.room_num "
                + "WHERE b.date_check_in >= ? AND b.date_check_in < ? ORDER BY b.date_check_in, b.booking_code";
        List<Map<String, Object>> records = this.reader.read(sql,
                List.of(Date.valueOf(LocalDate.of(year, 1, 1)), Date.valueOf(LocalDate.of(year + 1, 1, 1))));
        // include room types even when their booking count is zero
        Map<String, Integer> counts = new TreeMap<>();
        for (String type : this.rooms.findRoomTypes()) counts.put(type, 0);
        for (Map<String, Object> record : records) counts.merge(record.get("room_type").toString(), 1, Integer::sum);
        List<Map<String, Object>> breakdown = new ArrayList<>();
        for (Map.Entry<String, Integer> entry : counts.entrySet()) {
            // each type's share of all bookings, rounded to two decimals
            double percent = records.isEmpty() ? 0 : Math.round(entry.getValue() * 10000.0 / records.size()) / 100.0;
            breakdown.add(Map.of("room_type", entry.getKey(), "booking_count", entry.getValue(), "percentage", percent));
        }
        return Map.of("summary", Map.of("total_bookings", records.size()), "breakdown", breakdown, "records", records);
    }
}
