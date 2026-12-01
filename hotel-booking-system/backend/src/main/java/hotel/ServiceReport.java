package hotel;

import java.sql.Date;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class ServiceReport {
    private final SqlReader reader;

    public ServiceReport(Database database) {
        // Reuse the shared SQL reader so report queries use the same database
        // connection and result-conversion behavior as the other repositories.
        this.reader = new SqlReader(database);
    }

    public Map<String, Object> generate(String type, LocalDate start, LocalDate end) throws SQLException {
        // Reject an inverted date range before sending a query to the database.
        if (end.isBefore(start)) {
            throw new IllegalArgumentException("End date must not precede start date.");
        }

        // The report is specifically for Foreign guests and one selected
        // service type within the requested date range.
        String sql = "SELECT s.request_id, s.booking_code, b.guest_id, "
                + "CONCAT(g.first_name, ' ', g.last_name) AS guest_name, g.nationality, "
                + "s.request_type, s.request_fee, s.request_status, s.request_date "
                + "FROM room_service s JOIN booking_record b ON b.booking_code = s.booking_code "
                + "JOIN guest_profile g ON g.guest_id = b.guest_id "
                + "WHERE s.request_type = ? AND g.nationality = ? AND s.request_date >= ? AND s.request_date < ? "
                + "ORDER BY s.request_date, s.request_id";

        // Use an exclusive upper bound one day after the selected end date so
        // requests made on the end date are included regardless of time values.
        List<Map<String, Object>> records = this.reader.read(
                sql,
                List.of(
                        type,
                        "Foreign",
                        Date.valueOf(start),
                        Date.valueOf(end.plusDays(1))
                )
        );

        // Count matching requests by their calendar date. TreeMap keeps the
        // ISO-formatted dates ordered from earliest to latest.
        Map<String, Integer> counts = new TreeMap<>();
        for (Map<String, Object> record : records) {
            String date = record.get("request_date").toString().substring(0, 10);
            counts.merge(date, 1, Integer::sum);
        }

        // Convert the date counts into the list structure expected by the
        // frontend's daily chart.
        List<Map<String, Object>> daily = new ArrayList<>();
        for (Map.Entry<String, Integer> entry : counts.entrySet()) {
            daily.add(Map.of(
                    "date", entry.getKey(),
                    "request_count", entry.getValue()
            ));
        }

        // Return the total, daily chart data, and detailed matching records in
        // one response so the frontend can render all report sections together.
        return Map.of(
                "summary", Map.of("total_foreign_requests", records.size()),
                "daily_distribution", daily,
                "records", records
        );
    }
}
