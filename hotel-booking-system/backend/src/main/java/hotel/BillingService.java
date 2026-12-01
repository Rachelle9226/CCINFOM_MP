package hotel;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.NoSuchElementException;

// Applies a payment to a bill inside a database transaction
public class BillingService {
    private final Database database;

    public BillingService(Database database) {
        this.database = database;
    }

    // Locks the bill, checks the payment amount, and updates the paid total and status
    public void applyPayment(int billingId, BigDecimal payment, String method) throws SQLException {
        if (payment.signum() <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero.");
        }
        try (Connection connection = this.database.openConnection()) {
            connection.setAutoCommit(false);
            try {
                BigDecimal balance;
                // Lock the bill row so two payments can't read the same balance at once
                try (PreparedStatement select = connection.prepareStatement(
                        "SELECT balance FROM guest_billing WHERE billing_id = ? FOR UPDATE")) {
                    select.setInt(1, billingId);
                    try (ResultSet results = select.executeQuery()) {
                        if (!results.next()) throw new NoSuchElementException("Bill not found.");
                        balance = results.getBigDecimal("balance");
                    }
                }
                if (balance == null || balance.signum() <= 0 || payment.compareTo(balance) > 0) {
                    throw new IllegalArgumentException("Payment must not exceed the outstanding balance.");
                }
                boolean paid = payment.compareTo(balance) == 0;
                String sql = "UPDATE guest_billing SET amount_paid = amount_paid + ?, payment_method = ?, "
                        + "billing_status = ?, date_paid = " + (paid ? "CURRENT_TIMESTAMP" : "NULL")
                        + " WHERE billing_id = ?";
                try (PreparedStatement update = connection.prepareStatement(sql)) {
                    update.setBigDecimal(1, payment);
                    update.setString(2, method);
                    update.setString(3, paid ? "Paid" : "Partially Paid");
                    update.setInt(4, billingId);
                    update.executeUpdate();
                }
                connection.commit();
            } catch (SQLException | RuntimeException exception) {
                connection.rollback();
                // Roll back changes if an exception happens mid-transaction
                throw exception;
            }
        }
    }
}
