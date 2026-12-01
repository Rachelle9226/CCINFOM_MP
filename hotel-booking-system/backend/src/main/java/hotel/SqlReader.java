package hotel;

import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public class SqlReader {
    private final Database database;

    public SqlReader(Database database) {
        this.database = database;
    }

    // turn query results into a list of row maps
    public List<Map<String, Object>> read(String sql, List<Object> parameters) throws SQLException {
        List<Map<String, Object>> records = new ArrayList<>();
        try (Connection connection = this.database.openConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            // JDBC placeholders start at 1, but list indexes start at 0
            for (int index = 0; index < parameters.size(); index++) {
                statement.setObject(index + 1, parameters.get(index));
            }
            try (ResultSet results = statement.executeQuery()) {
                ResultSetMetaData columns = results.getMetaData();
                while (results.next()) {
                    Map<String, Object> record = new LinkedHashMap<>();
                    for (int index = 1; index <= columns.getColumnCount(); index++) {
                        String name = columns.getColumnLabel(index).toLowerCase(Locale.ROOT);
                        Object value = results.getObject(index);
                        // convert dates to text for the frontend
                        if (value instanceof Timestamp timestamp) {
                            value = timestamp.toLocalDateTime().toString();
                        } else if (value instanceof Date date) {
                            value = date.toLocalDate().toString();
                        } else if (value instanceof LocalDateTime dateTime) {
                            value = dateTime.toString();
                        } else if (value instanceof LocalDate date) {
                            value = date.toString();
                        } else if (value != null && name.equalsIgnoreCase("room_num")) {
                            value = value.toString();
                        }
                        record.put(name, value);
                    }
                    records.add(record);
                }
            }
        }
        return records;
    }
}
