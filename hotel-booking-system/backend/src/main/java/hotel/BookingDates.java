package hotel;

import java.time.LocalDate;

public class BookingDates {
    public static void validate(LocalDate checkIn, LocalDate checkOut) {
        if (checkIn == null || checkOut == null || !checkOut.isAfter(checkIn)) {
            throw new IllegalArgumentException("Check-out must be after check-in.");
        }
    }

    public static boolean overlaps(LocalDate firstStart, LocalDate firstEnd, LocalDate secondStart, LocalDate secondEnd) {
        validate(firstStart, firstEnd);
        validate(secondStart, secondEnd);
        return firstStart.isBefore(secondEnd) && secondStart.isBefore(firstEnd);
    }
}
