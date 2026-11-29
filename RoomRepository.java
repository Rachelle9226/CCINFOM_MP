package hotel;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class RoomRepository {
    private final Database database;

    public RoomRepository(Database database) {
        this.database = database;
    }

    public List<Map<String, Object>> findRooms(String roomType) throws SQLException {
        String sql = "SELECT room_num, room_type, max_capacity, base_rate, room_status "
                + "FROM room_inventory WHERE (? = '' OR room_type = ?) ORDER BY room_num";
        List<Map<String, Object>> rooms = new ArrayList<>();
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, roomType);
            statement.setString(2, roomType);
            try (ResultSet results = statement.executeQuery()) {
                while (results.next()) {
                    Map<String, Object> room = new LinkedHashMap<>();
                    room.put("room_num", String.valueOf(results.getInt("room_num")));
                    room.put("room_type", results.getString("room_type"));
                    room.put("max_capacity", results.getInt("max_capacity"));
                    room.put("base_rate", results.getBigDecimal("base_rate"));
                    room.put("room_status", results.getString("room_status"));
                    rooms.add(room);
                }
            }
        }
        return rooms;
    }

    public List<String> findRoomTypes() throws SQLException {
        List<String> roomTypes = new ArrayList<>();
        String sql = "SELECT DISTINCT room_type FROM room_inventory ORDER BY room_type";
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet results = statement.executeQuery()) {
            while (results.next()) {
                roomTypes.add(results.getString("room_type"));
            }
        }
        return roomTypes;
    }

    public boolean createRoom(int roomNumber, String roomType, int capacity, BigDecimal baseRate, String status) throws SQLException {
        String sql = "INSERT INTO room_inventory (room_num, room_type, max_capacity, base_rate, room_status) VALUES (?, ?, ?, ?, ?)";
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, roomNumber);
            statement.setString(2, roomType);
            statement.setInt(3, capacity);
            statement.setBigDecimal(4, baseRate);
            statement.setString(5, status);
            return statement.executeUpdate() == 1;
        }
    }

    public boolean updateRoom(int roomNumber, String roomType, int capacity, BigDecimal baseRate, String status) throws SQLException {
        String sql = "UPDATE room_inventory SET room_type=?, max_capacity=?, base_rate=?, room_status=? WHERE room_num=?";
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, roomType);
            statement.setInt(2, capacity);
            statement.setBigDecimal(3, baseRate);
            statement.setString(4, status);
            statement.setInt(5, roomNumber);
            return statement.executeUpdate() == 1;
        }
    }

    public boolean deleteRoom(int roomNumber) throws SQLException {
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement("DELETE FROM room_inventory WHERE room_num=?")) {
            statement.setInt(1, roomNumber);
            return statement.executeUpdate() == 1;
        }
    }
}
