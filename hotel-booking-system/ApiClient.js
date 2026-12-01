// shared setup so the forms use the same request and error handling
export async function apiRequest(url, options = {}) {
  const fetchOptions = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };
  let response;
  try {
    response = await fetch(url, fetchOptions);
  } catch (_error) {
    throw new Error('Unable to connect to db backend.');
  }
  // don't try to read an HTML error page as JSON
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`db backend returned an unexpected response (${response.status}).`);
  }
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.data = data;
    error.status = response.status;
    throw error;
  }
  return data;
}

// send the form values as JSON using POST
export async function createRecord(endpoint, payload) {
  return apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
}

// send the edited values using PUT
export async function updateRecord(endpoint, payload) {
  return apiRequest(endpoint, { method: 'PUT', body: JSON.stringify(payload) });
}

// the record ID is already part of the endpoint
export async function deleteRecord(endpoint) {
  return apiRequest(endpoint, { method: 'DELETE' });
}
