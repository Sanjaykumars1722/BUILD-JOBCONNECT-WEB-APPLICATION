/**
 * JobConnect – Application Form Modal Controller
 * Handles validation, submission, duplicate prevention feedback, and confirmation UI.
 */
(function (window) {
  'use strict';

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_REGEX = /^[+]?[\d\s()-]{7,18}$/;

  let activeJob = null;
  let initialFormMarkup = '';

  function isValidHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  function setFieldState(inputEl, isValid, customMessage) {
    const group = inputEl.closest('.form-group');
    if (!group) return isValid;
    const errorEl = group.querySelector('.field-error');
    if (customMessage && errorEl) {
      errorEl.textContent = customMessage;
    }
    group.classList.toggle('has-error', !isValid);
    return isValid;
  }

  function validateApplicationForm() {
    const nameInput = document.getElementById('appCandidateName');
    const emailInput = document.getElementById('appEmail');
    const phoneInput = document.getElementById('appPhone');
    const resumeInput = document.getElementById('appResumeUrl');
    const coverInput = document.getElementById('appCoverLetter');

    const nameValid = setFieldState(nameInput, nameInput.value.trim().length >= 2);
    const emailValid = setFieldState(emailInput, EMAIL_REGEX.test(emailInput.value.trim()));

    const phoneVal = phoneInput.value.trim();
    const digits = phoneVal.replace(/\D/g, '').length;
    const phoneValid = setFieldState(
      phoneInput,
      PHONE_REGEX.test(phoneVal) && digits >= 7 && digits <= 15
    );

    const resumeValid = setFieldState(resumeInput, isValidHttpUrl(resumeInput.value.trim()));
    const coverValid = setFieldState(coverInput, coverInput.value.trim().length >= 20);

    return nameValid && emailValid && phoneValid && resumeValid && coverValid;
  }

  function showFormAlert(type, message) {
    const alertBox = document.getElementById('applicationFormAlert');
    if (!alertBox) return;
    const icon = type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check';
    alertBox.innerHTML = `
      <div class="alert alert-${type}">
        <i class="fa-solid ${icon}" style="margin-top: 2px;"></i>
        <div>${window.JobConnect.escapeHtml(message)}</div>
      </div>
    `;
  }

  function bindFormEvents() {
    const form = document.getElementById('applicationForm');
    if (!form) return;

    form.querySelectorAll('input, textarea').forEach((field) => {
      field.addEventListener('input', () => {
        const group = field.closest('.form-group');
        if (group) group.classList.remove('has-error');
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const alertBox = document.getElementById('applicationFormAlert');
      if (alertBox) alertBox.innerHTML = '';

      if (!validateApplicationForm()) {
        showFormAlert('error', 'Please fix the highlighted fields before submitting.');
        return;
      }

      const submitBtn = document.getElementById('appSubmitBtn');
      const originalBtnHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';

      const payload = {
        jobId: document.getElementById('appJobId').value,
        candidateName: document.getElementById('appCandidateName').value.trim(),
        email: document.getElementById('appEmail').value.trim(),
        phone: document.getElementById('appPhone').value.trim(),
        resumeUrl: document.getElementById('appResumeUrl').value.trim(),
        coverLetter: document.getElementById('appCoverLetter').value.trim(),
      };

      try {
        const result = await window.JobConnectAPI.submitApplication(payload);
        const app = result.data;
        const modalBody = document.getElementById('applicationModalBody');

        modalBody.innerHTML = `
          <div class="confirmation-card">
            <div class="confirmation-icon"><i class="fa-solid fa-check"></i></div>
            <h3 style="font-size: 1.35rem; margin-bottom: 8px;">Application Submitted!</h3>
            <p style="color: var(--text-secondary); margin-bottom: 18px;">
              ${window.JobConnect.escapeHtml(result.message)}
            </p>
            <div class="detail-highlights" style="text-align: left; margin-bottom: 22px;">
              <div class="highlight-item">
                <span>Reference ID</span>
                <strong>${window.JobConnect.escapeHtml(app.id)}</strong>
              </div>
              <div class="highlight-item">
                <span>Applicant</span>
                <strong>${window.JobConnect.escapeHtml(app.candidateName)}</strong>
              </div>
              <div class="highlight-item">
                <span>Role</span>
                <strong>${window.JobConnect.escapeHtml(app.jobTitle)}</strong>
              </div>
              <div class="highlight-item">
                <span>Status</span>
                <strong style="color: var(--success);">${window.JobConnect.escapeHtml(app.status)}</strong>
              </div>
            </div>
            <div style="display: flex; justify-content: center; gap: 12px; flex-wrap: wrap;">
              <button type="button" class="btn btn-primary" id="appDoneBtn">Done</button>
              <a href="jobs.html" class="btn btn-outline">Browse More Jobs</a>
            </div>
          </div>
        `;

        const doneBtn = document.getElementById('appDoneBtn');
        if (doneBtn) {
          doneBtn.addEventListener('click', () => {
            window.JobConnect.closeModal('applicationModal');
          });
        }

        window.JobConnect.showToast('Application submitted successfully!', 'success');

        if (typeof window.JobConnect.refreshStats === 'function') {
          window.JobConnect.refreshStats();
        }
      } catch (error) {
        showFormAlert('error', error.message || 'Unable to submit application. Please try again.');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }
    });
  }

  function openApplicationModal(job) {
    if (!job) return;
    activeJob = job;

    const modalBody = document.getElementById('applicationModalBody');
    if (modalBody && initialFormMarkup) {
      modalBody.innerHTML = initialFormMarkup;
      bindFormEvents();
    }

    const titleEl = document.getElementById('appModalTitle');
    const subtitleEl = document.getElementById('appModalSubtitle');
    const jobIdInput = document.getElementById('appJobId');

    if (titleEl) titleEl.textContent = `Apply for ${job.title}`;
    if (subtitleEl) subtitleEl.textContent = `${job.company} • ${job.location} • ${job.salary}`;
    if (jobIdInput) jobIdInput.value = job.id;

    window.JobConnect.closeModal('jobDetailsModal');
    window.JobConnect.openModal('applicationModal');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const modalBody = document.getElementById('applicationModalBody');
    if (modalBody) {
      initialFormMarkup = modalBody.innerHTML;
      bindFormEvents();
    }
  });

  window.JobConnectApplication = {
    openApplicationModal,
    getActiveJob: () => activeJob,
  };
})(window);
