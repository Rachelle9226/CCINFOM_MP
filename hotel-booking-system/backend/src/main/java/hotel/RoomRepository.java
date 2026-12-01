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
        // holds the resulting room maps
        List<Map<String, Object>> rooms = new ArrayList<>();
        // opens database connection
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, roomType);
            statement.setString(2, roomType);
            //Executes the query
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

    // Queries the room_inventory table for unique room types, then sorts them alphabetically in ascending order.
    public List<String> findRoomTypes() throws SQLException {
        // creates an emplty list to store each unique room type from the database
        List<String> roomTypes = new ArrayList<>();
        String sql = "SELECT DISTINCT room_type FROM room_inventory ORDER BY room_type";
        // Opens database connection
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet results = statement.executeQuery()) {
            // continues looping while rows are available
            while (results.next()) {
                roomTypes.add(results.getString("room_type"));
            }
        }
        return roomTypes;
    }

    // Inserts new room record to room_inventory and returns true if only one row was inserted.
    public boolean createRoom(int roomNumber, String roomType, int capacity, BigDecimal baseRate, String status) throws SQLException {
        String sql = "INSERT INTO room_inventory (room_num, room_type, max_capacity, base_rate, room_status) VALUES (?, ?, ?, ?, ?)";
        // Opens a database connection
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, roomNumber);
            statement.setString(2, roomType);
            statement.setInt(3, capacity);
            statement.setBigDecimal(4, baseRate);
            statement.setString(5, status);
            // returns 1 if true, otherwise false.
            return statement.executeUpdate() == 1;
        }
    }

    // update the room's type, max capacity, base rate and status. Returns true if updated.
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

    // Deletes room row by matching roomNumber. Returns true if one row was removed.
    public boolean deleteRoom(int roomNumber) throws SQLException {
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement("DELETE FROM room_inventory WHERE room_num=?")) {
            statement.setInt(1, roomNumber);
            return statement.executeUpdate() == 1;
        }
    }
}
