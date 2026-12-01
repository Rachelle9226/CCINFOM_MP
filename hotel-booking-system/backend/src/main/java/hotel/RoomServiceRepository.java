package hotel;

import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class RoomServiceRepository {
    private final SqlReader reader;

    public RoomServiceRepository(Database database) {
        // SqlReader centralizes connection handling, prepared statements, and
        // conversion of SQL result rows into Java maps.
        this.reader = new SqlReader(database);
    }

    public List<Map<String, Object>> findRequests(String requestType) throws SQLException {
        // Join the service request to its booking and guest so the frontend
        // receives the identifying information needed by its table and forms.
        String sql = "SELECT s.request_id, s.booking_code, b.guest_id, b.room_num, s.request_type, "
                + "s.request_fee, s.request_status, s.request_date, "
                + "CONCAT(g.first_name, ' ', g.last_name) AS guest_name, g.nationality "
                + "FROM room_service s JOIN booking_record b ON b.booking_code = s.booking_code "
                + "JOIN guest_profile g ON g.guest_id = b.guest_id";

        // An empty filter loads every request. A non-empty filter uses a
        // prepared parameter so the request type is not concatenated into SQL.
        if (!requestType.isEmpty()) {
            return this.reader.read(
                    sql + " WHERE s.request_type = ? ORDER BY s.request_id",
                    List.of(requestType)
            );
        }

        // Keep the table order stable by sorting records by request ID.
        return this.reader.read(sql + " ORDER BY s.request_id", List.of());
    }

    public List<String> findRequestTypes() throws SQLException {
        // Return unique request types for the frontend's filter and suggestion
        // controls, sorted alphabetically by the database.
        return this.reader.read(
                        "SELECT DISTINCT request_type FROM room_service ORDER BY request_type",
                        List.of()
                )
                .stream()
                .map(record -> record.get("request_type").toString())
                .toList();
    }

    public List<Map<String, Object>> findRequestsByRoom(int roomNumber) throws SQLException {
        // Transaction cancellation searches by room through the booking record,
        // because room_service stores a booking code rather than room number.
        String sql = "SELECT s.request_id, s.booking_code, b.guest_id, b.room_num, s.request_type, "
                + "s.request_fee, s.request_status, s.request_date, "
                + "CONCAT(g.first_name, ' ', g.last_name) AS guest_name, g.nationality "
                + "FROM room_service s JOIN booking_record b ON b.booking_code = s.booking_code "
                + "JOIN guest_profile g ON g.guest_id = b.guest_id WHERE b.room_num = ? ORDER BY s.request_id";

        // The room number is supplied as a prepared parameter and the result
        // uses the same columns as the general service-request query.
        return this.reader.read(sql, List.of(roomNumber));
    }
}
