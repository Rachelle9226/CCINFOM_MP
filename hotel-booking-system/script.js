import { populateReportDropdowns } from './reports.js';
import { apiRequest, createRecord, updateRecord, deleteRecord } from './ApiClient.js';

// keep loaded records for the tables and dropdown choices
let allRooms = [];
let visibleRooms = [];
let allRoomServices = [];
let visibleRoomServices = [];
let allBookings = [];
let visibleBookings = [];
let allBills = [];
let visibleBills = [];

const activeModes = {
  'room-inventory': 'create',
  'room-service': 'create',
  'booking-record': 'create',
  'guest-billing': 'create',
};

// track forms that are still submitting
const busyForms = new Set();
let bookingCreateAvailReqId = 0;
let txBookAvailReqId = 0;
let cancelServiceReqId = 0;
let payBillSearchReqId = 0;
let foundOutstandingBills = [];
let foundCancelServices = [];

// treat blank input as no value instead of saving spaces
function emptyToNull(value) {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed === '' ? null : trimmed;
}

function emptyToNullNumber(value) {
  const str = emptyToNull(value);
  return str === null ? null : Number(str);
}

function formatMoney(value) {
  if (value === null || value === undefined || value === '') return null;
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function showMessage(elementId, type, text) {
  const box = document.getElementById(elementId);
  if (!text) {
    box.className = 'message-box hidden';
    box.textContent = '';
    return;
  }
  box.className = `message-box ${type}`;
  box.textContent = text;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function calculateNightsClient(checkIn, checkOut) {
  if (!checkIn || !checkOut) return null;
  const start = Date.parse(checkIn + 'T00:00:00Z');
  const end = Date.parse(checkOut + 'T00:00:00Z');
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  const diff = Math.round((end - start) / 86400000);
  return diff > 0 ? diff : null;
}

function createTextCell(value, isNumeric = false, isStatus = false) {
  const td = document.createElement('td');
  if (isNumeric) td.className = 'num';
  if (value === null || value === undefined || value === '') {
    const span = document.createElement('span');
    span.className = 'null-val';
    span.textContent = 'NULL';
    td.appendChild(span);
  } else if (isStatus) {
    const span = document.createElement('span');
    span.className = `status-badge status-${String(value).toLowerCase().replaceAll(' ', '-')}`;
    span.textContent = String(value);
    td.appendChild(span);
  } else {
    td.textContent = String(value);
  }
  return td;
}

// block another submit from this form until the current one finishes
async function runWithSubmitGuard(formEl, messageId, actionFn) {
  if (busyForms.has(formEl.id)) return;
  busyForms.add(formEl.id);
  const submitBtn = formEl.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;
  showMessage(messageId, '', '');

  try {
    await actionFn();
  } catch (err) {
    showMessage(messageId, 'error', err.message || 'An unexpected error occurred.');
  } finally {
    busyForms.delete(formEl.id);
    if (submitBtn) submitBtn.disabled = false;
  }
}

function populateSuggestions(listId, items) {
  const list = document.getElementById(listId);
  list.replaceChildren();
  for (const item of items) {
    const option = document.createElement('option');
    option.value = item;
    list.appendChild(option);
  }
}

// rebuild the choices and keep the selection if it still exists
function populateSelectOptions(selectEl, items, placeholder, getValue, getLabel) {
  const previous = selectEl.value;
  selectEl.replaceChildren();
  const def = document.createElement('option');
  def.value = '';
  def.textContent = placeholder;
  selectEl.appendChild(def);

  for (const item of items) {
    const opt = document.createElement('option');
    opt.value = String(getValue(item));
    opt.textContent = getLabel(item);
    selectEl.appendChild(opt);
  }

  if (previous && items.some((i) => String(getValue(i)) === previous)) {
    selectEl.value = previous;
  }
}

// refresh rooms and the room choices used by other forms
async function loadRooms(filterRoomType = '') {
  const query = filterRoomType ? `?room_type=${encodeURIComponent(filterRoomType)}` : '';
  const data = await apiRequest(`/api/rooms${query}`);
  visibleRooms = data.records;

  if (!filterRoomType) {
    allRooms = data.records;
  } else {
    const full = await apiRequest('/api/rooms');
    allRooms = full.records;
  }

  const roomTypes = data.room_types;
  populateSuggestions('room-type-suggestions', roomTypes);

  populateSelectOptions(
    document.getElementById('room-update-select'),
    allRooms,
    '-- Select Room --',
    (r) => r.room_num,
    (r) => `Room ${r.room_num} — ${r.room_type} (${r.room_status})`
  );
  populateSelectOptions(
    document.getElementById('room-delete-select'),
    allRooms,
    '-- Select Room --',
    (r) => r.room_num,
    (r) => `Room ${r.room_num} — ${r.room_type} (${r.room_status})`
  );
  populateSelectOptions(
    document.getElementById('bu-room-num'),
    allRooms,
    '-- Select Room --',
    (r) => r.room_num,
    (r) => `Room ${r.room_num} (${r.room_type}, max ${r.max_capacity}, ${r.room_status})`
  );
  populateSelectOptions(
    document.getElementById('bc-room-type'),
    roomTypes,
    '-- Select Room Type --',
    (t) => t,
    (t) => t
  );
  populateSelectOptions(
    document.getElementById('tx-br-room-type'),
    roomTypes,
    '-- Select Room Type --',
    (t) => t,
    (t) => t
  );
  populateSelectOptions(
    document.getElementById('tx-cs-room-num'),
    allRooms,
    '-- Select Room Number --',
    (r) => r.room_num,
    (r) => `Room ${r.room_num} (${r.room_type})`
  );

  syncReportDropdowns();
  renderRoomsTable();
}

function renderRoomsTable() {
  const tbody = document.getElementById('room-table-body');
  tbody.replaceChildren();

  if (visibleRooms.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'empty-cell';
    td.textContent = 'No room records found.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  const mode = activeModes['room-inventory'];
  const selectedKey =
    mode === 'update'
      ? document.getElementById('room-update-select').value
      : mode === 'delete'
        ? document.getElementById('room-delete-select').value
        : '';

  for (const room of visibleRooms) {
    const tr = document.createElement('tr');
    if (mode === 'update' || mode === 'delete') {
      tr.classList.add('selectable-row');
      if (room.room_num === selectedKey) tr.classList.add('selected-row');
      tr.addEventListener('click', () => selectRoomForActiveMode(room.room_num));
    }

    tr.appendChild(createTextCell(room.room_num));
    tr.appendChild(createTextCell(room.room_type));
    tr.appendChild(createTextCell(room.max_capacity, true));
    tr.appendChild(createTextCell(formatMoney(room.base_rate), true));
    tr.appendChild(createTextCell(room.room_status, false, true));
    tbody.appendChild(tr);
  }
}

function selectRoomForActiveMode(roomNum) {
  const mode = activeModes['room-inventory'];
  if (mode === 'update') {
    document.getElementById('room-update-select').value = roomNum;
    populateRoomUpdateForm(roomNum);
  } else if (mode === 'delete') {
    document.getElementById('room-delete-select').value = roomNum;
    populateRoomDeletePreview(roomNum);
  }
  renderRoomsTable();
}

function populateRoomUpdateForm(roomNum) {
  const room = allRooms.find((r) => r.room_num === roomNum);
  if (!room) {
    document.getElementById('room-update-capacity').value = '';
    document.getElementById('room-update-rate').value = '';
    return;
  }
  document.getElementById('room-update-type').value = room.room_type;
  document.getElementById('room-update-capacity').value = room.max_capacity;
  document.getElementById('room-update-rate').value = room.base_rate;
  document.getElementById('room-update-status').value = room.room_status;
}

function populateRoomDeletePreview(roomNum) {
  const preview = document.getElementById('room-delete-preview');
  const room = allRooms.find((r) => r.room_num === roomNum);
  if (!room) {
    preview.classList.add('hidden');
    preview.textContent = '';
    return;
  }
  preview.classList.remove('hidden');
  preview.textContent = `Confirm deletion of Room ${room.room_num} (${room.room_type}, Capacity: ${room.max_capacity}, Base Rate: ${formatMoney(room.base_rate)}, Status: ${room.room_status}). Rooms referenced by bookings cannot be deleted.`;
}

function validateRoomPayload(payload, requireRoomNum) {
  if (
    requireRoomNum &&
    (!/^\d+$/.test(payload.room_num ?? '') ||
      Number(payload.room_num) <= 0 ||
      Number(payload.room_num) > 2147483647)
  ) {
    return 'Room Number must be a positive whole number.';
  }
  if (!payload.room_type) return 'Room Type is required.';
  if (!Number.isInteger(payload.max_capacity) || payload.max_capacity <= 0) {
    return 'Maximum Capacity must be a positive whole number.';
  }
  if (!Number.isFinite(payload.base_rate) || payload.base_rate < 0) {
    return 'Base Rate must be a nonnegative number.';
  }
  if (!payload.room_status) return 'Room Status is required.';
  return null;
}

// reload service records and their dropdown choices
async function loadRoomServices(filterRequestType = '') {
  const query = filterRequestType ? `?request_type=${encodeURIComponent(filterRequestType)}` : '';
  const data = await apiRequest(`/api/room-services${query}`);
  visibleRoomServices = data.records;

  if (!filterRequestType) {
    allRoomServices = data.records;
  } else {
    const full = await apiRequest('/api/room-services');
    allRoomServices = full.records;
  }

  const requestTypes = data.request_types;
  populateSuggestions('service-type-suggestions', requestTypes);

  populateSelectOptions(
    document.getElementById('service-update-select'),
    allRoomServices,
    '-- Select Service Request --',
    (s) => s.request_id,
    (s) =>
      `Service #${s.request_id} — Booking #${s.booking_code} (Room ${s.room_num}: ${s.request_type})`
  );
  populateSelectOptions(
    document.getElementById('service-delete-select'),
    allRoomServices,
    '-- Select Service Request --',
    (s) => s.request_id,
    (s) =>
      `Service #${s.request_id} — Booking #${s.booking_code} (Room ${s.room_num}: ${s.request_type})`
  );

  syncReportDropdowns();
  renderRoomServicesTable();
}

function renderRoomServicesTable() {
  const tbody = document.getElementById('service-table-body');
  tbody.replaceChildren();

  if (visibleRoomServices.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 8;
    td.className = 'empty-cell';
    td.textContent = 'No room service requests found.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  const mode = activeModes['room-service'];
  const selectedKey =
    mode === 'update'
      ? document.getElementById('service-update-select').value
      : mode === 'delete'
        ? document.getElementById('service-delete-select').value
        : '';

  for (const s of visibleRoomServices) {
    const tr = document.createElement('tr');
    if (mode === 'update' || mode === 'delete') {
      tr.classList.add('selectable-row');
      if (String(s.request_id) === selectedKey) tr.classList.add('selected-row');
      tr.addEventListener('click', () => selectServiceForActiveMode(String(s.request_id)));
    }

    tr.appendChild(createTextCell(s.request_id));
    tr.appendChild(createTextCell(s.booking_code));
    tr.appendChild(createTextCell(s.guest_id));
    tr.appendChild(createTextCell(s.room_num));
    tr.appendChild(createTextCell(s.request_type));
    tr.appendChild(
      createTextCell(s.request_fee === null ? null : formatMoney(s.request_fee), true)
    );
    tr.appendChild(createTextCell(s.request_status, false, true));
    tr.appendChild(createTextCell(s.request_date));
    tbody.appendChild(tr);
  }
}

function selectServiceForActiveMode(serviceId) {
  const mode = activeModes['room-service'];
  if (mode === 'update') {
    document.getElementById('service-update-select').value = serviceId;
    populateServiceUpdateForm(serviceId);
  } else if (mode === 'delete') {
    document.getElementById('service-delete-select').value = serviceId;
    populateServiceDeletePreview(serviceId);
  }
  renderRoomServicesTable();
}

function populateServiceUpdateForm(serviceId) {
  const s = allRoomServices.find((item) => String(item.request_id) === String(serviceId));
  if (!s) return;
  document.getElementById('service-update-booking').value = String(s.booking_code);
  document.getElementById('service-update-type').value = s.request_type;
  document.getElementById('service-update-fee').value = s.request_fee === null ? '' : s.request_fee;
  document.getElementById('service-update-status').value = s.request_status;
  document.getElementById('service-update-date').value = s.request_date.slice(0, 10);
}

function populateServiceDeletePreview(serviceId) {
  const preview = document.getElementById('service-delete-preview');
  const s = allRoomServices.find((item) => String(item.request_id) === String(serviceId));
  if (!s) {
    preview.classList.add('hidden');
    preview.textContent = '';
    return;
  }
  preview.classList.remove('hidden');
  preview.textContent = `Confirm deletion of Service #${s.request_id} (${s.request_type}, Status: ${s.request_status}, Fee: ${s.request_fee === null ? 'NULL' : formatMoney(s.request_fee)}) for Booking #${s.booking_code} / Room ${s.room_num}.`;
}

// normal tab loading gets all bookings without date bounds
async function loadBookings(startDate = '', endDate = '') {
  const params = new URLSearchParams();
  if (startDate) params.set('start_date', startDate);
  if (endDate) params.set('end_date', endDate);
  const query = params.toString() ? `?${params.toString()}` : '';

  const data = await apiRequest(`/api/bookings${query}`);
  visibleBookings = data.records;

  if (!startDate && !endDate) {
    allBookings = data.records;
  } else {
    const full = await apiRequest('/api/bookings');
    allBookings = full.records;
  }

  const bookingLabel = (b) =>
    `Booking #${b.booking_code} — Room ${b.room_num} | Guest #${b.guest_id}: ${b.first_name} ${b.last_name} (${b.date_check_in} to ${b.date_check_out ?? 'Open'})`;

  populateSelectOptions(
    document.getElementById('service-update-booking'),
    allBookings,
    '-- Select Booking --',
    (b) => b.booking_code,
    bookingLabel
  );
  populateSelectOptions(
    document.getElementById('bu-select'),
    allBookings,
    '-- Select Booking --',
    (b) => b.booking_code,
    bookingLabel
  );
  populateSelectOptions(
    document.getElementById('bd-select'),
    allBookings,
    '-- Select Booking --',
    (b) => b.booking_code,
    bookingLabel
  );
  populateBillRelatedBookings();

  renderBookingsTable();
}

// services need a bill; bill creation lists bookings without one
function populateBillRelatedBookings() {
  const billedCodes = new Set(allBills.map((bill) => String(bill.booking_code)));
  const label = (booking) =>
    `Booking #${booking.booking_code} — Room ${booking.room_num} | ${booking.first_name} ${booking.last_name}`;
  populateSelectOptions(
    document.getElementById('service-create-booking'),
    allBookings.filter((booking) => billedCodes.has(String(booking.booking_code))),
    '-- Select Booking with a Bill --',
    (booking) => booking.booking_code,
    label
  );
  populateSelectOptions(
    document.getElementById('bill-c-booking'),
    allBookings.filter((booking) => !billedCodes.has(String(booking.booking_code))),
    '-- Select Booking without a Bill --',
    (booking) => booking.booking_code,
    label
  );
}

// row clicks fill the update form or delete preview
function renderBookingsTable() {
  const tbody = document.getElementById('booking-table-body');
  tbody.replaceChildren();

  if (visibleBookings.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 11;
    td.className = 'empty-cell';
    td.textContent = 'No booking records found.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  const mode = activeModes['booking-record'];
  const selectedKey =
    mode === 'update'
      ? document.getElementById('bu-select').value
      : mode === 'delete'
        ? document.getElementById('bd-select').value
        : '';

  for (const b of visibleBookings) {
    const tr = document.createElement('tr');
    if (mode === 'update' || mode === 'delete') {
      tr.classList.add('selectable-row');
      if (String(b.booking_code) === selectedKey) tr.classList.add('selected-row');
      tr.addEventListener('click', () => selectBookingForActiveMode(String(b.booking_code)));
    }

    tr.appendChild(createTextCell(b.booking_code));
    tr.appendChild(createTextCell(b.guest_id));
    tr.appendChild(createTextCell(b.room_num));
    tr.appendChild(createTextCell(b.date_check_in));
    tr.appendChild(createTextCell(b.date_check_out));
    tr.appendChild(createTextCell(b.num_occupants, true));
    tr.appendChild(createTextCell(b.first_name));
    tr.appendChild(createTextCell(b.last_name));
    tr.appendChild(createTextCell(b.contact_num));
    tr.appendChild(createTextCell(b.email));
    tr.appendChild(createTextCell(b.nationality));
    tbody.appendChild(tr);
  }
}

function selectBookingForActiveMode(bookingCode) {
  const mode = activeModes['booking-record'];
  if (mode === 'update') {
    document.getElementById('bu-select').value = bookingCode;
    populateBookingUpdateForm(bookingCode);
  } else if (mode === 'delete') {
    document.getElementById('bd-select').value = bookingCode;
    populateBookingDeletePreview(bookingCode);
  }
  renderBookingsTable();
}

function populateBookingUpdateForm(bookingCode) {
  const b = allBookings.find((item) => String(item.booking_code) === String(bookingCode));
  if (!b) return;

  document.getElementById('bu-guest-id').value = b.guest_id;
  document.getElementById('bu-first-name').value = b.first_name;
  document.getElementById('bu-last-name').value = b.last_name;
  document.getElementById('bu-contact').value = b.contact_num ?? '';
  document.getElementById('bu-email').value = b.email;
  document.getElementById('bu-occupants').value = b.num_occupants;
  document.getElementById('bu-check-in').value = b.date_check_in;
  document.getElementById('bu-check-out').value = b.date_check_out ?? '';
  document.getElementById('bu-room-num').value = b.room_num;

  const radio = document.querySelector(`input[name="bu_nationality"][value="${b.nationality}"]`);
  if (radio) radio.checked = true;
}

function populateBookingDeletePreview(bookingCode) {
  const preview = document.getElementById('booking-delete-preview');
  const b = allBookings.find((item) => String(item.booking_code) === String(bookingCode));
  if (!b) {
    preview.classList.add('hidden');
    preview.textContent = '';
    return;
  }
  preview.classList.remove('hidden');
  preview.textContent = `Confirm deletion of Booking #${b.booking_code} for ${b.first_name} ${b.last_name} (Room ${b.room_num}, Check-in: ${b.date_check_in}, Check-out: ${b.date_check_out ?? 'NULL'}). Bookings referenced by room service or guest billing cannot be deleted.`;
}

// shared room search for the two booking forms
async function refreshAvailableRoomsDropdown(prefix, isTransactionForm) {
  const roomType = document.getElementById(`${prefix}-room-type`).value;
  const numOccupants = document.getElementById(`${prefix}-occupants`).value;
  const checkIn = document.getElementById(`${prefix}-check-in`).value;
  const checkOut = document.getElementById(`${prefix}-check-out`).value;
  const roomSelect = document.getElementById(`${prefix}-room-num`);
  const reqId = isTransactionForm ? ++txBookAvailReqId : ++bookingCreateAvailReqId;
  roomSelect.disabled = true;
  roomSelect.replaceChildren();

  if (!roomType) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '-- Select Room Type First --';
    roomSelect.appendChild(opt);
    return;
  }

  if (
    !checkIn ||
    !checkOut ||
    !numOccupants ||
    !Number.isInteger(Number(numOccupants)) ||
    Number(numOccupants) <= 0
  ) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '-- Select Dates and Number of Occupants First --';
    roomSelect.appendChild(opt);
    return;
  }

  if (checkOut <= checkIn) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '-- Check-out must be after Check-in --';
    roomSelect.appendChild(opt);
    return;
  }

  const params = new URLSearchParams({ room_type: roomType });
  if (numOccupants) params.set('num_occupants', numOccupants);
  if (checkIn) params.set('date_check_in', checkIn);
  if (checkOut) params.set('date_check_out', checkOut);

  try {
    const data = await apiRequest(`/api/rooms/available?${params.toString()}`);
    const latestId = isTransactionForm ? txBookAvailReqId : bookingCreateAvailReqId;
    if (reqId !== latestId) return;

    if (data.records.length === 0) {
      roomSelect.replaceChildren();
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '-- No Available Rooms Matching Criteria --';
      roomSelect.appendChild(opt);
      return;
    }

    populateSelectOptions(
      roomSelect,
      data.records,
      '-- Select Available Room --',
      (r) => r.room_num,
      (r) => `Room ${r.room_num} (Cap: ${r.max_capacity}, Rate: ${formatMoney(r.base_rate)})`
    );
    roomSelect.disabled = false;
  } catch (err) {
    const latestId = isTransactionForm ? txBookAvailReqId : bookingCreateAvailReqId;
    if (reqId !== latestId) return;
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '-- Unable to Check Availability --';
    roomSelect.replaceChildren(opt);
    showMessage(isTransactionForm ? 'tx-message' : 'booking-message', 'error', err.message);
  }
}

// the prefix tells us which booking form's inputs to read
async function bookRoom(prefix, radioName, messageId) {
  const firstName = emptyToNull(document.getElementById(`${prefix}-first-name`).value);
  const lastName = emptyToNull(document.getElementById(`${prefix}-last-name`).value);
  const contactNum = emptyToNull(document.getElementById(`${prefix}-contact`).value);
  const email = emptyToNull(document.getElementById(`${prefix}-email`).value);
  const nationalityEl = document.querySelector(`input[name="${radioName}"]:checked`);
  const nationality = nationalityEl ? nationalityEl.value : '';
  const numOccupants = Number(document.getElementById(`${prefix}-occupants`).value);
  const dateCheckIn = emptyToNull(document.getElementById(`${prefix}-check-in`).value);
  const dateCheckOut = emptyToNull(document.getElementById(`${prefix}-check-out`).value);
  const roomType = document.getElementById(`${prefix}-room-type`).value;
  const roomNum = emptyToNull(document.getElementById(`${prefix}-room-num`).value);

  if (!firstName || !lastName) {
    throw new Error('First Name and Last Name are required.');
  }
  if (!/^[0-9]{10}$/.test(contactNum ?? '')) {
    throw new Error('Contact Number must contain exactly 10 digits.');
  }
  if (!email || !isValidEmail(email)) {
    throw new Error('Please enter a valid Email address.');
  }
  if (!nationality) {
    throw new Error('Please select Nationality (Local or Foreign).');
  }
  if (!Number.isInteger(numOccupants) || numOccupants <= 0) {
    throw new Error('Number of Occupants must be a positive whole number.');
  }
  if (!dateCheckIn) {
    throw new Error('Check-in Date is required.');
  }
  if (!dateCheckOut) {
    throw new Error('Check-out Date is required to book a room.');
  }
  if (dateCheckOut && dateCheckOut <= dateCheckIn) {
    throw new Error('Check-out Date must occur after Check-in Date.');
  }
  if (!roomType || !roomNum) {
    throw new Error('Please select a Room Type and an available Room Number.');
  }

  const res = await createRecord('/api/transactions/book-room', {
    first_name: firstName,
    last_name: lastName,
    contact_num: contactNum,
    email,
    nationality,
    num_occupants: numOccupants,
    date_check_in: dateCheckIn,
    date_check_out: dateCheckOut,
    room_num: roomNum,
  });
  showMessage(messageId, 'success', res.message);
  await Promise.all([loadBookings(), loadRooms()]);
  await refreshAvailableRoomsDropdown(prefix, prefix === 'tx-br');
  return true;
}

// refresh bills and the booking choices that depend on them
async function loadBills(filterStatus = '') {
  const query = filterStatus ? `?billing_status=${encodeURIComponent(filterStatus)}` : '';
  const data = await apiRequest(`/api/bills${query}`);
  visibleBills = data.records;

  if (!filterStatus) {
    allBills = data.records;
  } else {
    const full = await apiRequest('/api/bills');
    allBills = full.records;
  }

  populateBillRelatedBookings();

  populateSelectOptions(
    document.getElementById('bill-u-select'),
    allBills,
    '-- Select Bill --',
    (b) => b.billing_id,
    (b) =>
      `Payment #${b.billing_id} — Booking #${b.booking_code} (${b.guest_name}, ${b.billing_status})`
  );
  populateSelectOptions(
    document.getElementById('bill-d-select'),
    allBills,
    '-- Select Bill --',
    (b) => b.billing_id,
    (b) =>
      `Payment #${b.billing_id} — Booking #${b.booking_code} (${b.guest_name}, ${b.billing_status})`
  );

  renderBillsTable();
}

function renderBillsTable() {
  const tbody = document.getElementById('billing-table-body');
  tbody.replaceChildren();

  if (visibleBills.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 11;
    td.className = 'empty-cell';
    td.textContent = 'No guest billing records found.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  const mode = activeModes['guest-billing'];
  const selectedKey =
    mode === 'update'
      ? document.getElementById('bill-u-select').value
      : mode === 'delete'
        ? document.getElementById('bill-d-select').value
        : '';

  for (const bill of visibleBills) {
    const tr = document.createElement('tr');
    if (mode === 'update' || mode === 'delete') {
      tr.classList.add('selectable-row');
      if (String(bill.billing_id) === selectedKey) tr.classList.add('selected-row');
      tr.addEventListener('click', () => selectBillForActiveMode(String(bill.billing_id)));
    }

    tr.appendChild(createTextCell(bill.billing_id));
    tr.appendChild(createTextCell(bill.booking_code));
    tr.appendChild(
      createTextCell(
        bill.amount_due === null ? 'Pending check-out' : formatMoney(bill.amount_due),
        true
      )
    );
    tr.appendChild(
      createTextCell(
        bill.room_charge === null ? 'Pending check-out' : formatMoney(bill.room_charge),
        true
      )
    );
    tr.appendChild(
      createTextCell(bill.incidental_fees === null ? null : formatMoney(bill.incidental_fees), true)
    );
    tr.appendChild(createTextCell(formatMoney(bill.amount_paid), true));
    tr.appendChild(createTextCell(bill.payment_method));
    tr.appendChild(createTextCell(bill.billing_status, false, true));
    tr.appendChild(
      createTextCell(bill.balance === null ? 'Pending check-out' : formatMoney(bill.balance), true)
    );
    tr.appendChild(createTextCell(bill.date_issued));
    tr.appendChild(createTextCell(bill.date_paid));
    tbody.appendChild(tr);
  }
}

function selectBillForActiveMode(billingId) {
  const mode = activeModes['guest-billing'];
  if (mode === 'update') {
    document.getElementById('bill-u-select').value = billingId;
    populateBillUpdateForm(billingId);
  } else if (mode === 'delete') {
    document.getElementById('bill-d-select').value = billingId;
    populateBillDeletePreview(billingId);
  }
  renderBillsTable();
}

// show the estimated bill values before submitting
function updateBillCalculatedPreview(prefix, booking, fixedRoomCharge = null) {
  const roomChargeEl = document.getElementById(`${prefix}-room-charge`);
  const amountDueEl = document.getElementById(`${prefix}-amount-due`);
  const balanceEl = document.getElementById(`${prefix}-balance`);

  if (!booking) {
    roomChargeEl.value = '';
    amountDueEl.value = '';
    balanceEl.value = '';
    return;
  }

  const nights = calculateNightsClient(booking.date_check_in, booking.date_check_out);
  if (nights === null) {
    roomChargeEl.value = 'Pending check-out date';
    amountDueEl.value = 'Pending check-out date';
    balanceEl.value = 'Pending check-out date';
    return;
  }

  const incidentalsRaw = emptyToNullNumber(document.getElementById(`${prefix}-incidentals`).value);
  const incidentals = incidentalsRaw === null || Number.isNaN(incidentalsRaw) ? 0 : incidentalsRaw;
  const amountPaidRaw = emptyToNullNumber(document.getElementById(`${prefix}-amount-paid`).value);
  const amountPaid = amountPaidRaw === null || Number.isNaN(amountPaidRaw) ? 0 : amountPaidRaw;

  const roomCharge =
    fixedRoomCharge === null
      ? Math.round(booking.base_rate * nights * 100) / 100
      : Number(fixedRoomCharge);
  const amountDue = Math.round((roomCharge + incidentals) * 100) / 100;
  const balance = Math.round((amountDue - amountPaid) * 100) / 100;

  roomChargeEl.value =
    fixedRoomCharge === null
      ? `${formatMoney(roomCharge)} (${nights} night${nights === 1 ? '' : 's'})`
      : formatMoney(roomCharge);
  amountDueEl.value = formatMoney(amountDue);
  balanceEl.value = formatMoney(balance);
}

function populateBillUpdateForm(billingId) {
  const bill = allBills.find((item) => String(item.billing_id) === String(billingId));
  if (!bill) return;

  document.getElementById('bill-u-booking').value =
    `Booking #${bill.booking_code} (${bill.guest_name})`;
  document.getElementById('bill-u-incidentals').value =
    bill.incidental_fees === null ? '' : bill.incidental_fees;
  document.getElementById('bill-u-amount-paid').value = bill.amount_paid;
  document.getElementById('bill-u-method').value = bill.payment_method ?? '';
  document.getElementById('bill-u-status').value = bill.billing_status;
  document.getElementById('bill-u-date-issued').value = bill.date_issued.slice(0, 10);
  document.getElementById('bill-u-date-paid').value = bill.date_paid?.slice(0, 10) ?? '';

  const booking = allBookings.find((b) => b.booking_code === bill.booking_code);
  updateBillCalculatedPreview('bill-u', booking, bill.room_charge);
}

function populateBillDeletePreview(billingId) {
  const preview = document.getElementById('billing-delete-preview');
  const bill = allBills.find((item) => String(item.billing_id) === String(billingId));
  if (!bill) {
    preview.classList.add('hidden');
    preview.textContent = '';
    return;
  }
  preview.classList.remove('hidden');
  preview.textContent = `Confirm deletion of Payment Code #${bill.billing_id} (Booking #${bill.booking_code}, Guest: ${bill.guest_name}, Amount Due: ${bill.amount_due === null ? 'Pending' : formatMoney(bill.amount_due)}, Balance: ${bill.balance === null ? 'Pending' : formatMoney(bill.balance)}).`;
}

// look up outstanding bills using the guest's email
async function searchBillsForPayment(event) {
  event.preventDefault();
  const email = emptyToNull(document.getElementById('tx-pay-email').value);
  showMessage('tx-message', '', '');

  const picker = document.getElementById('tx-pay-bill-picker');
  const submitForm = document.getElementById('tx-pay-submit-form');
  picker.classList.add('hidden');
  submitForm.classList.add('hidden');
  foundOutstandingBills = [];

  if (!email || !isValidEmail(email)) {
    showMessage('tx-message', 'error', 'Please enter a valid guest email address.');
    return;
  }

  const reqId = ++payBillSearchReqId;
  const searchBtn = event.currentTarget.querySelector('button[type="submit"]');
  searchBtn.disabled = true;

  try {
    const data = await apiRequest(
      `/api/transactions/outstanding-bills?email=${encodeURIComponent(email)}`
    );
    if (reqId !== payBillSearchReqId) return;

    foundOutstandingBills = data.bills;
    if (foundOutstandingBills.length === 0) {
      showMessage(
        'tx-message',
        'error',
        `No bills with outstanding balances were found for ${email}.`
      );
      return;
    }

    const selectEl = document.getElementById('tx-pay-bill-select');
    selectEl.replaceChildren();
    for (const bill of foundOutstandingBills) {
      const opt = document.createElement('option');
      opt.value = String(bill.billing_id);
      opt.textContent = `Bill #${bill.billing_id} (Booking #${bill.booking_code}) — Balance: ${formatMoney(bill.balance)}`;
      selectEl.appendChild(opt);
    }

    if (foundOutstandingBills.length > 1) {
      picker.classList.remove('hidden');
    }

    selectOutstandingBillForPayment(String(foundOutstandingBills[0].billing_id));
  } catch (err) {
    if (reqId === payBillSearchReqId) {
      showMessage('tx-message', 'error', err.message);
    }
  } finally {
    searchBtn.disabled = false;
  }
}

function selectOutstandingBillForPayment(billingId) {
  const bill = foundOutstandingBills.find((b) => String(b.billing_id) === String(billingId));
  const submitForm = document.getElementById('tx-pay-submit-form');
  if (!bill) {
    submitForm.classList.add('hidden');
    return;
  }

  document.getElementById('tx-pay-guest-name').value = bill.guest_name;
  document.getElementById('tx-pay-billing-id').value = bill.billing_id;
  document.getElementById('tx-pay-booking-code').value = bill.booking_code;
  document.getElementById('tx-pay-amount-due').value = formatMoney(bill.amount_due);
  document.getElementById('tx-pay-amount-paid').value = formatMoney(bill.amount_paid);
  document.getElementById('tx-pay-balance').value = formatMoney(bill.balance);
  document.getElementById('tx-pay-payment-amount').value = '';
  document.getElementById('tx-pay-method').value = bill.payment_method ?? '';
  submitForm.classList.remove('hidden');
}

// send the payment and reload the balance
async function payBill(event) {
  event.preventDefault();
  const form = event.currentTarget;

  await runWithSubmitGuard(form, 'tx-message', async () => {
    const billingId = Number(document.getElementById('tx-pay-billing-id').value);
    const currentBill = foundOutstandingBills.find((b) => b.billing_id === billingId);
    const paymentAmount = Number(document.getElementById('tx-pay-payment-amount').value);
    const paymentMethod = emptyToNull(document.getElementById('tx-pay-method').value);

    if (!currentBill) {
      throw new Error('Please search and select an outstanding bill first.');
    }
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      throw new Error('Payment Amount must be greater than zero.');
    }
    if (currentBill.balance !== null && paymentAmount > currentBill.balance) {
      throw new Error(
        `Payment Amount (${paymentAmount.toFixed(2)}) cannot exceed Outstanding Balance (${currentBill.balance.toFixed(2)}).`
      );
    }
    if (!paymentMethod) {
      throw new Error('Please select a Payment Method.');
    }

    const res = await createRecord('/api/transactions/pay-bill', {
      billing_id: billingId,
      payment_amount: paymentAmount,
      payment_method: paymentMethod,
    });

    showMessage('tx-message', 'success', res.message);
    await loadBills();

    const email = emptyToNull(document.getElementById('tx-pay-email').value);
    if (email) {
      const refreshed = await apiRequest(
        `/api/transactions/outstanding-bills?email=${encodeURIComponent(email)}`
      );
      foundOutstandingBills = refreshed.bills;
      if (foundOutstandingBills.length === 0) {
        document.getElementById('tx-pay-bill-picker').classList.add('hidden');
        document.getElementById('tx-pay-submit-form').classList.add('hidden');
      } else {
        const selectEl = document.getElementById('tx-pay-bill-select');
        selectEl.replaceChildren();
        for (const b of foundOutstandingBills) {
          const opt = document.createElement('option');
          opt.value = String(b.billing_id);
          opt.textContent = `Bill #${b.billing_id} (Booking #${b.booking_code}) — Balance: ${formatMoney(b.balance)}`;
          selectEl.appendChild(opt);
        }
        document
          .getElementById('tx-pay-bill-picker')
          .classList.toggle('hidden', foundOutstandingBills.length <= 1);
        selectOutstandingBillForPayment(String(foundOutstandingBills[0].billing_id));
      }
    }
  });
}

// load requests for the selected room before cancelling one
async function loadRoomServicesForCancel(roomNum) {
  const reqSelect = document.getElementById('tx-cs-request-select');
  const detailsBox = document.getElementById('tx-cs-details');
  const submitBtn = document.getElementById('tx-cs-submit');

  detailsBox.classList.add('hidden');
  submitBtn.disabled = true;
  foundCancelServices = [];
  showMessage('tx-message', '', '');

  if (!roomNum) {
    reqSelect.replaceChildren();
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '-- Select Room Number First --';
    reqSelect.appendChild(opt);
    reqSelect.disabled = true;
    return;
  }

  const reqId = ++cancelServiceReqId;
  reqSelect.disabled = true;

  try {
    const data = await apiRequest(
      `/api/transactions/room-services-by-room?room_num=${encodeURIComponent(roomNum)}`
    );
    if (reqId !== cancelServiceReqId) return;

    foundCancelServices = data.services;
    reqSelect.replaceChildren();

    if (foundCancelServices.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '-- No Room Service Requests Found for This Room --';
      reqSelect.appendChild(opt);
      reqSelect.disabled = true;
      return;
    }

    const def = document.createElement('option');
    def.value = '';
    def.textContent = '-- Select a Room Service Request --';
    reqSelect.appendChild(def);

    for (const s of foundCancelServices) {
      const opt = document.createElement('option');
      opt.value = String(s.request_id);
      const statusTag =
        s.request_status === 'Complete' ? ' [Complete — Cannot Cancel]' : ` [${s.request_status}]`;
      opt.textContent = `Service #${s.request_id} | Booking #${s.booking_code} — ${s.request_type} (${s.request_date})${statusTag}`;
      reqSelect.appendChild(opt);
    }
    reqSelect.disabled = false;
  } catch (err) {
    if (reqId === cancelServiceReqId) {
      showMessage('tx-message', 'error', err.message);
    }
  }
}

function displayCancelServiceDetails(bookingNum) {
  const detailsBox = document.getElementById('tx-cs-details');
  const warningEl = document.getElementById('tx-cs-complete-warning');
  const submitBtn = document.getElementById('tx-cs-submit');

  const s = foundCancelServices.find((item) => String(item.request_id) === String(bookingNum));
  if (!s) {
    detailsBox.classList.add('hidden');
    submitBtn.disabled = true;
    return;
  }

  document.getElementById('tx-cs-det-id').textContent = s.request_id;
  document.getElementById('tx-cs-det-booking').textContent = s.booking_code;
  document.getElementById('tx-cs-det-type').textContent = s.request_type;
  document.getElementById('tx-cs-det-fee').textContent =
    s.request_fee === null ? 'NULL' : formatMoney(s.request_fee);
  document.getElementById('tx-cs-det-status').textContent = s.request_status;
  document.getElementById('tx-cs-det-date').textContent = s.request_date;

  detailsBox.classList.remove('hidden');

  if (s.request_status === 'Complete') {
    warningEl.classList.remove('hidden');
    submitBtn.disabled = true;
  } else {
    warningEl.classList.add('hidden');
    submitBtn.disabled = false;
  }
}

async function cancelRoomService(event) {
  event.preventDefault();
  const form = event.currentTarget;

  await runWithSubmitGuard(form, 'tx-message', async () => {
    const selectedId = document.getElementById('tx-cs-request-select').value;
    const s = foundCancelServices.find((item) => String(item.request_id) === String(selectedId));
    if (!s) {
      throw new Error('Please select a room service request to cancel.');
    }
    if (s.request_status === 'Complete') {
      throw new Error('Completed room service requests cannot be cancelled.');
    }

    const res = await createRecord('/api/transactions/cancel-room-service', {
      request_id: s.request_id,
      booking_code: s.booking_code,
    });

    showMessage('tx-message', 'success', res.message);
    await loadRoomServices();
    const roomNum = document.getElementById('tx-cs-room-num').value;
    await loadRoomServicesForCancel(roomNum);

    showMessage('tx-message', 'success', res.message);
  });
}

function syncReportDropdowns() {
  const roomTypes = Array.from(new Set(allRooms.map((r) => r.room_type))).sort();
  const requestTypes = Array.from(new Set(allRoomServices.map((s) => s.request_type))).sort();
  populateReportDropdowns(roomTypes, requestTypes);
}

// switch between create, update and delete forms
export function switchMode(section, mode) {
  activeModes[section] = mode;

  const prefixMap = {
    'room-inventory': {
      create: 'room-create-form',
      update: 'room-update-form',
      delete: 'room-delete-form',
      msg: 'room-message',
      render: renderRoomsTable,
    },
    'room-service': {
      create: 'service-create-form',
      update: 'service-update-form',
      delete: 'service-delete-form',
      msg: 'service-message',
      render: renderRoomServicesTable,
    },
    'booking-record': {
      create: 'booking-create-form',
      update: 'booking-update-form',
      delete: 'booking-delete-form',
      msg: 'booking-message',
      render: renderBookingsTable,
    },
    'guest-billing': {
      create: 'billing-create-form',
      update: 'billing-update-form',
      delete: 'billing-delete-form',
      msg: 'billing-message',
      render: renderBillsTable,
    },
  };

  const cfg = prefixMap[section];
  showMessage(cfg.msg, '', '');
  cfg.render();
}

// refresh the records needed by the selected tab
export async function activateTab(tabName) {
  try {
    if (tabName === 'room-inventory') {
      await loadRooms();
    } else if (tabName === 'room-service') {
      await Promise.all([
        loadBookings(),
        loadBills(),
        loadRoomServices(),
      ]);
    } else if (tabName === 'booking-record') {
      await Promise.all([
        loadRooms(),
        loadBookings(),
      ]);
    } else if (tabName === 'guest-billing') {
      await Promise.all([
        loadBookings(),
        loadBills(),
      ]);
    } else if (tabName === 'report-generation') {
      await Promise.all([loadRooms(), loadRoomServices()]);
    } else if (tabName === 'update') {
      await Promise.all([loadRooms(), loadBookings(), loadBills()]);
    }
  } catch (err) {
    const messageIds = {
      'room-inventory': 'room-message',
      'room-service': 'service-message',
      'booking-record': 'booking-message',
      'guest-billing': 'billing-message',
      'report-generation': 'report-message',
      update: 'tx-message',
    };
    showMessage(messageIds[tabName], 'error', err.message || 'Unable to load data.');
  }
}

export const handleRoomCreateFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'room-message', async () => {
    const payload = {
      room_num: emptyToNull(document.getElementById('room-create-num').value),
      room_type: document.getElementById('room-create-type').value,
      max_capacity: Number(document.getElementById('room-create-capacity').value),
      base_rate: emptyToNullNumber(document.getElementById('room-create-rate').value),
      room_status: document.getElementById('room-create-status').value,
    };
    const error = validateRoomPayload(payload, true);
    if (error) throw new Error(error);

    const res = await createRecord('/api/rooms', payload);
    form.reset();
    showMessage('room-message', 'success', res.message);
    await loadRooms();
  });
};

export const handleRoomUpdateSelectChange = (e) => {
  populateRoomUpdateForm(e.target.value);
  renderRoomsTable();
};

export const handleRoomUpdateFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'room-message', async () => {
    const roomNum = document.getElementById('room-update-select').value;
    if (!roomNum) throw new Error('Please select a Room to update.');

    const payload = {
      room_type: document.getElementById('room-update-type').value,
      max_capacity: Number(document.getElementById('room-update-capacity').value),
      base_rate: emptyToNullNumber(document.getElementById('room-update-rate').value),
      room_status: document.getElementById('room-update-status').value,
    };
    const error = validateRoomPayload(payload, false);
    if (error) throw new Error(error);

    const res = await updateRecord(`/api/rooms/${encodeURIComponent(roomNum)}`, payload);
    showMessage('room-message', 'success', res.message);
    await loadRooms();
  });
};

export const handleRoomDeleteSelectChange = (e) => {
  populateRoomDeletePreview(e.target.value);
  renderRoomsTable();
};

export const handleRoomDeleteFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'room-message', async () => {
    const roomNum = document.getElementById('room-delete-select').value;
    if (!roomNum) throw new Error('Please select a Room to delete.');

    const res = await deleteRecord(`/api/rooms/${encodeURIComponent(roomNum)}`);
    form.reset();
    document.getElementById('room-delete-preview').classList.add('hidden');
    showMessage('room-message', 'success', res.message);
    await loadRooms();
  });
};


export const handleServiceCreateFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'service-message', async () => {
    const bookingCode = Number(document.getElementById('service-create-booking').value);
    const requestType = document.getElementById('service-create-type').value;
    const requestFee = emptyToNullNumber(document.getElementById('service-create-fee').value);
    const requestStatus = document.getElementById('service-create-status').value;
    const requestDate = emptyToNull(document.getElementById('service-create-date').value);

    if (!bookingCode) throw new Error('Please select an existing Booking.');
    if (!requestType) throw new Error('Please select a Request Type.');
    if (requestFee === null || Number.isNaN(requestFee) || requestFee < 0) {
      throw new Error('Request Fee must be a nonnegative number.');
    }
    if (!requestDate) throw new Error('Request Date is required.');

    const res = await createRecord('/api/room-services', {
      booking_code: bookingCode,
      request_type: requestType,
      request_fee: requestFee,
      request_status: requestStatus,
      request_date: requestDate,
    });

    form.reset();
    showMessage('service-message', 'success', res.message);
    await Promise.all([
      loadRoomServices(),
      loadBills(),
    ]);
  });
};

export const handleServiceUpdateSelectChange = (e) => {
  populateServiceUpdateForm(e.target.value);
  renderRoomServicesTable();
};

export const handleServiceUpdateFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'service-message', async () => {
    const serviceId = document.getElementById('service-update-select').value;
    if (!serviceId) throw new Error('Please select a Room Service record to update.');

    const bookingCode = Number(document.getElementById('service-update-booking').value);
    const requestType = document.getElementById('service-update-type').value;
    const requestFee = emptyToNullNumber(document.getElementById('service-update-fee').value);
    const requestStatus = document.getElementById('service-update-status').value;
    const requestDate = emptyToNull(document.getElementById('service-update-date').value);

    if (!bookingCode) throw new Error('Please select an existing Booking.');
    if (!requestType) throw new Error('Please select a Request Type.');
    if (requestFee === null || Number.isNaN(requestFee) || requestFee < 0) {
      throw new Error('Request Fee must be a nonnegative number.');
    }
    if (!requestDate) throw new Error('Request Date is required.');

    const res = await updateRecord(`/api/room-services/${encodeURIComponent(serviceId)}`, {
      booking_code: bookingCode,
      request_type: requestType,
      request_fee: requestFee,
      request_status: requestStatus,
      request_date: requestDate,
    });

    showMessage('service-message', 'success', res.message);
    await loadRoomServices();
  });
};

export const handleServiceDeleteSelectChange = (e) => {
  populateServiceDeletePreview(e.target.value);
  renderRoomServicesTable();
};

export const handleServiceDeleteFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'service-message', async () => {
    const serviceId = document.getElementById('service-delete-select').value;
    if (!serviceId) throw new Error('Please select a Room Service record to delete.');

    const res = await deleteRecord(`/api/room-services/${encodeURIComponent(serviceId)}`);
    form.reset();
    document.getElementById('service-delete-preview').classList.add('hidden');
    showMessage('service-message', 'success', res.message);
    await loadRoomServices();
  });
};


// stop the page reload and use the shared booking helper
export const handleBookingCreateFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'booking-message', async () => {
    const ok = await bookRoom('bc', 'bc_nationality', 'booking-message');
    if (ok) {
      form.reset();
      await refreshAvailableRoomsDropdown('bc', false);
    }
  });
};

export const handleBuSelectChange = (e) => {
  populateBookingUpdateForm(e.target.value);
  renderBookingsTable();
};

// the form sends PUT, but the current booking controller returns 404
export const handleBookingUpdateFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'booking-message', async () => {
    const bookingCode = document.getElementById('bu-select').value;
    if (!bookingCode) throw new Error('Please select a Booking Record to update.');

    const nationalityEl = document.querySelector('input[name="bu_nationality"]:checked');
    const payload = {
      first_name: emptyToNull(document.getElementById('bu-first-name').value),
      last_name: emptyToNull(document.getElementById('bu-last-name').value),
      contact_num: emptyToNull(document.getElementById('bu-contact').value),
      email: emptyToNull(document.getElementById('bu-email').value),
      nationality: nationalityEl ? nationalityEl.value : '',
      num_occupants: Number(document.getElementById('bu-occupants').value),
      date_check_in: emptyToNull(document.getElementById('bu-check-in').value),
      date_check_out: emptyToNull(document.getElementById('bu-check-out').value),
      room_num: emptyToNull(document.getElementById('bu-room-num').value),
    };

    if (!payload.first_name || !payload.last_name) {
      throw new Error('First Name and Last Name are required.');
    }
    if (!/^[0-9]{10}$/.test(payload.contact_num ?? ''))
      throw new Error('Contact Number must contain exactly 10 digits.');
    if (!payload.email || !isValidEmail(payload.email)) {
      throw new Error('Please enter a valid Email address.');
    }
    if (!Number.isInteger(payload.num_occupants) || payload.num_occupants <= 0) {
      throw new Error('Number of Occupants must be a positive whole number.');
    }
    if (!payload.date_check_in) throw new Error('Date Check-in is required.');
    if (!payload.date_check_out) throw new Error('Date Check-out is required.');
    if (payload.date_check_out && payload.date_check_out <= payload.date_check_in) {
      throw new Error('Date Check-out must be after Date Check-in.');
    }
    if (!payload.room_num) throw new Error('Please select a Room Number.');

    const res = await updateRecord(`/api/bookings/${encodeURIComponent(bookingCode)}`, payload);
    showMessage('booking-message', 'success', res.message);
    await loadBookings();
  });
};

export const handleBdSelectChange = (e) => {
  populateBookingDeletePreview(e.target.value);
  renderBookingsTable();
};

// booking DELETE is not implemented by the current backend yet
export const handleBookingDeleteFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'booking-message', async () => {
    const bookingCode = document.getElementById('bd-select').value;
    if (!bookingCode) throw new Error('Please select a Booking Record to delete.');

    const res = await deleteRecord(`/api/bookings/${encodeURIComponent(bookingCode)}`);
    form.reset();
    document.getElementById('booking-delete-preview').classList.add('hidden');
    showMessage('booking-message', 'success', res.message);
    await loadBookings();
  });
};


const recomputeBillCreate = () => {
  const code = Number(document.getElementById('bill-c-booking').value);
  const booking = allBookings.find((b) => b.booking_code === code);
  updateBillCalculatedPreview('bill-c', booking);
};

export const handleBillCBookingChange = recomputeBillCreate;

export const handleBillCIncidentalsInput = recomputeBillCreate;

export const handleBillCAmountPaidInput = recomputeBillCreate;

export const handleBillingCreateFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'billing-message', async () => {
    const bookingCode = Number(document.getElementById('bill-c-booking').value);
    const incidentalFees =
      emptyToNullNumber(document.getElementById('bill-c-incidentals').value) ?? 0;
    const amountPaid = emptyToNullNumber(document.getElementById('bill-c-amount-paid').value) ?? 0;
    const paymentMethod = emptyToNull(document.getElementById('bill-c-method').value);
    const billingStatus = document.getElementById('bill-c-status').value;
    const dateIssued = emptyToNull(document.getElementById('bill-c-date-issued').value);
    const datePaid = emptyToNull(document.getElementById('bill-c-date-paid').value);

    if (!bookingCode) throw new Error('Please select a Booking Code.');
    if (Number.isNaN(incidentalFees) || incidentalFees < 0) {
      throw new Error('Incidental Fees must be a nonnegative number.');
    }
    if (Number.isNaN(amountPaid) || amountPaid < 0) {
      throw new Error('Amount Paid must be a nonnegative number.');
    }
    if (!dateIssued) throw new Error('Date Issued is required.');

    const res = await createRecord('/api/bills', {
      booking_code: bookingCode,
      incidental_fees: incidentalFees,
      amount_paid: amountPaid,
      payment_method: paymentMethod,
      billing_status: billingStatus,
      date_issued: dateIssued,
      date_paid: datePaid,
    });

    form.reset();
    updateBillCalculatedPreview('bill-c', null);
    showMessage('billing-message', 'success', res.message);
    await loadBills();
  });
};

const recomputeBillUpdate = () => {
  const id = document.getElementById('bill-u-select').value;
  const bill = allBills.find((b) => String(b.billing_id) === String(id));
  const booking = bill ? allBookings.find((b) => b.booking_code === bill.booking_code) : null;
  updateBillCalculatedPreview('bill-u', booking, bill?.room_charge ?? null);
};

export const handleBillUSelectChange = (e) => {
  populateBillUpdateForm(e.target.value);
  renderBillsTable();
};

export const handleBillUIncidentalsInput = recomputeBillUpdate;

export const handleBillUAmountPaidInput = recomputeBillUpdate;

export const handleBillingUpdateFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'billing-message', async () => {
    const billingId = document.getElementById('bill-u-select').value;
    if (!billingId) throw new Error('Please select a Bill to update.');

    const incidentalFees =
      emptyToNullNumber(document.getElementById('bill-u-incidentals').value) ?? 0;
    const amountPaid = emptyToNullNumber(document.getElementById('bill-u-amount-paid').value) ?? 0;
    const paymentMethod = emptyToNull(document.getElementById('bill-u-method').value);
    const billingStatus = document.getElementById('bill-u-status').value;
    const dateIssued = emptyToNull(document.getElementById('bill-u-date-issued').value);
    const datePaid = emptyToNull(document.getElementById('bill-u-date-paid').value);

    if (Number.isNaN(incidentalFees) || incidentalFees < 0) {
      throw new Error('Incidental Fees must be a nonnegative number.');
    }
    if (Number.isNaN(amountPaid) || amountPaid < 0) {
      throw new Error('Amount Paid must be a nonnegative number.');
    }
    if (!dateIssued) throw new Error('Date Issued is required.');

    const res = await updateRecord(`/api/bills/${encodeURIComponent(billingId)}`, {
      incidental_fees: incidentalFees,
      amount_paid: amountPaid,
      payment_method: paymentMethod,
      billing_status: billingStatus,
      date_issued: dateIssued,
      date_paid: datePaid,
    });

    showMessage('billing-message', 'success', res.message);
    await loadBills();
  });
};

export const handleBillDSelectChange = (e) => {
  populateBillDeletePreview(e.target.value);
  renderBillsTable();
};

export const handleBillingDeleteFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'billing-message', async () => {
    const billingId = document.getElementById('bill-d-select').value;
    if (!billingId) throw new Error('Please select a Bill to delete.');

    const res = await deleteRecord(`/api/bills/${encodeURIComponent(billingId)}`);
    form.reset();
    document.getElementById('billing-delete-preview').classList.add('hidden');
    showMessage('billing-message', 'success', res.message);
    await loadBills();
  });
};


export const handleTxOperationSelectChange = (e) => {
  const op = e.target.value;
  showMessage('tx-message', '', '');
  document.getElementById('tx-book-room-form').classList.toggle('hidden', op !== 'book-room');
  document.getElementById('tx-pay-bill-section').classList.toggle('hidden', op !== 'pay-bill');
  document
    .getElementById('tx-cancel-service-form')
    .classList.toggle('hidden', op !== 'cancel-service');
};

export const handleTxBookRoomFormSubmit = (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  runWithSubmitGuard(form, 'tx-message', async () => {
    const ok = await bookRoom('tx-br', 'tx_br_nationality', 'tx-message');
    if (ok) {
      form.reset();
      await refreshAvailableRoomsDropdown('tx-br', true);
    }
  });
};

export const handleTxPaySearchFormSubmit = searchBillsForPayment;

export const handleTxPayBillSelectChange = (e) => {
  selectOutstandingBillForPayment(e.target.value);
};

export const handleTxPaySubmitFormSubmit = payBill;

export const handleTxPayDiscardClick = () => {
  document.getElementById('tx-pay-search-form').reset();
  document.getElementById('tx-pay-submit-form').reset();
  document.getElementById('tx-pay-bill-picker').classList.add('hidden');
  document.getElementById('tx-pay-submit-form').classList.add('hidden');
  showMessage('tx-message', '', '');
};

export const handleTxCsRoomNumChange = (e) => {
  loadRoomServicesForCancel(e.target.value);
};

export const handleTxCsRequestSelectChange = (e) => {
  displayCancelServiceDetails(e.target.value);
};

export const handleTxCancelServiceFormSubmit = cancelRoomService;

export const handleTxCsDiscardClick = () => {
  document.getElementById('tx-cancel-service-form').reset();
  loadRoomServicesForCancel('');
};

// reset the form and hide the previous confirmation preview
export function discardForm(event) {
  const formId = event.currentTarget.dataset.discard;
  const form = document.getElementById(formId);
  form.reset();
  const previews = {
    'room-delete-form': 'room-delete-preview',
    'service-delete-form': 'service-delete-preview',
    'booking-delete-form': 'booking-delete-preview',
    'billing-delete-form': 'billing-delete-preview',
  };
  if (previews[formId]) document.getElementById(previews[formId]).classList.add('hidden');
  if (formId === 'booking-create-form') refreshAvailableRoomsDropdown('bc', false);
  if (formId === 'tx-book-room-form') refreshAvailableRoomsDropdown('tx-br', true);
  if (formId === 'billing-create-form') updateBillCalculatedPreview('bill-c', null);
}

export function refreshBookingAvailability() {
  return refreshAvailableRoomsDropdown('bc', false);
}

export function refreshTransactionAvailability() {
  return refreshAvailableRoomsDropdown('tx-br', true);
}

// check the database before loading the tab records
export async function initApp() {
  const noteEl = document.getElementById('connection-status');
  try {
    const meta = await apiRequest('/api/meta');
    if (!meta.database_connected) {
      throw new Error('Database Not Found');
    }
    noteEl.textContent = 'Database Connected';
    noteEl.dataset.state = 'connected';
  } catch (err) {
    noteEl.textContent = 'Database Not Found';
    noteEl.dataset.state = 'disconnected';
    showMessage('room-message', 'error', 'Database Not Found');
    setTableLoadError('room-table-body', 5);
    setTableLoadError('service-table-body', 8);
    setTableLoadError('booking-table-body', 11);
    setTableLoadError('billing-table-body', 11);
    return;
  }

  const loaders = [
    { load: loadRooms, tableId: 'room-table-body', columns: 5, messageId: 'room-message' },
    {
      load: loadRoomServices,
      tableId: 'service-table-body',
      columns: 8,
      messageId: 'service-message',
    },
    {
      load: loadBookings,
      tableId: 'booking-table-body',
      columns: 11,
      messageId: 'booking-message',
    },
    { load: loadBills, tableId: 'billing-table-body', columns: 11, messageId: 'billing-message' },
  ];
  await Promise.all(
    loaders.map(async ({ load, tableId, columns, messageId }) => {
      try {
        await load();
      } catch (err) {
        setTableLoadError(tableId, columns);
        showMessage(messageId, 'error', err.message || 'Unable to load data.');
      }
    })
  );
}

function setTableLoadError(tableId, columns) {
  const tbody = document.getElementById(tableId);
  const row = document.createElement('tr');
  const cell = document.createElement('td');
  cell.colSpan = columns;
  cell.className = 'empty-cell';
  cell.textContent = 'Unable to load records.';
  row.appendChild(cell);
  tbody.replaceChildren(row);
}
