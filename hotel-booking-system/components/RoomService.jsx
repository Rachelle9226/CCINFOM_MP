import { memo, useState } from 'react';
import {
  handleServiceCreateFormSubmit,
  handleServiceUpdateSelectChange,
  handleServiceUpdateFormSubmit,
  handleServiceDeleteSelectChange,
  handleServiceDeleteFormSubmit,
  discardForm,
  switchMode,
} from '../script.js';

// these forms use the service handlers from script.js
function RoomService() {
  const [mode, setMode] = useState('create');

  function changeMode(value) {
    setMode(value);
    switchMode('room-service', value);
  }

  return (
    <>
      <div className="page-header">
        <h2>Room Service</h2>
        <div className="mode-buttons" data-section="room-service">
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
        id="service-message"
        className="message-box hidden"
        role="status"
        aria-live="polite"
      ></div>

      <form
        id="service-create-form"
        className={mode === 'create' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleServiceCreateFormSubmit}
      >
        <h3 className="form-title">Create Room Service Request</h3>
        <div className="form-grid">
          <div className="form-group form-group-wide">
            <label htmlFor="service-create-booking">
              Booking (determines Guest ID &amp; Room Number)
            </label>
            <select id="service-create-booking" name="booking_code" required>
              <option value="">-- Select Booking --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="service-create-type">Request Type</label>
            <input
              id="service-create-type"
              name="request_type"
              list="service-type-suggestions"
              maxLength="45"
              required
            />
            <datalist id="service-type-suggestions"></datalist>
          </div>
          <div className="form-group">
            <label htmlFor="service-create-fee">Request Fee</label>
            <input
              type="number"
              id="service-create-fee"
              name="request_fee"
              min="0"
              step="0.01"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="service-create-status">Request Status</label>
            <select id="service-create-status" name="request_status" required>
              <option value="Ongoing">Ongoing</option>
              <option value="Incomplete">Incomplete</option>
              <option value="Complete">Complete</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="service-create-date">Request Date</label>
            <input type="date" id="service-create-date" name="request_date" required />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="service-create-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <form
        id="service-update-form"
        className={mode === 'update' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleServiceUpdateFormSubmit}
      >
        <h3 className="form-title">Update Room Service Request</h3>
        <div className="form-grid">
          <div className="form-group form-group-wide">
            <label htmlFor="service-update-select">
              Select Service Record (or click a table row)
            </label>
            <select
              id="service-update-select"
              name="request_id"
              required
              onChange={handleServiceUpdateSelectChange}
            >
              <option value="">-- Select Service Request --</option>
            </select>
          </div>
          <div className="form-group form-group-wide">
            <label htmlFor="service-update-booking">Booking</label>
            <select id="service-update-booking" name="booking_code" disabled>
              <option value="">-- Select Booking --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="service-update-type">Request Type</label>
            <input
              id="service-update-type"
              name="request_type"
              list="service-type-suggestions"
              maxLength="45"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="service-update-fee">
              Request Fee <span className="field-hint">(editing does not change the bill)</span>
            </label>
            <input
              type="number"
              id="service-update-fee"
              name="request_fee"
              min="0"
              step="0.01"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="service-update-status">Request Status</label>
            <select id="service-update-status" name="request_status" required>
              <option value="Ongoing">Ongoing</option>
              <option value="Incomplete">Incomplete</option>
              <option value="Complete">Complete</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="service-update-date">Request Date</label>
            <input type="date" id="service-update-date" name="request_date" required />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="service-update-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <form
        id="service-delete-form"
        className={mode === 'delete' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleServiceDeleteFormSubmit}
      >
        <h3 className="form-title">Delete Room Service Request</h3>
        <div className="form-grid">
          <div className="form-group form-group-wide">
            <label htmlFor="service-delete-select">
              Select Service Record to Delete (or click a table row)
            </label>
            <select
              id="service-delete-select"
              name="request_id"
              required
              onChange={handleServiceDeleteSelectChange}
            >
              <option value="">-- Select Service Request --</option>
            </select>
          </div>
        </div>
        <div id="service-delete-preview" className="confirm-preview hidden"></div>
        <div className="form-actions">
          <button type="submit" className="btn btn-danger">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="service-delete-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <div className="table-container">
        <table className="data-table" id="service-table">
          <thead>
            <tr>
              <th>Service ID</th>
              <th>Booking Code</th>
              <th>Guest ID</th>
              <th>Room Number</th>
              <th>Request Type</th>
              <th className="num">Request Fee</th>
              <th>Request Status</th>
              <th>Request Date</th>
            </tr>
          </thead>
          <tbody id="service-table-body">
            <tr>
              <td colSpan="8" className="empty-cell">
                Loading room service requests...
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

export default memo(RoomService);
