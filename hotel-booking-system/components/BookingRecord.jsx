import { memo, useState } from 'react';
import {
  handleBookingCreateFormSubmit,
  handleBuSelectChange,
  handleBookingUpdateFormSubmit,
  handleBdSelectChange,
  handleBookingDeleteFormSubmit,
  discardForm,
  refreshBookingAvailability,
  switchMode,
} from '../script.js';

// create, update and delete share the booking table below
function BookingRecord() {
  const [mode, setMode] = useState('create');

  function changeMode(value) {
    setMode(value);
    switchMode('booking-record', value);
  }

  return (
    <>
      <div className="page-header">
        <h2>Booking Record</h2>
        <div className="mode-buttons" data-section="booking-record">
          <button
            type="button"
            className={mode === 'create' ? 'btn btn-mode active' : 'btn btn-mode'}
            data-mode="create"
            onClick={() => changeMode('create')}
          >
            Create
          </button>
          <button
            type="button"
            className={mode === 'update' ? 'btn btn-mode active' : 'btn btn-mode'}
            data-mode="update"
            onClick={() => changeMode('update')}
          >
            Update
          </button>
          <button
            type="button"
            className={mode === 'delete' ? 'btn btn-mode active' : 'btn btn-mode'}
            data-mode="delete"
            onClick={() => changeMode('delete')}
          >
            Delete
          </button>
        </div>
      </div>

      <div
        id="booking-message"
        className="message-box hidden"
        role="status"
        aria-live="polite"
      ></div>

      <form
        id="booking-create-form"
        className={mode === 'create' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleBookingCreateFormSubmit}
      >
        <h3 className="form-title">Create Booking Record</h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="bc-first-name">First Name</label>
            <input type="text" id="bc-first-name" name="first_name" required />
          </div>
          <div className="form-group">
            <label htmlFor="bc-last-name">Last Name</label>
            <input type="text" id="bc-last-name" name="last_name" required />
          </div>
          <div className="form-group">
            <label htmlFor="bc-contact">Contact Number</label>
            <input
              type="text"
              id="bc-contact"
              name="contact_num"
              inputMode="numeric"
              pattern="[0-9]{10}"
              maxLength="10"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="bc-email">Email</label>
            <input type="email" id="bc-email" name="email" required />
          </div>
          <fieldset className="form-group radio-fieldset">
            <legend>Nationality</legend>
            <div className="radio-row">
              <label className="radio-label">
                <input type="radio" name="bc_nationality" defaultValue="Local" defaultChecked />{' '}
                Local
              </label>
              <label className="radio-label">
                <input type="radio" name="bc_nationality" defaultValue="Foreign" /> Foreign
              </label>
            </div>
          </fieldset>
          <div className="form-group">
            <label htmlFor="bc-occupants">Number of Occupants</label>
            <input
              type="number"
              id="bc-occupants"
              name="num_occupants"
              min="1"
              step="1"
              defaultValue="1"
              required
              onChange={refreshBookingAvailability}
            />
          </div>
          <div className="form-group">
            <label htmlFor="bc-check-in">Date Check-in</label>
            <input
              type="date"
              id="bc-check-in"
              name="date_check_in"
              required
              onChange={refreshBookingAvailability}
            />
          </div>
          <div className="form-group">
            <label htmlFor="bc-check-out">Date Check-out</label>
            <input
              type="date"
              id="bc-check-out"
              name="date_check_out"
              required
              onChange={refreshBookingAvailability}
            />
          </div>
          <div className="form-group">
            <label htmlFor="bc-room-type">Room Type</label>
            <select
              id="bc-room-type"
              name="room_type"
              required
              onChange={refreshBookingAvailability}
            >
              <option value="">-- Select Room Type --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bc-room-num">Room Number (Available)</label>
            <select id="bc-room-num" name="room_num" required disabled>
              <option value="">-- Select Available Room --</option>
            </select>
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="booking-create-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <form
        id="booking-update-form"
        className={mode === 'update' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleBookingUpdateFormSubmit}
      >
        <h3 className="form-title">Update Booking Record</h3>
        <p className="form-note">
          Note: Editing guest details below updates the guest's profile in{' '}
          <code>guest_profile</code> across all of their bookings.
        </p>
        <div className="form-grid">
          <div className="form-group form-group-wide">
            <label htmlFor="bu-select">Select Booking (or click a table row)</label>
            <select id="bu-select" name="booking_code" required onChange={handleBuSelectChange}>
              <option value="">-- Select Booking --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bu-guest-id">Guest ID (Read-only)</label>
            <input type="text" id="bu-guest-id" readOnly />
          </div>
          <div className="form-group">
            <label htmlFor="bu-first-name">First Name</label>
            <input type="text" id="bu-first-name" name="first_name" required />
          </div>
          <div className="form-group">
            <label htmlFor="bu-last-name">Last Name</label>
            <input type="text" id="bu-last-name" name="last_name" required />
          </div>
          <div className="form-group">
            <label htmlFor="bu-contact">Contact Number</label>
            <input
              type="text"
              id="bu-contact"
              name="contact_num"
              inputMode="numeric"
              pattern="[0-9]{10}"
              maxLength="10"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="bu-email">Email</label>
            <input type="email" id="bu-email" name="email" required />
          </div>
          <fieldset className="form-group radio-fieldset">
            <legend>Nationality</legend>
            <div className="radio-row">
              <label className="radio-label">
                <input type="radio" name="bu_nationality" defaultValue="Local" /> Local
              </label>
              <label className="radio-label">
                <input type="radio" name="bu_nationality" defaultValue="Foreign" /> Foreign
              </label>
            </div>
          </fieldset>
          <div className="form-group">
            <label htmlFor="bu-occupants">Number of Occupants</label>
            <input type="number" id="bu-occupants" name="num_occupants" min="1" step="1" required />
          </div>
          <div className="form-group">
            <label htmlFor="bu-check-in">Date Check-in</label>
            <input type="date" id="bu-check-in" name="date_check_in" required />
          </div>
          <div className="form-group">
            <label htmlFor="bu-check-out">Date Check-out</label>
            <input type="date" id="bu-check-out" name="date_check_out" required />
          </div>
          <div className="form-group">
            <label htmlFor="bu-room-num">Room Number</label>
            <select id="bu-room-num" name="room_num" required>
              <option value="">-- Select Room --</option>
            </select>
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="booking-update-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <form
        id="booking-delete-form"
        className={mode === 'delete' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleBookingDeleteFormSubmit}
      >
        <h3 className="form-title">Delete Booking Record</h3>
        <div className="form-grid">
          <div className="form-group form-group-wide">
            <label htmlFor="bd-select">Select Booking to Delete (or click a table row)</label>
            <select id="bd-select" name="booking_code" required onChange={handleBdSelectChange}>
              <option value="">-- Select Booking --</option>
            </select>
          </div>
        </div>
        <div id="booking-delete-preview" className="confirm-preview hidden"></div>
        <div className="form-actions">
          <button type="submit" className="btn btn-danger">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="booking-delete-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <div className="table-container">
        <table className="data-table" id="booking-table">
          <thead>
            <tr>
              <th>Booking Code</th>
              <th>Guest ID</th>
              <th>Room Number</th>
              <th>Date Check-in</th>
              <th>Date Check-out</th>
              <th className="num">Occupants</th>
              <th>First Name</th>
              <th>Last Name</th>
              <th>Contact Number</th>
              <th>Email</th>
              <th>Nationality</th>
            </tr>
          </thead>
          <tbody id="booking-table-body">
            <tr>
              <td colSpan="11" className="empty-cell">
                Loading booking records...
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

export default memo(BookingRecord);
