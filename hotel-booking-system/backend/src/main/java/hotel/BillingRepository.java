package hotel;

import java.sql.SQLException;
import java.util.List;
import java.util.Map;

// Runs SQL queries to read guest billing records joined with booking, guest, and room info
public class BillingRepository {
    private final SqlReader reader;

    public BillingRepository(Database database) {
        this.reader = new SqlReader(database);
    }

    // Returns all bills, or filters by billing_status when a status is given
    public List<Map<String, Object>> findBills(String billingStatus) throws SQLException {
        String sql = "SELECT bill.billing_id, bill.booking_code, b.guest_id, b.room_num, r.room_type, "
                + "r.base_rate, bill.room_charge, bill.incidental_fees, bill.amount_paid, "
                + "bill.payment_method, bill.billing_status, bill.balance, bill.date_issued, bill.date_paid, "
                + "(bill.room_charge + bill.incidental_fees) AS amount_due, "
                + "CONCAT(g.first_name, ' ', g.last_name) AS guest_name, g.email "
                + "FROM guest_billing bill JOIN booking_record b ON b.booking_code = bill.booking_code "
                + "JOIN guest_profile g ON g.guest_id = b.guest_id "
                + "JOIN room_inventory r ON r.room_num = b.room_num";
        // Add a WHERE filter only when billingStatus is non-empty
        if (!billingStatus.isEmpty()) {
            return this.reader.read(sql + " WHERE bill.billing_status = ? ORDER BY bill.billing_id", List.of(billingStatus));
        }
        return this.reader.read(sql + " ORDER BY bill.billing_id", List.of());
    }

    // Finds unpaid/partially paid bills for a guest email without caring about letter case
    public List<Map<String, Object>> findOutstandingByEmail(String email) throws SQLException {
        String sql = "SELECT bill.billing_id, bill.booking_code, b.guest_id, b.room_num, "
                + "bill.room_charge, bill.incidental_fees, bill.amount_paid, bill.payment_method, "
                + "bill.billing_status, bill.balance, bill.date_issued, bill.date_paid, "
                + "(bill.room_charge + bill.incidental_fees) AS amount_due, "
                + "CONCAT(g.first_name, ' ', g.last_name) AS guest_name, g.email "
                + "FROM guest_billing bill JOIN booking_record b ON b.booking_code = bill.booking_code "
                + "JOIN guest_profile g ON g.guest_id = b.guest_id "
                + "WHERE LOWER(g.email) = LOWER(?) AND bill.balance > 0 ORDER BY bill.billing_id";
        return this.reader.read(sql, List.of(email));
    }
}
