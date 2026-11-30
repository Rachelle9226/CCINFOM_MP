package hotel;

import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class RoomServiceRepository {
    private final SqlReader reader;

    public RoomServiceRepository(Database database) {
        this.reader = new SqlReader(database);
    }

    public List<Map<String, Object>> findRequests(String requestType) throws SQLException {
        String sql = "SELECT s.request_id, s.booking_code, b.guest_id, b.room_num, s.request_type, "
                + "s.request_fee, s.request_status, s.request_date, "
                + "CONCAT(g.first_name, ' ', g.last_name) AS guest_name, g.nationality "
                + "FROM room_service s JOIN booking_record b ON b.booking_code = s.booking_code "
                + "JOIN guest_profile g ON g.guest_id = b.guest_id";
        if (!requestType.isEmpty()) {
            return this.reader.read(sql + " WHERE s.request_type = ? ORDER BY s.request_id", List.of(requestType));
        }
        return this.reader.read(sql + " ORDER BY s.request_id", List.of());
    }

    public List<String> findRequestTypes() throws SQLException {
        return this.reader.read("SELECT DISTINCT request_type FROM room_service ORDER BY request_type", List.of())
                .stream().map(record -> record.get("request_type").toString()).toList();
    }

    public List<Map<String, Object>> findRequestsByRoom(int roomNumber) throws SQLException {
        String sql = "SELECT s.request_id, s.booking_code, b.guest_id, b.room_num, s.request_type, "
                + "s.request_fee, s.request_status, s.request_date, "
                + "CONCAT(g.first_name, ' ', g.last_name) AS guest_name, g.nationality "
                + "FROM room_service s JOIN booking_record b ON b.booking_code = s.booking_code "
                + "JOIN guest_profile g ON g.guest_id = b.guest_id WHERE b.room_num = ? ORDER BY s.request_id";
        return this.reader.read(sql, List.of(roomNumber));
    }
}
