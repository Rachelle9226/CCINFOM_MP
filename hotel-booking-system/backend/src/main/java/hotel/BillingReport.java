package hotel;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

// Builds a monthly and overall report of incidental charges for a room type and year
public class BillingReport {
    private final SqlReader reader;

    public BillingReport(Database database) {
        this.reader = new SqlReader(database);
    }

    // Queries bills for the given room type and year, then groups stats by month
    public Map<String, Object> generate(String roomType, int year) throws SQLException {
        String sql = "SELECT bill.billing_id, bill.booking_code, b.room_num, r.room_type, bill.incidental_fees, bill.date_issued "
                + "FROM guest_billing bill JOIN booking_record b ON b.booking_code = bill.booking_code "
                + "JOIN room_inventory r ON r.room_num = b.room_num "
                + "WHERE r.room_type = ? AND bill.date_issued >= ? AND bill.date_issued < ? ORDER BY bill.date_issued, bill.billing_id";
        List<Map<String, Object>> records = this.reader.read(sql, List.of(roomType,
                Date.valueOf(LocalDate.of(year, 1, 1)), Date.valueOf(LocalDate.of(year + 1, 1, 1))));
        BigDecimal total = BigDecimal.ZERO;
        int count = 0;
        List<Map<String, Object>> monthly = new ArrayList<>();
        // Loop through months 1 to 12 so every month shows up even with zero bills
        for (int month = 1; month <= 12; month++) {
            BigDecimal monthTotal = BigDecimal.ZERO;
            int monthCount = 0;
            for (Map<String, Object> record : records) {
                String date = record.get("date_issued").toString();
                Object fee = record.get("incidental_fees");
                if (Integer.parseInt(date.substring(5, 7)) == month && fee != null) {
                    monthTotal = monthTotal.add(new BigDecimal(fee.toString()));
                    monthCount++;
                }
            }
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("month", month);
            item.put("month_name", Month.of(month).getDisplayName(TextStyle.FULL, Locale.ENGLISH));
            item.put("bill_count", monthCount);
            item.put("total_incidental_charges", monthTotal);
            // Avoid dividing by zero by returning null when a month has no counted bills
            item.put("average_incidental_charges", monthCount == 0 ? null : monthTotal.divide(BigDecimal.valueOf(monthCount), 2, RoundingMode.HALF_UP));
            monthly.add(item);
            total = total.add(monthTotal);
            count += monthCount;
        }
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("applicable_bill_count", count);
        summary.put("overall_average_incidental", count == 0 ? null : total.divide(BigDecimal.valueOf(count), 2, RoundingMode.HALF_UP));
        summary.put("null_policy", "Averages use the bill issue date and include zero incidental fees.");
        return Map.of("summary", summary, "monthly", monthly, "records", records);
    }
}
