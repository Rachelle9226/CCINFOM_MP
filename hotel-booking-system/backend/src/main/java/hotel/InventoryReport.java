package hotel;

import java.sql.Date;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class InventoryReport {
    private final SqlReader reader;

    public InventoryReport(Database database) {
        this.reader = new SqlReader(database);
    }

    // Builds a montly booking report for a specific roomtype, year and month.
    public Map<String, Object> generate(String roomType, int year, int month) throws SQLException {
        YearMonth period = YearMonth.of(year, month);
        String sql = "SELECT b.booking_code, b.guest_id, b.room_num, r.room_type, b.date_check_in, "
                + "b.date_check_out, b.num_occupants, CONCAT(g.first_name, ' ', g.last_name) AS guest_name "
                + "FROM booking_record b JOIN room_inventory r ON r.room_num = b.room_num "
                + "JOIN guest_profile g ON g.guest_id = b.guest_id "
                + "WHERE r.room_type = ? AND b.date_check_in >= ? AND b.date_check_in < ? "
                + "ORDER BY b.date_check_in, b.booking_code";
        // Executes the query and starts passing the bound parameters starting with room type.
        List<Map<String, Object>> records = this.reader.read(sql, List.of(roomType,
                Date.valueOf(period.atDay(1)), Date.valueOf(period.plusMonths(1).atDay(1))));
        // collets unique guest_id values accross all matching bookings in the month.
        Set<Object> guests = new HashSet<>();
        int occupants = 0;
        // list to hold per-day summary maps for each day of the month.
        List<Map<String, Object>> daily = new ArrayList<>();
        // loops through each retrieved booking record to compute overall month totals.
        for (Map<String, Object> record : records) {
            guests.add(record.get("guest_id"));
            occupants += ((Number) record.get("num_occupants")).intValue();
        }
        // Loops from day 1 through the last day of the month.
        for (int day = 1; day <= period.lengthOfMonth(); day++) {
            // local date of the current day of the month
            LocalDate date = period.atDay(day);
            // track distinct guest id values checking in on this specific date.
            Set<Object> dayGuests = new HashSet<>();
            // Compares date.toString to record.get, if equal, it adds to booking's guest_id and dayGuests.
            for (Map<String, Object> record : records) {
                if (date.toString().equals(record.get("date_check_in"))) dayGuests.add(record.get("guest_id"));
            }
            //appends a map that contains day num, formated date string, and count of distinct guests check in.
            daily.add(Map.of("day", day, "date", date.toString(), "distinct_guests", dayGuests.size()));
        }
        return Map.of("summary", Map.of("distinct_registered_guests", guests.size(), "total_bookings", records.size(),
                "total_occupants", occupants, "note", "Counts distinct registered guests by check-in date; occupants are shown separately."),
                "daily_distribution", daily, "records", records);
    }
}
