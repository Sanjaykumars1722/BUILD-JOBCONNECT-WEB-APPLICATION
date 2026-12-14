/**
 * JobConnect – Job Listings Page Controller
 * Handles dynamic search, multi-criteria filtering, sorting, URL sync, and job details.
 */
(function (window) {
  'use strict';

  const state = {
    search: '',
    location: '',
    type: '',
    experience: '',
    sort: 'latest',
  };

  let debounceTimer = null;

  function readParamsFromUrl() {
    const params = new URLSearchParams(window.location.search);
    state.search = params.get('search') || '';
    state.location = params.get('location') || '';
    state.type = params.get('type') || '';
    state.experience = params.get('experience') || '';
    state.sort = params.get('sort') || 'latest';
    return params.get('id');
  }

  function syncControlsFromState() {
    const searchEl = document.getElementById('filterSearch');
    const locationEl = document.getElementById('filterLocation');
    const typeEl = document.getElementById('filterType');
    const expEl = document.getElementById('filterExperience');
    const sortEl = document.getElementById('filterSort');

    if (searchEl) searchEl.value = state.search;
    if (locationEl) {
      // Ensure location option exists even if passed from search bar
      if (
        state.location &&
        !Array.from(locationEl.options).some(
          (opt) => opt.value.toLowerCase() === state.location.toLowerCase()
        )
      ) {
        const opt = document.createElement('option');
        opt.value = state.location;
        opt.textContent = state.location;
        locationEl.appendChild(opt);
      }
      const matchedOpt = Array.from(locationEl.options).find(
        (opt) => opt.value.toLowerCase() === state.location.toLowerCase()
      );
      locationEl.value = matchedOpt ? matchedOpt.value : '';
    }
    if (typeEl) typeEl.value = state.type;
    if (expEl) expEl.value = state.experience;
    if (sortEl) sortEl.value = state.sort;
  }

  function syncUrlFromState() {
    const params = new URLSearchParams();
    if (state.search) params.set('search', state.search);
    if (state.location) params.set('location', state.location);
    if (state.type) params.set('type', state.type);
    if (state.experience) params.set('experience', state.experience);
    if (state.sort && state.sort !== 'latest') params.set('sort', state.sort);

    const query = params.toString();
    const newUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    window.history.replaceState({}, '', newUrl);
  }

  async function loadJobsList() {
    const container = document.getElementById('jobsListContainer');
    const countEl = document.getElementById('resultsCount');
    if (!container) return;

    container.innerHTML = '';
    container.style.display = 'block';
    container.appendChild(
      window.JobConnect.createStateBox({
        type: 'loading',
        title: 'Fetching opportunities...',
        message: 'Loading matching jobs and internships from the server.',
      })
    );

    if (countEl) countEl.textContent = 'Searching opportunities...';

    try {
      const response = await window.JobConnectAPI.getJobs({
        search: state.search,
        location: state.location,
        type: state.type,
        experience: state.experience,
        sort: state.sort,
      });

      const jobs = response.data || [];
      container.innerHTML = '';

      if (countEl) {
        countEl.innerHTML = `Showing <strong>${jobs.length}</strong> ${
          jobs.length === 1 ? 'opportunity' : 'opportunities'
        }`;
      }

      if (jobs.length === 0) {
        container.style.display = 'block';
        container.appendChild(
          window.JobConnect.createStateBox({
            type: 'empty',
            title: 'No matching jobs found',
            message: 'Try broadening your keywords or clearing one of your active filters.',
            actionLabel: 'Reset All Filters',
            onAction: resetFilters,
          })
        );
        return;
      }

      container.style.display = 'grid';
      jobs.forEach((job) => {
        container.appendChild(window.JobConnect.createJobCard(job));
      });
    } catch (error) {
      container.innerHTML = '';
      container.style.display = 'block';
      if (countEl) countEl.textContent = 'Unable to load listings';
      container.appendChild(
        window.JobConnect.createStateBox({
          type: 'error',
          title: 'Could not load jobs',
          message: error.message || 'An error occurred while contacting the API.',
          actionLabel: 'Retry',
          onAction: loadJobsList,
        })
      );
    }
  }

  function resetFilters() {
    state.search = '';
    state.location = '';
    state.type = '';
    state.experience = '';
    state.sort = 'latest';
    syncControlsFromState();
    syncUrlFromState();
    loadJobsList();
  }

  function bindFilterListeners() {
    const form = document.getElementById('jobsFilterForm');
    const searchEl = document.getElementById('filterSearch');
    const locationEl = document.getElementById('filterLocation');
    const typeEl = document.getElementById('filterType');
    const expEl = document.getElementById('filterExperience');
    const sortEl = document.getElementById('filterSort');
    const clearBtn = document.getElementById('clearFiltersBtn');

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        loadJobsList();
      });
    }

    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        state.search = e.target.value.trim();
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          syncUrlFromState();
          loadJobsList();
        }, 280);
      });
    }

    const selectMap = [
      [locationEl, 'location'],
      [typeEl, 'type'],
      [expEl, 'experience'],
      [sortEl, 'sort'],
    ];

    selectMap.forEach(([el, key]) => {
      if (!el) return;
      el.addEventListener('change', (e) => {
        state[key] = e.target.value;
        syncUrlFromState();
        loadJobsList();
      });
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', resetFilters);
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!document.getElementById('jobsListContainer')) return;

    const initialJobId = readParamsFromUrl();
    syncControlsFromState();
    bindFilterListeners();

    await loadJobsList();

    if (initialJobId) {
      window.JobConnect.openJobDetailsById(initialJobId);
    }
  });

  window.JobConnectJobsPage = {
    reload: loadJobsList,
  };
})(window);
