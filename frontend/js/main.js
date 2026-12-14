/**
 * JobConnect – Core UI & Page Controller
 * Shared utilities, navigation, modals, homepage loaders, Post Job modal, and Contact page.
 */
(function (window) {
  'use strict';

  let currentModalJob = null;

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPostedDate(isoDate) {
    if (!isoDate) return 'Recently posted';
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return 'Recently posted';
    const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'Posted today';
    if (diffDays === 1) return 'Posted yesterday';
    if (diffDays < 30) return `Posted ${diffDays} days ago`;
    return `Posted ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }

  function getBadgeClass(type) {
    const map = {
      'Full-Time': 'badge-fulltime',
      Internship: 'badge-internship',
      'Part-Time': 'badge-parttime',
      Contract: 'badge-contract',
    };
    return map[type] || 'badge-fulltime';
  }

  function getCompanyInitials(company) {
    const words = String(company || 'JC')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon =
      type === 'success'
        ? 'fa-circle-check'
        : type === 'error'
        ? 'fa-circle-exclamation'
        : 'fa-circle-info';

    toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 4000);
  }

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('open');
    const anyOpen = document.querySelector('.modal-backdrop.open');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
  }

  function createStateBox({ type, title, message, actionLabel, onAction }) {
    const box = document.createElement('div');
    box.className = `state-box ${type === 'error' ? 'state-error' : ''}`;

    let visualHtml = '<div class="spinner" aria-hidden="true"></div>';
    if (type === 'empty') {
      visualHtml = '<i class="fa-regular fa-folder-open" aria-hidden="true"></i>';
    } else if (type === 'error') {
      visualHtml = '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>';
    }

    box.innerHTML = `
      ${visualHtml}
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(message)}</p>
    `;

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary btn-sm';
      btn.textContent = actionLabel;
      btn.addEventListener('click', onAction);
      box.appendChild(btn);
    }

    return box;
  }

  function createJobCard(job) {
    const card = document.createElement('article');
    card.className = 'job-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `View details for ${job.title} at ${job.company}`);

    const skills = Array.isArray(job.skills) ? job.skills.slice(0, 3) : [];
    const extraCount = Array.isArray(job.skills) && job.skills.length > 3 ? job.skills.length - 3 : 0;

    card.innerHTML = `
      <div class="job-card-header">
        <div class="company-brand">
          <div class="company-avatar">${escapeHtml(getCompanyInitials(job.company))}</div>
          <div>
            <h3 class="job-title">${escapeHtml(job.title)}</h3>
            <div class="job-company">${escapeHtml(job.company)}</div>
          </div>
        </div>
        <span class="badge ${getBadgeClass(job.type)}">${escapeHtml(job.type)}</span>
      </div>

      <div class="job-meta">
        <span><i class="fa-solid fa-location-dot"></i> ${escapeHtml(job.location)}</span>
        <span><i class="fa-solid fa-layer-group"></i> ${escapeHtml(job.experience)}</span>
      </div>

      <div class="job-skills">
        ${skills.map((skill) => `<span class="skill-tag">${escapeHtml(skill)}</span>`).join('')}
        ${extraCount > 0 ? `<span class="skill-tag">+${extraCount} more</span>` : ''}
      </div>

      <div class="job-card-footer">
        <div>
          <div class="job-salary">${escapeHtml(job.salary)}</div>
          <div class="job-posted">${escapeHtml(formatPostedDate(job.postedDate))}</div>
        </div>
        <span class="btn btn-secondary btn-sm">View Details</span>
      </div>
    `;

    const handleOpen = () => openJobDetailsModal(job);
    card.addEventListener('click', handleOpen);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleOpen();
      }
    });

    return card;
  }

  function renderJobDetailsContent(job) {
    const badgeEl = document.getElementById('modalJobBadge');
    const titleEl = document.getElementById('modalJobTitle');
    const companyEl = document.getElementById('modalJobCompany');
    const postedEl = document.getElementById('modalJobPosted');
    const bodyEl = document.getElementById('jobDetailsBody');

    if (badgeEl) {
      badgeEl.className = `badge ${getBadgeClass(job.type)}`;
      badgeEl.textContent = job.type;
    }
    if (titleEl) titleEl.textContent = job.title;
    if (companyEl) companyEl.textContent = `${job.company} • ${job.workMode || 'On-site'}`;
    if (postedEl) postedEl.textContent = formatPostedDate(job.postedDate);

    if (bodyEl) {
      const skillsHtml = (job.skills || [])
        .map((skill) => `<span class="skill-tag">${escapeHtml(skill)}</span>`)
        .join('');

      const responsibilitiesHtml =
        Array.isArray(job.responsibilities) && job.responsibilities.length
          ? `<div class="detail-section">
               <h4>Key Responsibilities</h4>
               <ul class="detail-list">
                 ${job.responsibilities.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
               </ul>
             </div>`
          : '';

      bodyEl.innerHTML = `
        <div class="detail-highlights">
          <div class="highlight-item">
            <span>Location</span>
            <strong>${escapeHtml(job.location)}</strong>
          </div>
          <div class="highlight-item">
            <span>Salary / Stipend</span>
            <strong>${escapeHtml(job.salary)}</strong>
          </div>
          <div class="highlight-item">
            <span>Experience Level</span>
            <strong>${escapeHtml(job.experience)}</strong>
          </div>
          <div class="highlight-item">
            <span>Employment Type</span>
            <strong>${escapeHtml(job.type)} (${escapeHtml(job.workMode || 'Standard')})</strong>
          </div>
        </div>

        <div class="detail-section">
          <h4>Job Description</h4>
          <p>${escapeHtml(job.description)}</p>
        </div>

        ${responsibilitiesHtml}

        <div class="detail-section">
          <h4>Required Skills</h4>
          <div class="job-skills">${skillsHtml}</div>
        </div>

        <div class="detail-section">
          <h4>About ${escapeHtml(job.company)}</h4>
          <p>${escapeHtml(job.companyInfo || `${job.company} is actively hiring via JobConnect.`)}</p>
        </div>
      `;
    }
  }

  async function openJobDetailsModal(job) {
    currentModalJob = job;
    renderJobDetailsContent(job);
    openModal('jobDetailsModal');

    // Also refresh latest job record from GET /api/jobs/:id
    try {
      const res = await window.JobConnectAPI.getJobById(job.id);
      if (res && res.data && currentModalJob && currentModalJob.id === job.id) {
        currentModalJob = res.data;
        renderJobDetailsContent(res.data);
      }
    } catch {
      // Keep already-rendered details if background refresh fails
    }
  }

  async function openJobDetailsById(jobId) {
    try {
      const res = await window.JobConnectAPI.getJobById(jobId);
      if (res && res.data) {
        openJobDetailsModal(res.data);
      }
    } catch (error) {
      showToast(error.message || 'Requested job listing could not be loaded.', 'error');
    }
  }

  async function loadStats() {
    const totalEl = document.getElementById('statTotalJobs');
    if (!totalEl) return;

    try {
      const response = await window.JobConnectAPI.getStats();
      const stats = response.data;
      document.getElementById('statTotalJobs').textContent = stats.totalJobs;
      document.getElementById('statInternships').textContent = stats.internships;
      document.getElementById('statCompanies').textContent = stats.companiesCount;
      document.getElementById('statApplications').textContent = stats.totalApplications;
    } catch {
      document.getElementById('statTotalJobs').textContent = '0';
      document.getElementById('statInternships').textContent = '0';
      document.getElementById('statCompanies').textContent = '0';
      document.getElementById('statApplications').textContent = '0';
    }
  }

  async function loadJobSection(containerId, filters, emptyMessage) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = '';
    container.style.display = 'block';
    container.appendChild(
      createStateBox({
        type: 'loading',
        title: 'Loading opportunities...',
        message: 'Fetching latest listings from JobConnect API.',
      })
    );

    try {
      const response = await window.JobConnectAPI.getJobs(filters);
      const jobs = (response.data || []).slice(0, 3);
      container.innerHTML = '';

      if (jobs.length === 0) {
        container.style.display = 'block';
        container.appendChild(
          createStateBox({
            type: 'empty',
            title: 'No listings available right now',
            message: emptyMessage,
          })
        );
        return;
      }

      container.style.display = 'grid';
      jobs.forEach((job) => container.appendChild(createJobCard(job)));
    } catch (error) {
      container.innerHTML = '';
      container.style.display = 'block';
      container.appendChild(
        createStateBox({
          type: 'error',
          title: 'Failed to load listings',
          message: error.message,
          actionLabel: 'Retry',
          onAction: () => loadJobSection(containerId, filters, emptyMessage),
        })
      );
    }
  }

  function initNavigation() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');

    if (navToggle && navMenu) {
      navToggle.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', String(isOpen));
      });

      navMenu.querySelectorAll('.nav-link').forEach((link) => {
        link.addEventListener('click', () => {
          navMenu.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  function initModals() {
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          closeModal(backdrop.id);
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open').forEach((modal) => {
          closeModal(modal.id);
        });
      }
    });

    const applyNowBtn = document.getElementById('modalApplyNowBtn');
    if (applyNowBtn) {
      applyNowBtn.addEventListener('click', () => {
        if (currentModalJob && window.JobConnectApplication) {
          window.JobConnectApplication.openApplicationModal(currentModalJob);
        }
      });
    }
  }

  function initHeroSearch() {
    const form = document.getElementById('heroSearchForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('heroSearchTitle').value.trim();
      const location = document.getElementById('heroSearchLocation').value.trim();

      const params = new URLSearchParams();
      if (title) params.set('search', title);
      if (location) params.set('location', location);

      const query = params.toString();
      window.location.href = query ? `jobs.html?${query}` : 'jobs.html';
    });
  }

  function initPostJobModal() {
    const openBtns = [
      document.getElementById('openPostJobBtn'),
      document.getElementById('ctaPostJobBtn'),
    ].filter(Boolean);

    const form = document.getElementById('postJobForm');
    const alertBox = document.getElementById('postJobAlert');

    openBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (alertBox) alertBox.innerHTML = '';
        openModal('postJobModal');
      });
    });

    if (!form) return;

    form.querySelectorAll('input, select, textarea').forEach((el) => {
      el.addEventListener('input', () => {
        const group = el.closest('.form-group');
        if (group) group.classList.remove('has-error');
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (alertBox) alertBox.innerHTML = '';

      const titleEl = document.getElementById('postJobTitle');
      const companyEl = document.getElementById('postJobCompany');
      const locationEl = document.getElementById('postJobLocation');
      const salaryEl = document.getElementById('postJobSalary');
      const typeEl = document.getElementById('postJobType');
      const expEl = document.getElementById('postJobExperience');
      const skillsEl = document.getElementById('postJobSkills');
      const descEl = document.getElementById('postJobDescription');

      const checks = [
        [titleEl, titleEl.value.trim().length >= 3],
        [companyEl, companyEl.value.trim().length >= 2],
        [locationEl, locationEl.value.trim().length >= 2],
        [salaryEl, salaryEl.value.trim().length >= 2],
        [typeEl, Boolean(typeEl.value)],
        [expEl, Boolean(expEl.value)],
        [skillsEl, skillsEl.value.split(',').map((s) => s.trim()).filter(Boolean).length > 0],
        [descEl, descEl.value.trim().length >= 20],
      ];

      let allValid = true;
      checks.forEach(([el, valid]) => {
        const group = el.closest('.form-group');
        if (group) group.classList.toggle('has-error', !valid);
        if (!valid) allValid = false;
      });

      if (!allValid) {
        if (alertBox) {
          alertBox.innerHTML = `
            <div class="alert alert-error">
              <i class="fa-solid fa-circle-exclamation" style="margin-top: 2px;"></i>
              <div>Please complete all required fields properly.</div>
            </div>
          `;
        }
        return;
      }

      const submitBtn = document.getElementById('postJobSubmitBtn');
      const originalHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Publishing...';

      try {
        await window.JobConnectAPI.createJob({
          title: titleEl.value.trim(),
          company: companyEl.value.trim(),
          location: locationEl.value.trim(),
          salary: salaryEl.value.trim(),
          type: typeEl.value,
          experience: expEl.value,
          skills: skillsEl.value
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          description: descEl.value.trim(),
          featured: true,
        });

        form.reset();
        closeModal('postJobModal');
        showToast('New job listing published successfully!', 'success');

        loadStats();
        if (document.getElementById('featuredJobsContainer')) {
          loadJobSection(
            'featuredJobsContainer',
            { featured: 'true', sort: 'latest' },
            'No featured jobs available right now.'
          );
          loadJobSection(
            'latestInternshipsContainer',
            { type: 'Internship', sort: 'latest' },
            'No internship opportunities available right now.'
          );
        }
        if (window.JobConnectJobsPage && typeof window.JobConnectJobsPage.reload === 'function') {
          window.JobConnectJobsPage.reload();
        }
      } catch (error) {
        if (alertBox) {
          alertBox.innerHTML = `
            <div class="alert alert-error">
              <i class="fa-solid fa-circle-exclamation" style="margin-top: 2px;"></i>
              <div>${escapeHtml(error.message)}</div>
            </div>
          `;
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
      }
    });
  }

  function initContactPage() {
    document.querySelectorAll('.faq-question').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        if (item) item.classList.toggle('open');
      });
    });

    const contactForm = document.getElementById('contactForm');
    if (!contactForm) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const alertBox = document.getElementById('contactFormAlert');

    contactForm.querySelectorAll('input, textarea').forEach((el) => {
      el.addEventListener('input', () => {
        const group = el.closest('.form-group');
        if (group) group.classList.remove('has-error');
      });
    });

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (alertBox) alertBox.innerHTML = '';

      const nameEl = document.getElementById('contactName');
      const emailEl = document.getElementById('contactEmail');
      const subjectEl = document.getElementById('contactSubject');
      const messageEl = document.getElementById('contactMessage');

      const checks = [
        [nameEl, nameEl.value.trim().length >= 2],
        [emailEl, emailRegex.test(emailEl.value.trim())],
        [subjectEl, subjectEl.value.trim().length >= 3],
        [messageEl, messageEl.value.trim().length >= 10],
      ];

      let valid = true;
      checks.forEach(([el, ok]) => {
        const group = el.closest('.form-group');
        if (group) group.classList.toggle('has-error', !ok);
        if (!ok) valid = false;
      });

      if (!valid) {
        if (alertBox) {
          alertBox.innerHTML = `
            <div class="alert alert-error">
              <i class="fa-solid fa-circle-exclamation" style="margin-top: 2px;"></i>
              <div>Please check the highlighted fields and enter a valid email address.</div>
            </div>
          `;
        }
        return;
      }

      const submitBtn = document.getElementById('contactSubmitBtn');
      const originalHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending...';

      try {
        const res = await window.JobConnectAPI.submitContact({
          name: nameEl.value.trim(),
          email: emailEl.value.trim(),
          subject: subjectEl.value.trim(),
          message: messageEl.value.trim(),
        });

        contactForm.reset();
        if (alertBox) {
          alertBox.innerHTML = `
            <div class="alert alert-success">
              <i class="fa-solid fa-circle-check" style="margin-top: 2px;"></i>
              <div>
                <strong>Message Sent!</strong> ${escapeHtml(res.message)}
                (Ticket: <strong>${escapeHtml(res.data.ticketId)}</strong>)
              </div>
            </div>
          `;
        }
        showToast('Message sent successfully!', 'success');
      } catch (error) {
        if (alertBox) {
          alertBox.innerHTML = `
            <div class="alert alert-error">
              <i class="fa-solid fa-circle-exclamation" style="margin-top: 2px;"></i>
              <div>${escapeHtml(error.message)}</div>
            </div>
          `;
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initModals();
    initHeroSearch();
    initPostJobModal();
    initContactPage();

    if (document.getElementById('statsGrid')) {
      loadStats();
    }

    if (document.getElementById('featuredJobsContainer')) {
      loadJobSection(
        'featuredJobsContainer',
        { featured: 'true', sort: 'latest' },
        'No featured jobs available at the moment.'
      );
    }

    if (document.getElementById('latestInternshipsContainer')) {
      loadJobSection(
        'latestInternshipsContainer',
        { type: 'Internship', sort: 'latest' },
        'No internship opportunities available at the moment.'
      );
    }
  });

  window.JobConnect = {
    escapeHtml,
    formatPostedDate,
    getBadgeClass,
    createJobCard,
    createStateBox,
    openModal,
    closeModal,
    openJobDetailsModal,
    openJobDetailsById,
    showToast,
    refreshStats: loadStats,
  };
})(window);
