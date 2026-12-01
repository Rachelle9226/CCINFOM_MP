import { memo, useState } from 'react';
import {
  handleBillCBookingChange,
  handleBillCIncidentalsInput,
  handleBillCAmountPaidInput,
  handleBillingCreateFormSubmit,
  handleBillUSelectChange,
  handleBillUIncidentalsInput,
  handleBillUAmountPaidInput,
  handleBillingUpdateFormSubmit,
  handleBillDSelectChange,
  handleBillingDeleteFormSubmit,
  discardForm,
  switchMode,
} from '../script.js';

// switch between bill forms without leaving the tab
function GuestBilling() {
  const [mode, setMode] = useState('create');

  function changeMode(value) {
    setMode(value);
    switchMode('guest-billing', value);
  }

  return (
    <>
      <div className="page-header">
        <h2>Guest Billing</h2>
        <div className="mode-buttons" data-section="guest-billing">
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
        id="billing-message"
        className="message-box hidden"
        role="status"
        aria-live="polite"
      ></div>

      <form
        id="billing-create-form"
        className={mode === 'create' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleBillingCreateFormSubmit}
      >
        <h3 className="form-title">Create Guest Bill</h3>
        <p className="form-note">
          Provisional calculation: Room Charge = Base Rate &times; Nights; Amount Due = Room Charge
          + Incidental Fees; Balance = Amount Due &minus; Amount Paid.
        </p>
        <div className="form-grid">
          <div className="form-group form-group-wide">
            <label htmlFor="bill-c-booking">Booking Code</label>
            <select
              id="bill-c-booking"
              name="booking_code"
              required
              onChange={handleBillCBookingChange}
            >
              <option value="">-- Select Booking --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bill-c-room-charge">Room Charge (Calculated)</label>
            <input type="text" id="bill-c-room-charge" readOnly placeholder="Select booking" />
          </div>
          <div className="form-group">
            <label htmlFor="bill-c-incidentals">
              Incidental Fees <span className="field-hint">(defaults to 0)</span>
            </label>
            <input
              type="number"
              id="bill-c-incidentals"
              name="incidental_fees"
              min="0"
              step="0.01"
              placeholder="0.00"
              onInput={handleBillCIncidentalsInput}
            />
          </div>
          <div className="form-group">
            <label htmlFor="bill-c-amount-due">Amount Due (Calculated)</label>
            <input type="text" id="bill-c-amount-due" readOnly placeholder="Auto-calculated" />
          </div>
          <div className="form-group">
            <label htmlFor="bill-c-amount-paid">Amount Paid</label>
            <input
              type="number"
              id="bill-c-amount-paid"
              name="amount_paid"
              min="0"
              step="0.01"
              defaultValue="0"
              required
              onInput={handleBillCAmountPaidInput}
            />
          </div>
          <div className="form-group">
            <label htmlFor="bill-c-balance">Balance (Calculated)</label>
            <input type="text" id="bill-c-balance" readOnly placeholder="Auto-calculated" />
          </div>
          <div className="form-group">
            <label htmlFor="bill-c-method">
              Payment Method <span className="field-hint">(optional)</span>
            </label>
            <select id="bill-c-method" name="payment_method">
              <option value="">-- None (NULL) --</option>
              <option value="Cash">Cash</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Debit Card">Debit Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="GCash">GCash</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bill-c-status">Billing Status</label>
            <select id="bill-c-status" name="billing_status" required>
              <option value="Unpaid">Unpaid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bill-c-date-issued">Date Issued</label>
            <input type="date" id="bill-c-date-issued" name="date_issued" required />
          </div>
          <div className="form-group">
            <label htmlFor="bill-c-date-paid">
              Date Paid <span className="field-hint">(optional)</span>
            </label>
            <input type="date" id="bill-c-date-paid" name="date_paid" />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="billing-create-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <form
        id="billing-update-form"
        className={mode === 'update' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleBillingUpdateFormSubmit}
      >
        <h3 className="form-title">Update Guest Bill</h3>
        <div className="form-grid">
          <div className="form-group form-group-wide">
            <label htmlFor="bill-u-select">Select Bill / Payment Code (or click a table row)</label>
            <select
              id="bill-u-select"
              name="billing_id"
              required
              onChange={handleBillUSelectChange}
            >
              <option value="">-- Select Bill --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-booking">Booking Code (Read-only)</label>
            <input type="text" id="bill-u-booking" readOnly />
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-room-charge">Room Charge (Calculated)</label>
            <input type="text" id="bill-u-room-charge" readOnly />
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-incidentals">
              Incidental Fees <span className="field-hint">(defaults to 0)</span>
            </label>
            <input
              type="number"
              id="bill-u-incidentals"
              name="incidental_fees"
              min="0"
              step="0.01"
              placeholder="0.00"
              onInput={handleBillUIncidentalsInput}
            />
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-amount-due">Amount Due (Calculated)</label>
            <input type="text" id="bill-u-amount-due" readOnly />
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-amount-paid">Amount Paid</label>
            <input
              type="number"
              id="bill-u-amount-paid"
              name="amount_paid"
              min="0"
              step="0.01"
              required
              onInput={handleBillUAmountPaidInput}
            />
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-balance">Balance (Calculated)</label>
            <input type="text" id="bill-u-balance" readOnly />
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-method">
              Payment Method <span className="field-hint">(optional)</span>
            </label>
            <select id="bill-u-method" name="payment_method">
              <option value="">-- None (NULL) --</option>
              <option value="Cash">Cash</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Debit Card">Debit Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="GCash">GCash</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-status">Billing Status</label>
            <select id="bill-u-status" name="billing_status" required>
              <option value="Unpaid">Unpaid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-date-issued">Date Issued</label>
            <input type="date" id="bill-u-date-issued" name="date_issued" required />
          </div>
          <div className="form-group">
            <label htmlFor="bill-u-date-paid">
              Date Paid <span className="field-hint">(optional)</span>
            </label>
            <input type="date" id="bill-u-date-paid" name="date_paid" />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="billing-update-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <form
        id="billing-delete-form"
        className={mode === 'delete' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleBillingDeleteFormSubmit}
      >
        <h3 className="form-title">Delete Guest Bill</h3>
        <div className="form-grid">
          <div className="form-group form-group-wide">
            <label htmlFor="bill-d-select">Select Bill to Delete (or click a table row)</label>
            <select
              id="bill-d-select"
              name="billing_id"
              required
              onChange={handleBillDSelectChange}
            >
              <option value="">-- Select Bill --</option>
            </select>
          </div>
        </div>
        <div id="billing-delete-preview" className="confirm-preview hidden"></div>
        <div className="form-actions">
          <button type="submit" className="btn btn-danger">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="billing-delete-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <div className="table-container">
        <table className="data-table" id="billing-table">
          <thead>
            <tr>
              <th>Payment Code</th>
              <th>Booking Code</th>
              <th className="num">Amount Due</th>
              <th className="num">Room Charge</th>
              <th className="num">Incidental Fees</th>
              <th className="num">Amount Paid</th>
              <th>Payment Method</th>
              <th>Billing Status</th>
              <th className="num">Balance</th>
              <th>Date Issued</th>
              <th>Date Paid</th>
            </tr>
          </thead>
          <tbody id="billing-table-body">
            <tr>
              <td colSpan="11" className="empty-cell">
                Loading guest billing records...
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

export default memo(GuestBilling);
