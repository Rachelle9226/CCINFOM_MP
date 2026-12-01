import { memo, useState } from 'react';
import {
  selectReport,
  generateRoomInventoryReport,
  generateRoomServiceReport,
  generateBookingReport,
  generateGuestBillingReport,
} from '../reports.js';

function ReportGeneration() {
  const [report, setReport] = useState('room-inventory');

  // change the report form and clear the last output
  function changeReport(value) {
    setReport(value);
    selectReport(value);
  }

  return (
    <>
      <div className="page-header">
        <h2>Report Generation</h2>
      </div>

      <div className="report-selector" role="group" aria-label="Select Report">
        <button
          type="button"
          className={report === 'room-inventory' ? 'btn btn-mode active' : 'btn btn-mode'}
          data-report="room-inventory"
          onClick={() => changeReport('room-inventory')}
        >
          Room Inventory Report
        </button>
        <button
          type="button"
          className={report === 'room-service' ? 'btn btn-mode active' : 'btn btn-mode'}
          data-report="room-service"
          onClick={() => changeReport('room-service')}
        >
          Room Service Report
        </button>
        <button
          type="button"
          className={report === 'booking-record' ? 'btn btn-mode active' : 'btn btn-mode'}
          data-report="booking-record"
          onClick={() => changeReport('booking-record')}
        >
          Booking Record Report
        </button>
        <button
          type="button"
          className={report === 'guest-billing' ? 'btn btn-mode active' : 'btn btn-mode'}
          data-report="guest-billing"
          onClick={() => changeReport('guest-billing')}
        >
          Guest Billing Report
        </button>
      </div>

      <div
        id="report-message"
        className="message-box hidden"
        role="status"
        aria-live="polite"
      ></div>

      <form
        id="report-form-room-inventory"
        className={
          report === 'room-inventory'
            ? 'operation-form report-form'
            : 'operation-form report-form hidden'
        }
        noValidate
        onSubmit={generateRoomInventoryReport}
      >
        <h3 className="form-title">
          Room Inventory Report — Registered Guests by Room Type (Month &amp; Year)
        </h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="rep1-room-type">Room Type</label>
            <select id="rep1-room-type" name="room_type" required>
              <option value="">-- Select Room Type --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="rep1-month">Month</label>
            <select id="rep1-month" name="month" required>
              <option value="">-- Select Month --</option>
              <option value="1">January</option>
              <option value="2">February</option>
              <option value="3">March</option>
              <option value="4">April</option>
              <option value="5">May</option>
              <option value="6">June</option>
              <option value="7">July</option>
              <option value="8">August</option>
              <option value="9">September</option>
              <option value="10">October</option>
              <option value="11">November</option>
              <option value="12">December</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="rep1-year">Year</label>
            <input type="number" id="rep1-year" name="year" min="1900" max="2100" required />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Generate
          </button>
        </div>
      </form>

      <form
        id="report-form-room-service"
        className={
          report === 'room-service'
            ? 'operation-form report-form'
            : 'operation-form report-form hidden'
        }
        noValidate
        onSubmit={generateRoomServiceReport}
      >
        <h3 className="form-title">
          Room Service Report — Requests by Foreign Guests in Date Range
        </h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="rep2-request-type">Request Type</label>
            <select id="rep2-request-type" name="request_type" required>
              <option value="">-- Select Request Type --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="rep2-start-date">Start Date</label>
            <input type="date" id="rep2-start-date" name="start_date" required />
          </div>
          <div className="form-group">
            <label htmlFor="rep2-end-date">End Date</label>
            <input type="date" id="rep2-end-date" name="end_date" required />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Generate
          </button>
        </div>
      </form>

      <form
        id="report-form-booking-record"
        className={
          report === 'booking-record'
            ? 'operation-form report-form'
            : 'operation-form report-form hidden'
        }
        noValidate
        onSubmit={generateBookingReport}
      >
        <h3 className="form-title">Booking Record Report — Bookings per Room Type in Year</h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="rep3-year">Year</label>
            <input type="number" id="rep3-year" name="year" min="1900" max="2100" required />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Generate
          </button>
        </div>
      </form>

      <form
        id="report-form-guest-billing"
        className={
          report === 'guest-billing'
            ? 'operation-form report-form'
            : 'operation-form report-form hidden'
        }
        noValidate
        onSubmit={generateGuestBillingReport}
      >
        <h3 className="form-title">
          Guest Billing Report — Monthly Average Incidental Charges by Room Type
        </h3>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="rep4-room-type">Room Type</label>
            <select id="rep4-room-type" name="room_type" required>
              <option value="">-- Select Room Type --</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="rep4-year">Year</label>
            <input type="number" id="rep4-year" name="year" min="1900" max="2100" required />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Generate
          </button>
        </div>
      </form>

      <div id="report-output" className="report-output hidden">
        <div className="report-header-block">
          <h3 id="report-output-title"></h3>
          <p id="report-output-params" className="report-params"></p>
          <div id="report-output-summary" className="report-summary"></div>
          <p id="report-output-note" className="form-note hidden"></p>
        </div>

        <div id="report-empty" className="empty-report hidden">
          No Records Found
        </div>

        <div id="report-results-body">
          <div className="chart-wrapper">
            <canvas id="report-chart" data-testid="report-chart"></canvas>
          </div>

          <div className="report-section">
            <h4 id="report-summary-table-title">Summary Table</h4>
            <div className="table-container">
              <table className="data-table" id="report-summary-table">
                <thead></thead>
                <tbody></tbody>
              </table>
            </div>
          </div>

          <div className="report-section">
            <h4>Supporting Database Records</h4>
            <div className="table-container">
              <table className="data-table" id="report-records-table">
                <thead></thead>
                <tbody></tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default memo(ReportGeneration);
