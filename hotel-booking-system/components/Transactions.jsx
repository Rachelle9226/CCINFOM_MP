import { memo } from 'react';
import {
  handleTxOperationSelectChange,
  handleTxBookRoomFormSubmit,
  handleTxPaySearchFormSubmit,
  handleTxPayBillSelectChange,
  handleTxPaySubmitFormSubmit,
  handleTxPayDiscardClick,
  handleTxCsRoomNumChange,
  handleTxCsRequestSelectChange,
  handleTxCancelServiceFormSubmit,
  handleTxCsDiscardClick,
  discardForm,
  refreshTransactionAvailability,
} from '../script.js';

// booking, payment and service cancellation forms are grouped here
function Transactions() {
  return (
    <>
      <div className="page-header">
        <h2>Update (Transactions)</h2>
      </div>

      <div className="operation-selector">
        <label htmlFor="tx-operation-select">Select Operation:</label>
        <select id="tx-operation-select" onChange={handleTxOperationSelectChange}>
          <option value="book-room">Book a Room (Create)</option>
          <option value="pay-bill">Pay a Bill (Update)</option>
          <option value="cancel-service">Cancel Room Service (Delete)</option>
        </select>
      </div>

      <div id="tx-message" className="message-box hidden" role="status" aria-live="polite"></div>

      <form
        id="tx-book-room-form"
        className="operation-form"
        noValidate
        onSubmit={handleTxBookRoomFormSubmit}
      >
        <h3 className="form-title">Book a Room (Create)</h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="tx-br-first-name">First Name</label>
            <input type="text" id="tx-br-first-name" name="first_name" required />
          </div>
          <div className="form-group">
            <label htmlFor="tx-br-last-name">Last Name</label>
            <input type="text" id="tx-br-last-name" name="last_name" required />
          </div>
          <div className="form-group">
            <label htmlFor="tx-br-contact">Contact Number</label>
            <input
              type="text"
              id="tx-br-contact"
              name="contact_num"
              inputMode="numeric"
              pattern="[0-9]{10}"
              maxLength="10"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="tx-br-email">Email</label>
            <input type="email" id="tx-br-email" name="email" required />
          </div>
          <fieldset className="form-group radio-fieldset">
            <legend>Nationality</legend>
            <div className="radio-row">
              <label className="radio-label">
                <input type="radio" name="tx_br_nationality" defaultValue="Local" defaultChecked />{' '}
                Local
              </label>
              <label className="radio-label">
                <input type="radio" name="tx_br_nationality" defaultValue="Foreign" /> Foreign
              </label>
            </div>
          </fieldset>
          <div className="form-group">
            <label htmlFor="tx-br-occupants">Number of Occupants</label>
            <input
              type="number"
              id="tx-br-occupants"
              name="num_occupants"
              min="1"
              step="1"
              defaultValue="1"
              required
              onChange={refreshTransactionAvailability}
            />
          </div>
          <div className="form-group">
            <label htmlFor="tx-br-check-in">Check-in Date</label>
            <input
              type="date"
              id="tx-br-check-in"
              name="date_check_in"
              required
              onChange={refreshTransactionAvailability}
            />
          </div>
          <div className="form-group">
            <label htmlFor="tx-br-check-out">Check-out Date</label>
            <input
              type="date"
              id="tx-br-check-out"
              name="date_check_out"
              required
              onChange={refreshTransactionAvailability}
            />
          </div>
          <div className="form-group">
            <label htmlFor="tx-br-room-type">Room Type</label>
            <select
              id="tx-br-room-type"
              name="room_type"
              required
              onChange={refreshTransactionAvailability}
            >
              <option value="">-- Select Room Type --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="tx-br-room-num">Room Number (Available)</label>
            <select id="tx-br-room-num" name="room_num" required disabled>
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
            data-discard="tx-book-room-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <div id="tx-pay-bill-section" className="operation-form hidden">
        <h3 className="form-title">Pay a Bill (Update)</h3>
        <form
          id="tx-pay-search-form"
          className="inline-search-form"
          noValidate
          onSubmit={handleTxPaySearchFormSubmit}
        >
          <div className="form-group">
            <label htmlFor="tx-pay-email">Guest Email</label>
            <input type="email" id="tx-pay-email" name="email" required />
          </div>
          <button type="submit" className="btn btn-secondary">
            Search
          </button>
        </form>

        <div id="tx-pay-bill-picker" className="form-group hidden">
          <label htmlFor="tx-pay-bill-select">Select Outstanding Bill</label>
          <select id="tx-pay-bill-select" onChange={handleTxPayBillSelectChange}></select>
        </div>

        <form
          id="tx-pay-submit-form"
          className="hidden"
          noValidate
          onSubmit={handleTxPaySubmitFormSubmit}
        >
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="tx-pay-guest-name">Guest Name</label>
              <input type="text" id="tx-pay-guest-name" readOnly />
            </div>
            <div className="form-group">
              <label htmlFor="tx-pay-billing-id">Billing ID (Payment Code)</label>
              <input type="text" id="tx-pay-billing-id" readOnly />
            </div>
            <div className="form-group">
              <label htmlFor="tx-pay-booking-code">Booking Code</label>
              <input type="text" id="tx-pay-booking-code" readOnly />
            </div>
            <div className="form-group">
              <label htmlFor="tx-pay-amount-due">Amount Due</label>
              <input type="text" id="tx-pay-amount-due" readOnly />
            </div>
            <div className="form-group">
              <label htmlFor="tx-pay-amount-paid">Current Amount Paid</label>
              <input type="text" id="tx-pay-amount-paid" readOnly />
            </div>
            <div className="form-group">
              <label htmlFor="tx-pay-balance">Outstanding Balance</label>
              <input type="text" id="tx-pay-balance" readOnly />
            </div>
            <div className="form-group">
              <label htmlFor="tx-pay-payment-amount">Payment Amount</label>
              <input
                type="number"
                id="tx-pay-payment-amount"
                name="payment_amount"
                min="0.01"
                step="0.01"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="tx-pay-method">Payment Method</label>
              <select id="tx-pay-method" name="payment_method" required>
                <option value="">-- Select Payment Method --</option>
                <option value="Cash">Cash</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="GCash">GCash</option>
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
              id="tx-pay-discard"
              onClick={handleTxPayDiscardClick}
            >
              Discard
            </button>
          </div>
        </form>
      </div>

      <form
        id="tx-cancel-service-form"
        className="operation-form hidden"
        noValidate
        onSubmit={handleTxCancelServiceFormSubmit}
      >
        <h3 className="form-title">Cancel Room Service (Delete)</h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="tx-cs-room-num">Room Number</label>
            <select id="tx-cs-room-num" name="room_num" required onChange={handleTxCsRoomNumChange}>
              <option value="">-- Select Room Number --</option>
            </select>
          </div>
          <div className="form-group form-group-wide">
            <label htmlFor="tx-cs-request-select">Room Service Request</label>
            <select
              id="tx-cs-request-select"
              name="request_id"
              required
              disabled
              onChange={handleTxCsRequestSelectChange}
            >
              <option value="">-- Select Room Number First --</option>
            </select>
          </div>
        </div>

        <div id="tx-cs-details" className="confirm-preview hidden">
          <div>
            <strong>Service Record ID:</strong> <span id="tx-cs-det-id"></span>
          </div>
          <div>
            <strong>Booking Code:</strong> <span id="tx-cs-det-booking"></span>
          </div>
          <div>
            <strong>Request Type:</strong> <span id="tx-cs-det-type"></span>
          </div>
          <div>
            <strong>Request Fee:</strong> <span id="tx-cs-det-fee"></span>
          </div>
          <div>
            <strong>Request Status:</strong> <span id="tx-cs-det-status"></span>
          </div>
          <div>
            <strong>Request Date:</strong> <span id="tx-cs-det-date"></span>
          </div>
          <p id="tx-cs-complete-warning" className="inline-warning hidden">
            Completed room service requests cannot be cancelled in this transaction.
          </p>
        </div>

        <div className="form-actions">
          <button type="submit" id="tx-cs-submit" className="btn btn-danger" disabled>
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            id="tx-cs-discard"
            onClick={handleTxCsDiscardClick}
          >
            Discard
          </button>
        </div>
      </form>
    </>
  );
}

export default memo(Transactions);
