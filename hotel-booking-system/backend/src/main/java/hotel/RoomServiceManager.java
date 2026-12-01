package hotel;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.NoSuchElementException;
import java.util.Set;

public class RoomServiceManager {
    private final Database database;

    public RoomServiceManager(Database database) {
        // Keep the database dependency so every operation can open its own
        // connection and control its transaction boundary.
        this.database = database;
    }

    public void createRequest(int bookingCode, String type, BigDecimal fee, String status, LocalDate date) throws SQLException {
        // Only these statuses are accepted by the room-service workflow.
        if (!Set.of("Complete", "Ongoing", "Incomplete").contains(status)) {
            throw new IllegalArgumentException("Invalid room service status.");
        }

        try (Connection connection = this.database.openConnection()) {
            // Creating a service request and updating its bill must succeed or
            // fail together, so disable autocommit before starting the work.
            connection.setAutoCommit(false);
            try {
                BigDecimal incidentals;
                BigDecimal roomCharge;
                BigDecimal amountPaid;

                // Lock the bill row while reading its values. This prevents
                // another transaction from changing the same bill midway.
                try (PreparedStatement statement = connection.prepareStatement(
                        "SELECT incidental_fees, room_charge, amount_paid FROM guest_billing WHERE booking_code = ? FOR UPDATE")) {
                    statement.setInt(1, bookingCode);
                    try (ResultSet results = statement.executeQuery()) {
                        if (!results.next()) {
                            throw new IllegalArgumentException(
                                    "Create a bill for this booking before adding room service."
                            );
                        }
                        incidentals = results.getBigDecimal("incidental_fees");
                        roomCharge = results.getBigDecimal("room_charge");
                        amountPaid = results.getBigDecimal("amount_paid");
                    }
                }

                // The service fee becomes part of the bill's incidental fees.
                // Check the database precision limit before inserting anything.
                BigDecimal newIncidentals = incidentals.add(fee);
                if (newIncidentals.precision() > 12
                        || roomCharge.add(newIncidentals).precision() > 12) {
                    throw new IllegalArgumentException(
                            "Service fee would exceed the billing amount limit."
                    );
                }

                String insert = "INSERT INTO room_service "
                        + "(booking_code, request_type, request_fee, request_status, request_date) "
                        + "VALUES (?, ?, ?, ?, ?)";
                try (PreparedStatement statement = connection.prepareStatement(insert)) {
                    statement.setInt(1, bookingCode);
                    statement.setString(2, type);
                    statement.setBigDecimal(3, fee);
                    statement.setString(4, status);
                    statement.setTimestamp(5, Timestamp.valueOf(date.atStartOfDay()));
                    statement.executeUpdate();
                }

                // Recalculate the balance after adding the new incidental fee.
                BigDecimal balance = roomCharge.add(newIncidentals).subtract(amountPaid);
                String billingStatus = balance.signum() == 0
                        ? "Paid"
                        : amountPaid.signum() > 0 ? "Partially Paid" : "Unpaid";

                // Keep the bill's incidental total and payment status in sync
                // with the newly inserted room-service request.
                String update = "UPDATE guest_billing SET incidental_fees = ?, billing_status = ?, "
                        + "date_paid = CASE WHEN ? > 0 THEN NULL ELSE date_paid END WHERE booking_code = ?";
                try (PreparedStatement statement = connection.prepareStatement(update)) {
                    statement.setBigDecimal(1, newIncidentals);
                    statement.setString(2, billingStatus);
                    statement.setBigDecimal(3, balance);
                    statement.setInt(4, bookingCode);
                    statement.executeUpdate();
                }

                // Commit both the service request and bill update together.
                connection.commit();
            } catch (SQLException | RuntimeException exception) {
                // Undo every change made in this transaction if any step fails.
                connection.rollback();
                throw exception;
            }
        }
    }

    public void deleteRequest(int requestId, Integer bookingCode, boolean requireNotComplete) throws SQLException {
        try (Connection connection = this.database.openConnection()) {
            // Deletion is also transactional so the locked record cannot be
            // changed by another request while it is being checked and removed.
            connection.setAutoCommit(false);
            try {
                String status;
                int actualBooking;

                // Read and lock the request before validating its booking and status.
                try (PreparedStatement statement = connection.prepareStatement(
                        "SELECT booking_code, request_status FROM room_service WHERE request_id = ? FOR UPDATE")) {
                    statement.setInt(1, requestId);
                    try (ResultSet results = statement.executeQuery()) {
                        if (!results.next()) {
                            throw new NoSuchElementException("Room service request not found.");
                        }
                        status = results.getString("request_status");
                        actualBooking = results.getInt("booking_code");
                    }
                }

                // The cancellation screen supplies a booking code, allowing the
                // manager to confirm that the request belongs to that booking.
                if (bookingCode != null && bookingCode != actualBooking) {
                    throw new NoSuchElementException(
                            "Room service request not found for that booking."
                    );
                }

                // Regular deletion may remove any request, but cancellation
                // must not remove a request that has already been completed.
                if (requireNotComplete && status.equals("Complete")) {
                    throw new IllegalArgumentException(
                            "Completed room service requests cannot be cancelled."
                    );
                }

                try (PreparedStatement statement = connection.prepareStatement(
                        "DELETE FROM room_service WHERE request_id = ?")) {
                    statement.setInt(1, requestId);
                    statement.executeUpdate();
                }

                connection.commit();
            } catch (SQLException | RuntimeException exception) {
                // Restore the database if the lookup, validation, or deletion fails.
                connection.rollback();
                throw exception;
            }
        }
    }

    public void updateRequest(int requestId, int bookingCode, String type, BigDecimal fee, String status, LocalDate date) throws SQLException {
        // Updates use the same allowed status values as creation.
        if (!Set.of("Complete", "Ongoing", "Incomplete").contains(status)) {
            throw new IllegalArgumentException("Invalid room service status.");
        }

        try (Connection connection = this.database.openConnection()) {
            // The record lookup and update are one transaction so the request
            // cannot change between ownership validation and the UPDATE.
            connection.setAutoCommit(false);
            try {
                // Lock the existing request and verify that it belongs to the
                // same booking; requests cannot be moved between bookings.
                try (PreparedStatement statement = connection.prepareStatement(
                        "SELECT booking_code FROM room_service WHERE request_id = ? FOR UPDATE")) {
                    statement.setInt(1, requestId);
                    try (ResultSet results = statement.executeQuery()) {
                        if (!results.next()) {
                            throw new NoSuchElementException("Room service request not found.");
                        }
                        if (results.getInt("booking_code") != bookingCode) {
                            throw new IllegalArgumentException(
                                    "A service request cannot be moved to another booking."
                            );
                        }
                    }
                }

                try (PreparedStatement statement = connection.prepareStatement(
                        "UPDATE room_service SET request_type = ?, request_fee = ?, request_status = ?, request_date = ? WHERE request_id = ?")) {
                    statement.setString(1, type);
                    statement.setBigDecimal(2, fee);
                    statement.setString(3, status);
                    statement.setTimestamp(4, Timestamp.valueOf(date.atStartOfDay()));
                    statement.setInt(5, requestId);
                    statement.executeUpdate();
                }

                // Updating the service record does not recalculate the existing bill.
                connection.commit();
            } catch (SQLException | RuntimeException exception) {
                // Roll back if either the ownership check or the update fails.
                connection.rollback();
                throw exception;
            }
        }
    }
}
