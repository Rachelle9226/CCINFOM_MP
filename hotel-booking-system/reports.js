import Chart from 'chart.js/auto';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// keep one chart so the old one can be removed before drawing again
let activeReportChart = null;
let currentSelectedReport = 'room-inventory';
let reportRequestCounter = 0;

function formatMoney(value) {
  if (value === null || value === undefined) return 'NULL';
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function setReportMessage(type, text) {
  const box = document.getElementById('report-message');
  if (!text) {
    box.className = 'message-box hidden';
    box.textContent = '';
    return;
  }
  box.className = `message-box ${type}`;
  box.textContent = text;
}

function destroyActiveChart() {
  if (activeReportChart) {
    activeReportChart.destroy();
    activeReportChart = null;
  }
}

function clearReportOutput() {
  destroyActiveChart();
  document.getElementById('report-output').classList.add('hidden');
}

// build the report headers and rows from the returned results
function buildTable(tableId, headers, rows) {
  const table = document.getElementById(tableId);
  const thead = table.querySelector('thead');
  const tbody = table.querySelector('tbody');

  thead.replaceChildren();
  tbody.replaceChildren();

  const headerRow = document.createElement('tr');
  for (const h of headers) {
    const th = document.createElement('th');
    th.textContent = h.label;
    if (h.numeric) th.className = 'num';
    headerRow.appendChild(th);
  }
  thead.appendChild(headerRow);

  if (rows.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = headers.length;
    td.className = 'empty-cell';
    td.textContent = 'No Records Found';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  for (const row of rows) {
    const tr = document.createElement('tr');
    for (let i = 0; i < headers.length; i++) {
      const td = document.createElement('td');
      const val = row[i];
      if (headers[i].numeric) td.className = 'num';
      if (val === null || val === undefined) {
        const span = document.createElement('span');
        span.className = 'null-val';
        span.textContent = 'NULL';
        td.appendChild(span);
      } else {
        td.textContent = String(val);
      }
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

// common heading, totals and empty-result message for the reports
function renderReportShell(title, paramsText, stats, noteText, isEmpty) {
  const output = document.getElementById('report-output');
  output.classList.remove('hidden');

  document.getElementById('report-output-title').textContent = title;
  document.getElementById('report-output-params').textContent = paramsText;

  const summaryEl = document.getElementById('report-output-summary');
  summaryEl.replaceChildren();
  for (const stat of stats) {
    const div = document.createElement('div');
    div.className = 'report-stat';
    div.appendChild(document.createTextNode(stat.label + ':'));
    const strong = document.createElement('strong');
    strong.textContent = String(stat.value);
    div.appendChild(strong);
    summaryEl.appendChild(div);
  }

  const noteEl = document.getElementById('report-output-note');
  if (noteText) {
    noteEl.textContent = noteText;
    noteEl.classList.remove('hidden');
  } else {
    noteEl.textContent = '';
    noteEl.classList.add('hidden');
  }

  const emptyEl = document.getElementById('report-empty');
  const resultsBody = document.getElementById('report-results-body');
  if (isEmpty) {
    destroyActiveChart();
    emptyEl.classList.remove('hidden');
    resultsBody.classList.add('hidden');
  } else {
    emptyEl.classList.add('hidden');
    resultsBody.classList.remove('hidden');
  }
}

// use the same brown and gold palette as the page
function renderChart(config) {
  destroyActiveChart();
  Chart.defaults.font.family = 'Arial, sans-serif';
  Chart.defaults.color = '#555';
  const colors = ['#795526', '#b38a4c', '#d9bd82'];
  config.data.datasets.forEach((dataset) => {
    dataset.backgroundColor = currentSelectedReport === 'booking-record'
      ? config.data.labels.map((_, index) => colors[index % colors.length])
      : colors[0];
    dataset.borderColor = colors[0];
  });
  const canvas = document.getElementById('report-chart');
  const ctx = canvas.getContext('2d');
  activeReportChart = new Chart(ctx, config);
}

// request the report calculations from the backend
async function fetchReportJson(url) {
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to generate report.');
  }
  return data;
}

// guest counts for the selected room type and check-in month
export async function generateRoomInventoryReport(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitBtn = form.querySelector('button[type="submit"]');
  setReportMessage('', '');

  const roomType = document.getElementById('rep1-room-type').value;
  const month = Number(document.getElementById('rep1-month').value);
  const year = Number(document.getElementById('rep1-year').value);

  if (!roomType) {
    setReportMessage('error', 'Please select a Room Type.');
    return;
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    setReportMessage('error', 'Please select a valid Month.');
    return;
  }
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    setReportMessage('error', 'Please enter a valid 4-digit Year.');
    return;
  }

  const requestId = ++reportRequestCounter;
  const expectedReport = 'room-inventory';
  submitBtn.disabled = true;

  try {
    const query = new URLSearchParams({
      room_type: roomType,
      month: String(month),
      year: String(year),
    });
    const data = await fetchReportJson(`/api/reports/room-inventory?${query.toString()}`);

    if (requestId !== reportRequestCounter || currentSelectedReport !== expectedReport) {
      return;
    }

    const monthLabel = MONTH_NAMES[month - 1];
    const isEmpty = data.records.length === 0;

    renderReportShell(
      'Room Inventory Report',
      `Room Type: ${roomType} | Period: ${monthLabel} ${year}`,
      [
        {
          label: 'Number of Registered Guests (Distinct)',
          value: data.summary.distinct_registered_guests,
        },
        { label: 'Matching Bookings', value: data.summary.total_bookings },
        { label: 'Total Occupants (Supporting Statistic)', value: data.summary.total_occupants },
      ],
      data.summary.note,
      isEmpty
    );

    if (isEmpty) return;

    renderChart({
      type: 'bar',
      data: {
        labels: data.daily_distribution.map((d) => String(d.day)),
        datasets: [
          {
            label: 'Distinct Registered Guests',
            data: data.daily_distribution.map((d) => d.distinct_guests),
            backgroundColor: '#8c3f4d',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          title: {
            display: true,
            text: `Distinct Registered Guests Checking In (${roomType} — ${monthLabel} ${year})`,
          },
        },
        scales: {
          x: { title: { display: true, text: `Day of ${monthLabel} ${year}` } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            title: { display: true, text: 'Distinct Guests (Count)' },
          },
        },
      },
    });

    document.getElementById('report-summary-table-title').textContent =
      'Daily Distinct Registered Guests (Check-in Dates with Activity)';
    const activeDays = data.daily_distribution.filter((d) => d.distinct_guests > 0);
    buildTable(
      'report-summary-table',
      [{ label: 'Check-in Date' }, { label: 'Distinct Registered Guests', numeric: true }],
      activeDays.map((d) => [d.date, d.distinct_guests])
    );

    buildTable(
      'report-records-table',
      [
        { label: 'Booking Code' },
        { label: 'Guest ID' },
        { label: 'Guest Name' },
        { label: 'Room Number' },
        { label: 'Room Type' },
        { label: 'Check-in Date' },
        { label: 'Check-out Date' },
        { label: 'Number of Occupants', numeric: true },
      ],
      data.records.map((r) => [
        r.booking_code,
        r.guest_id,
        r.guest_name,
        r.room_num,
        r.room_type,
        r.date_check_in,
        r.date_check_out,
        r.num_occupants,
      ])
    );
  } catch (err) {
    if (requestId === reportRequestCounter) {
      setReportMessage('error', err.message);
    }
  } finally {
    submitBtn.disabled = false;
  }
}

// foreign guests' requests within the selected date range
export async function generateRoomServiceReport(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitBtn = form.querySelector('button[type="submit"]');
  setReportMessage('', '');

  const requestType = document.getElementById('rep2-request-type').value;
  const startDate = document.getElementById('rep2-start-date').value;
  const endDate = document.getElementById('rep2-end-date').value;

  if (!requestType) {
    setReportMessage('error', 'Please select a Request Type.');
    return;
  }
  if (!startDate || !endDate) {
    setReportMessage('error', 'Please enter both Start Date and End Date.');
    return;
  }
  if (endDate < startDate) {
    setReportMessage('error', 'End Date cannot be earlier than Start Date.');
    return;
  }

  const requestId = ++reportRequestCounter;
  const expectedReport = 'room-service';
  submitBtn.disabled = true;

  try {
    const query = new URLSearchParams({
      request_type: requestType,
      start_date: startDate,
      end_date: endDate,
    });
    const data = await fetchReportJson(`/api/reports/room-service?${query.toString()}`);

    if (requestId !== reportRequestCounter || currentSelectedReport !== expectedReport) {
      return;
    }

    const isEmpty = data.records.length === 0;

    renderReportShell(
      'Room Service Report',
      `Request Type: ${requestType} | Date Range: ${startDate} to ${endDate} | Nationality: Foreign`,
      [
        {
          label: 'Total Number of Requests from Foreign Guests',
          value: data.summary.total_foreign_requests,
        },
      ],
      'Includes all matching room service requests from Foreign guests regardless of request status.',
      isEmpty
    );

    if (isEmpty) return;

    renderChart({
      type: 'bar',
      data: {
        labels: data.daily_distribution.map((d) => d.date),
        datasets: [
          {
            label: `${requestType} Requests (Foreign Guests)`,
            data: data.daily_distribution.map((d) => d.request_count),
            backgroundColor: '#8c3f4d',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          title: {
            display: true,
            text: `Foreign Guest "${requestType}" Requests per Day (${startDate} to ${endDate})`,
          },
        },
        scales: {
          x: { title: { display: true, text: 'Request Date' } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            title: { display: true, text: 'Number of Requests' },
          },
        },
      },
    });

    document.getElementById('report-summary-table-title').textContent =
      'Daily Request Frequency (Dates with Requests)';
    const nonZeroDays = data.daily_distribution.filter((d) => d.request_count > 0);
    buildTable(
      'report-summary-table',
      [{ label: 'Request Date' }, { label: 'Number of Requests', numeric: true }],
      nonZeroDays.map((d) => [d.date, d.request_count])
    );

    buildTable(
      'report-records-table',
      [
        { label: 'Service Record ID' },
        { label: 'Booking Code' },
        { label: 'Guest ID' },
        { label: 'Guest Name' },
        { label: 'Nationality' },
        { label: 'Request Type' },
        { label: 'Request Fee', numeric: true },
        { label: 'Request Status' },
        { label: 'Request Date' },
      ],
      data.records.map((r) => [
        r.request_id,
        r.booking_code,
        r.guest_id,
        r.guest_name,
        r.nationality,
        r.request_type,
        r.request_fee === null ? null : formatMoney(r.request_fee),
        r.request_status,
        r.request_date,
      ])
    );
  } catch (err) {
    if (requestId === reportRequestCounter) {
      setReportMessage('error', err.message);
    }
  } finally {
    submitBtn.disabled = false;
  }
}

// yearly booking counts and percentages by room type
export async function generateBookingReport(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitBtn = form.querySelector('button[type="submit"]');
  setReportMessage('', '');

  const year = Number(document.getElementById('rep3-year').value);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    setReportMessage('error', 'Please enter a valid 4-digit Year.');
    return;
  }

  const requestId = ++reportRequestCounter;
  const expectedReport = 'booking-record';
  submitBtn.disabled = true;

  try {
    const query = new URLSearchParams({ year: String(year) });
    const data = await fetchReportJson(`/api/reports/booking-record?${query.toString()}`);

    if (requestId !== reportRequestCounter || currentSelectedReport !== expectedReport) {
      return;
    }

    const isEmpty = data.summary.total_bookings === 0;

    renderReportShell(
      'Booking Record Report',
      `Year: ${year} (Filtered by Check-in Date)`,
      [{ label: `Total Bookings in ${year}`, value: data.summary.total_bookings }],
      'Counts booking records grouped by room type (not distinct guests or total occupants).',
      isEmpty
    );

    if (isEmpty) return;

    renderChart({
      type: 'bar',
      data: {
        labels: data.breakdown.map((b) => b.room_type),
        datasets: [
          {
            label: 'Number of Bookings',
            data: data.breakdown.map((b) => b.booking_count),
            backgroundColor: '#8c3f4d',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          title: {
            display: true,
            text: `Number of Bookings per Room Type (${year})`,
          },
        },
        scales: {
          x: { title: { display: true, text: 'Room Type' } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            title: { display: true, text: 'Number of Bookings' },
          },
        },
      },
    });

    document.getElementById('report-summary-table-title').textContent =
      'Bookings Summary by Room Type';
    buildTable(
      'report-summary-table',
      [
        { label: 'Room Type' },
        { label: 'Number of Bookings', numeric: true },
        { label: 'Percentage of Total Bookings', numeric: true },
      ],
      data.breakdown.map((b) => [b.room_type, b.booking_count, `${b.percentage.toFixed(2)}%`])
    );

    buildTable(
      'report-records-table',
      [
        { label: 'Booking Code' },
        { label: 'Guest ID' },
        { label: 'Room Number' },
        { label: 'Room Type' },
        { label: 'Check-in Date' },
        { label: 'Check-out Date' },
        { label: 'Number of Occupants', numeric: true },
      ],
      data.records.map((r) => [
        r.booking_code,
        r.guest_id,
        r.room_num,
        r.room_type,
        r.date_check_in,
        r.date_check_out,
        r.num_occupants,
      ])
    );
  } catch (err) {
    if (requestId === reportRequestCounter) {
      setReportMessage('error', err.message);
    }
  } finally {
    submitBtn.disabled = false;
  }
}

// monthly incidental-fee averages for the selected room type and year
export async function generateGuestBillingReport(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitBtn = form.querySelector('button[type="submit"]');
  setReportMessage('', '');

  const roomType = document.getElementById('rep4-room-type').value;
  const year = Number(document.getElementById('rep4-year').value);

  if (!roomType) {
    setReportMessage('error', 'Please select a Room Type.');
    return;
  }
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    setReportMessage('error', 'Please enter a valid 4-digit Year.');
    return;
  }

  const requestId = ++reportRequestCounter;
  const expectedReport = 'guest-billing';
  submitBtn.disabled = true;

  try {
    const query = new URLSearchParams({ room_type: roomType, year: String(year) });
    const data = await fetchReportJson(`/api/reports/guest-billing?${query.toString()}`);

    if (requestId !== reportRequestCounter || currentSelectedReport !== expectedReport) {
      return;
    }

    const isEmpty = data.records.length === 0;

    renderReportShell(
      'Guest Billing Report',
      `Room Type: ${roomType} | Year: ${year} (Grouped by Date Issued)`,
      [
        {
          label: 'Applicable Bills (Non-NULL Incidentals)',
          value: data.summary.applicable_bill_count,
        },
        {
          label: 'Overall Average Incidental Charges',
          value:
            data.summary.overall_average_incidental === null
              ? 'N/A'
              : formatMoney(data.summary.overall_average_incidental),
        },
      ],
      data.summary.null_policy,
      isEmpty
    );

    if (isEmpty) return;

    renderChart({
      type: 'line',
      data: {
        labels: data.monthly.map((m) => m.month_name.slice(0, 3)),
        datasets: [
          {
            label: 'Average Incidental Charges per Bill',
            data: data.monthly.map((m) => m.average_incidental_charges),
            borderColor: '#8c3f4d',
            backgroundColor: '#8c3f4d',
            spanGaps: false,
            tension: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          title: {
            display: true,
            text: `Monthly Average Incidental Charges (${roomType} — ${year})`,
          },
        },
        scales: {
          x: { title: { display: true, text: `Month (${year})` } },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Average Incidental Charges (Currency)' },
          },
        },
      },
    });

    document.getElementById('report-summary-table-title').textContent =
      'Monthly Average Incidental Charges Summary (All 12 Months)';
    buildTable(
      'report-summary-table',
      [
        { label: 'Month' },
        { label: 'Number of Bills', numeric: true },
        { label: 'Total Incidental Charges', numeric: true },
        { label: 'Average Incidental Charges per Bill', numeric: true },
      ],
      data.monthly.map((m) => [
        m.month_name,
        m.bill_count,
        m.bill_count > 0 ? formatMoney(m.total_incidental_charges) : '0.00',
        m.average_incidental_charges === null ? 'N/A' : formatMoney(m.average_incidental_charges),
      ])
    );

    buildTable(
      'report-records-table',
      [
        { label: 'Billing ID' },
        { label: 'Booking Code' },
        { label: 'Room Number' },
        { label: 'Room Type' },
        { label: 'Incidental Fees', numeric: true },
        { label: 'Date Issued' },
      ],
      data.records.map((r) => [
        r.billing_id,
        r.booking_code,
        r.room_num,
        r.room_type,
        r.incidental_fees === null ? null : formatMoney(r.incidental_fees),
        r.date_issued,
      ])
    );
  } catch (err) {
    if (requestId === reportRequestCounter) {
      setReportMessage('error', err.message);
    }
  } finally {
    submitBtn.disabled = false;
  }
}

// use the database's room and request types for the choices
export function populateReportDropdowns(roomTypes, requestTypes) {
  const rep1RoomType = document.getElementById('rep1-room-type');
  const rep4RoomType = document.getElementById('rep4-room-type');
  const rep2RequestType = document.getElementById('rep2-request-type');

  fillSelectPreservingValue(rep1RoomType, roomTypes, '-- Select Room Type --');
  fillSelectPreservingValue(rep4RoomType, roomTypes, '-- Select Room Type --');
  fillSelectPreservingValue(rep2RequestType, requestTypes, '-- Select Request Type --');
}

function fillSelectPreservingValue(selectEl, items, placeholder) {
  const prev = selectEl.value;
  selectEl.replaceChildren();

  const defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = placeholder;
  selectEl.appendChild(defaultOpt);

  for (const item of items) {
    const opt = document.createElement('option');
    opt.value = item;
    opt.textContent = item;
    selectEl.appendChild(opt);
  }

  if (prev && items.includes(prev)) {
    selectEl.value = prev;
  }
}

// clear the previous result when changing reports
export function selectReport(selected) {
  currentSelectedReport = selected;
  reportRequestCounter++;
  setReportMessage('', '');
  clearReportOutput();
}

export function cleanupReports() {
  reportRequestCounter++;
  destroyActiveChart();
}
