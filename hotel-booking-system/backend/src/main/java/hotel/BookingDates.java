package hotel;

import java.time.LocalDate;

public class BookingDates {
    // both dates are needed and checkout has to be later
    public static void validate(LocalDate checkIn, LocalDate checkOut) {
        if (checkIn == null || checkOut == null || !checkOut.isAfter(checkIn)) {
            throw new IllegalArgumentException("Check-out must be after check-in.");
        }
    }

    // checkout on the next guest's check-in day is not an overlap
    public static boolean overlaps(LocalDate firstStart, LocalDate firstEnd, LocalDate secondStart, LocalDate secondEnd) {
        validate(firstStart, firstEnd);
        validate(secondStart, secondEnd);
        return firstStart.isBefore(secondEnd) && secondStart.isBefore(firstEnd);
    }
}
