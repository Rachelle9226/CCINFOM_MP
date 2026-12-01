package hotel;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.NoSuchElementException;

// Handles creating guest bills in the database inside a transaction
public class BillCreationService {
    private final Database database;

    public BillCreationService(Database database) {
        this.database = database;
    }

    // Calculates the room charge, checks payment rules, and inserts the bill
    public void createBill(int bookingCode, BigDecimal incidentals, BigDecimal amountPaid,
                           String paymentMethod, String requestedStatus, LocalDate dateIssued, LocalDate datePaid) throws SQLException {
        try (Connection connection = this.database.openConnection()) {
            // Turn off auto-commit so we can roll back if anything fails
            connection.setAutoCommit(false);
            try {
                BigDecimal roomCharge;
                String bookingSql = "SELECT b.date_check_in, b.date_check_out, r.base_rate FROM booking_record b "
                        + "JOIN room_inventory r ON r.room_num = b.room_num WHERE b.booking_code = ? FOR UPDATE";
                try (PreparedStatement statement = connection.prepareStatement(bookingSql)) {
                    statement.setInt(1, bookingCode);
                    try (ResultSet results = statement.executeQuery()) {
                        if (!results.next()) throw new NoSuchElementException("Booking not found.");
                        LocalDate checkIn = results.getDate("date_check_in").toLocalDate();
                        LocalDate checkOut = results.getDate("date_check_out").toLocalDate();
                        long nights = ChronoUnit.DAYS.between(checkIn, checkOut);
                        if (nights <= 0) throw new IllegalArgumentException("Booking checkout must be after check-in.");
                        roomCharge = results.getBigDecimal("base_rate").multiply(BigDecimal.valueOf(nights));
                    }
                }
                BigDecimal total = roomCharge.add(incidentals);
                if (roomCharge.precision() > 12 || total.precision() > 12) {
                    throw new IllegalArgumentException("Bill amount exceeds the database limit.");
                }
                if (amountPaid.compareTo(total) > 0) throw new IllegalArgumentException("Amount paid cannot exceed the amount due.");
                if (amountPaid.signum() > 0 && paymentMethod == null) throw new IllegalArgumentException("Payment method is required when an amount has been paid.");
                // Figure out the real billing status from how much was paid
                String status = total.compareTo(amountPaid) == 0 ? "Paid" : amountPaid.signum() > 0 ? "Partially Paid" : "Unpaid";
                if (!status.equals(requestedStatus)) throw new IllegalArgumentException("Billing status does not match the amount paid.");
                if (datePaid != null && !status.equals("Paid")) throw new IllegalArgumentException("Date paid applies only when the bill is fully paid.");
                String sql = "INSERT INTO guest_billing (room_charge, incidental_fees, amount_paid, payment_method, "
                        + "billing_status, date_issued, date_paid, booking_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
                try (PreparedStatement statement = connection.prepareStatement(sql)) {
                    statement.setBigDecimal(1, roomCharge);
                    statement.setBigDecimal(2, incidentals);
                    statement.setBigDecimal(3, amountPaid);
                    statement.setString(4, paymentMethod);
                    statement.setString(5, status);
                    statement.setTimestamp(6, java.sql.Timestamp.valueOf(dateIssued.atStartOfDay()));
                    statement.setTimestamp(7, datePaid == null ? null : java.sql.Timestamp.valueOf(datePaid.atStartOfDay()));
                    statement.setInt(8, bookingCode);
                    statement.executeUpdate();
                }
                connection.commit();
            } catch (SQLException | RuntimeException exception) {
                // Undo partial changes if an error happens
                connection.rollback();
                throw exception;
            }
        }
    }
}
