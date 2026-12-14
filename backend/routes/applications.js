const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { readJobs } = require('./jobs');

const router = express.Router();
const APPLICATIONS_FILE = path.join(__dirname, '..', 'data', 'applications.json');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,18}$/;

async function readApplications() {
  const raw = await fs.readFile(APPLICATIONS_FILE, 'utf-8');
  return JSON.parse(raw);
}

async function writeApplications(applications) {
  await fs.writeFile(APPLICATIONS_FILE, JSON.stringify(applications, null, 2), 'utf-8');
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// GET /api/applications - Retrieve all submitted applications
router.get('/', async (req, res, next) => {
  try {
    let applications = await readApplications();
    const { jobId } = req.query;

    if (jobId) {
      applications = applications.filter((app) => String(app.jobId) === String(jobId));
    }

    applications.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

    res.json({
      success: true,
      count: applications.length,
      data: applications,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/applications - Submit a job application
router.post('/', async (req, res, next) => {
  try {
    const { jobId, candidateName, email, phone, resumeUrl, coverLetter } = req.body;
    const errors = [];

    if (!jobId || !String(jobId).trim()) {
      errors.push('A valid job ID is required.');
    }
    if (!candidateName || String(candidateName).trim().length < 2) {
      errors.push('Candidate name must be at least 2 characters.');
    }
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      errors.push('Please enter a valid email address.');
    }
    const cleanPhone = String(phone || '').trim();
    const digitCount = cleanPhone.replace(/\D/g, '').length;
    if (!cleanPhone || !PHONE_REGEX.test(cleanPhone) || digitCount < 7 || digitCount > 15) {
      errors.push('Please enter a valid phone number (7 to 15 digits).');
    }
    if (!resumeUrl || !isValidHttpUrl(String(resumeUrl).trim())) {
      errors.push('Please provide a valid Resume URL starting with http:// or https://.');
    }
    if (!coverLetter || String(coverLetter).trim().length < 20) {
      errors.push('Cover letter must be at least 20 characters.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const jobs = await readJobs();
    const targetJob = jobs.find((job) => String(job.id) === String(jobId).trim());

    if (!targetJob) {
      return res.status(404).json({
        success: false,
        message: 'The selected job listing no longer exists.',
      });
    }

    const applications = await readApplications();
    const normalizedEmail = String(email).trim().toLowerCase();

    const existingApplication = applications.find(
      (app) =>
        String(app.jobId) === String(targetJob.id) &&
        app.email.toLowerCase() === normalizedEmail
    );

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: 'You have already applied for this position using this email address.',
      });
    }

    const newApplication = {
      id: `app-${Date.now()}`,
      jobId: targetJob.id,
      jobTitle: targetJob.title,
      company: targetJob.company,
      candidateName: String(candidateName).trim(),
      email: normalizedEmail,
      phone: cleanPhone,
      resumeUrl: String(resumeUrl).trim(),
      coverLetter: String(coverLetter).trim(),
      status: 'Submitted',
      submittedAt: new Date().toISOString(),
    };

    applications.unshift(newApplication);
    await writeApplications(applications);

    res.status(201).json({
      success: true,
      message: `Application submitted successfully for ${targetJob.title} at ${targetJob.company}!`,
      data: newApplication,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
module.exports.readApplications = readApplications;
