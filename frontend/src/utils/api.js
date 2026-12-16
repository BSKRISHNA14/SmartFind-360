const API_BASE = 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('smartfind_token');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Auth
  login: (email, password) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  }),
  
  register: (data) => request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  getMe: () => request('/auth/me'),
  getOrgs: () => request('/auth/organizations'),
  createOrg: (data) => request('/orgs', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  // Items
  createReport: (formData) => {
    // Note: formData is processed as multipart/form-data for file uploads
    const token = localStorage.getItem('smartfind_token');
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(`${API_BASE}/items`, {
      method: 'POST',
      headers,
      body: formData
    }).then(res => {
      if (!res.ok) throw new Error('Failed to create report.');
      return res.json();
    });
  },
  
  getItems: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/items?${query}`);
  },
  
  getMyItems: () => request('/items/my'),
  getItem: (id) => request(`/items/${id}`),
  getItemHistory: (id) => request(`/items/${id}/history`),
  updateItemStatus: (id, status, remarks) => request(`/items/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status, remarks })
  }),

  // Matches
  getMatches: () => request('/matches'),
  getMatchDetails: (id) => request(`/matches/${id}`),
  connectToItem: (itemId) => request('/matches/connect', {
    method: 'POST',
    body: JSON.stringify({ item_id: itemId })
  }),
  blockUser: (userId) => request('/matches/block', {
    method: 'POST',
    body: JSON.stringify({ block_user_id: userId })
  }),
  reportUser: (userId, reason) => request('/matches/report', {
    method: 'POST',
    body: JSON.stringify({ report_user_id: userId, reason })
  }),

  // Chats
  sendContactRequest: (matchId) => request('/chat/request', {
    method: 'POST',
    body: JSON.stringify({ match_id: matchId })
  }),
  
  respondContactRequest: (requestId, status) => request('/chat/respond', {
    method: 'POST',
    body: JSON.stringify({ request_id: requestId, status })
  }),
  
  getContactRequests: () => request('/chat/requests'),
  getMessages: (matchId) => request(`/chat/messages/${matchId}`),
  sendMessage: (matchId, text) => request('/chat/messages', {
    method: 'POST',
    body: JSON.stringify({ match_id: matchId, message_text: text })
  }),
  
  updateConsent: (matchId, phoneShared) => request('/chat/consent', {
    method: 'POST',
    body: JSON.stringify({ match_id: matchId, phone_shared: phoneShared })
  }),
  
  getConsentStatus: (matchId) => request(`/chat/consent/${matchId}`),

  // Claims
  submitClaim: (matchId, notes, answers) => request('/claims', {
    method: 'POST',
    body: JSON.stringify({ match_id: matchId, evidence_notes: notes, answers })
  }),
  
  getClaims: () => request('/claims'),
  getClaim: (id) => request(`/claims/${id}`),
  verifyClaim: (id, status, reason) => request(`/claims/${id}/verify`, {
    method: 'POST',
    body: JSON.stringify({ status, rejection_reason: reason })
  }),

  // Organizations & Stats
  getOrgStats: (orgId) => request(`/orgs/stats/${orgId}`),
  getStaff: (orgId) => request(`/orgs/staff/${orgId}`),
  createStaff: (data) => request('/orgs/staff', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  getHotspots: (orgId) => request(`/orgs/hotspots/${orgId}`),
  getNotifications: () => request('/orgs/notifications'),
  markNotifRead: (id) => request(`/orgs/notifications/${id}/read`, {
    method: 'PUT'
  })
};
