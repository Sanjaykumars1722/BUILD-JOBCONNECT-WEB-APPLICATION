/**
 * JobConnect REST API Client
 * Connects the frontend to the Node.js + Express.js backend via Fetch API.
 */
(function (window) {
  'use strict';

  const DEV_STATIC_PORTS = ['5500', '5501', '3001', '8080', '4173', '5173'];
  const isExternalStaticOrigin =
    window.location.protocol === 'file:' ||
    DEV_STATIC_PORTS.includes(window.location.port);

  const API_BASE_URL = isExternalStaticOrigin ? 'http://localhost:5000/api' : '/api';

  async function apiRequest(endpoint, options = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
        signal: controller.signal,
        ...options,
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const message =
          (payload && payload.message) ||
          `Request failed with status ${response.status}`;
        const err = new Error(message);
        err.status = response.status;
        err.payload = payload;
        throw err;
      }

      return payload;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request timed out. Please verify the backend server is running.');
      }
      if (error instanceof TypeError) {
        throw new Error(
          'Unable to connect to the JobConnect API server. Please ensure the backend is running on port 5000.'
        );
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function buildQueryString(params = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        searchParams.set(key, String(value).trim());
      }
    });
    const query = searchParams.toString();
    return query ? `?${query}` : '';
  }

  window.JobConnectAPI = {
    baseUrl: API_BASE_URL,

    getJobs(filters = {}) {
      return apiRequest(`/jobs${buildQueryString(filters)}`);
    },

    getJobById(id) {
      return apiRequest(`/jobs/${encodeURIComponent(id)}`);
    },

    createJob(jobData) {
      return apiRequest('/jobs', {
        method: 'POST',
        body: JSON.stringify(jobData),
      });
    },

    getApplications(jobId) {
      return apiRequest(`/applications${buildQueryString({ jobId })}`);
    },

    submitApplication(applicationData) {
      return apiRequest('/applications', {
        method: 'POST',
        body: JSON.stringify(applicationData),
      });
    },

    getStats() {
      return apiRequest('/stats');
    },

    submitContact(contactData) {
      return apiRequest('/contact', {
        method: 'POST',
        body: JSON.stringify(contactData),
      });
    },
  };
})(window);
