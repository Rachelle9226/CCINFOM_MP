import { memo, useState } from 'react';
import {
  handleRoomCreateFormSubmit,
  handleRoomUpdateSelectChange,
  handleRoomUpdateFormSubmit,
  handleRoomDeleteSelectChange,
  handleRoomDeleteFormSubmit,
  discardForm,
  switchMode,
} from '../script.js';

// only one room form is visible at a time
function RoomInventory() {
  const [mode, setMode] = useState('create');

  function changeMode(value) {
    setMode(value);
    switchMode('room-inventory', value);
  }

  return (
    <>
      <div className="page-header">
        <h2>Room Inventory</h2>
        <div className="mode-buttons" data-section="room-inventory">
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

      <div id="room-message" className="message-box hidden" role="status" aria-live="polite"></div>

      <form
        id="room-create-form"
        className={mode === 'create' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleRoomCreateFormSubmit}
      >
        <h3 className="form-title">Create Room</h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="room-create-num">Room Number</label>
            <input
              type="number"
              id="room-create-num"
              name="room_num"
              min="1"
              max="2147483647"
              step="1"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="room-create-type">Room Type</label>
            <input
              id="room-create-type"
              name="room_type"
              list="room-type-suggestions"
              maxLength="45"
              required
            />
            <datalist id="room-type-suggestions"></datalist>
          </div>
          <div className="form-group">
            <label htmlFor="room-create-capacity">Maximum Capacity</label>
            <input
              type="number"
              id="room-create-capacity"
              name="max_capacity"
              min="1"
              step="1"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="room-create-rate">Base Rate</label>
            <input
              type="number"
              id="room-create-rate"
              name="base_rate"
              min="0"
              step="0.01"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="room-create-status">Room Status</label>
            <select id="room-create-status" name="room_status" required>
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
              <option value="Maintenance">Maintenance</option>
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
            data-discard="room-create-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <form
        id="room-update-form"
        className={mode === 'update' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleRoomUpdateFormSubmit}
      >
        <h3 className="form-title">Update Room</h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="room-update-select">Select Room (or click a table row)</label>
            <select
              id="room-update-select"
              name="selected_room_num"
              required
              onChange={handleRoomUpdateSelectChange}
            >
              <option value="">-- Select Room --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="room-update-type">Room Type</label>
            <input
              id="room-update-type"
              name="room_type"
              list="room-type-suggestions"
              maxLength="45"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="room-update-capacity">Maximum Capacity</label>
            <input
              type="number"
              id="room-update-capacity"
              name="max_capacity"
              min="1"
              step="1"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="room-update-rate">Base Rate</label>
            <input
              type="number"
              id="room-update-rate"
              name="base_rate"
              min="0"
              step="0.01"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="room-update-status">Room Status</label>
            <select id="room-update-status" name="room_status" required>
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
              <option value="Maintenance">Maintenance</option>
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
            data-discard="room-update-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <form
        id="room-delete-form"
        className={mode === 'delete' ? 'operation-form' : 'operation-form hidden'}
        noValidate
        onSubmit={handleRoomDeleteFormSubmit}
      >
        <h3 className="form-title">Delete Room</h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="room-delete-select">Select Room to Delete (or click a table row)</label>
            <select
              id="room-delete-select"
              name="selected_room_num"
              required
              onChange={handleRoomDeleteSelectChange}
            >
              <option value="">-- Select Room --</option>
            </select>
          </div>
        </div>
        <div id="room-delete-preview" className="confirm-preview hidden"></div>
        <div className="form-actions">
          <button type="submit" className="btn btn-danger">
            Submit
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-discard="room-delete-form"
            onClick={discardForm}
          >
            Discard
          </button>
        </div>
      </form>

      <div className="table-container">
        <table className="data-table" id="room-table">
          <thead>
            <tr>
              <th>Room Number</th>
              <th>Room Type</th>
              <th className="num">Maximum Capacity</th>
              <th className="num">Base Rate</th>
              <th>Room Status</th>
            </tr>
          </thead>
          <tbody id="room-table-body">
            <tr>
              <td colSpan="5" className="empty-cell">
                Loading room inventory...
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

export default memo(RoomInventory);
