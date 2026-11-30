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

export async function createRecord(endpoint, payload) {
  return apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateRecord(endpoint, payload) {
  return apiRequest(endpoint, { method: 'PUT', body: JSON.stringify(payload) });
}

export async function deleteRecord(endpoint) {
  return apiRequest(endpoint, { method: 'DELETE' });
}
