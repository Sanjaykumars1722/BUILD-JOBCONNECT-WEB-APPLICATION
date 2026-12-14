const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const router = express.Router();
const JOBS_FILE = path.join(__dirname, '..', 'data', 'jobs.json');

const ALLOWED_TYPES = ['Full-Time', 'Part-Time', 'Internship', 'Contract'];
const ALLOWED_EXPERIENCE = ['Entry Level', 'Mid Level', 'Senior Level'];

async function readJobs() {
  const raw = await fs.readFile(JOBS_FILE, 'utf-8');
  return JSON.parse(raw);
}

async function writeJobs(jobs) {
  await fs.writeFile(JOBS_FILE, JSON.stringify(jobs, null, 2), 'utf-8');
}

function parseSalaryMin(salaryText) {
  if (typeof salaryText === 'number') return salaryText;
  if (!salaryText) return 0;
  const match = String(salaryText).replace(/,/g, '').match(/\d+/);
  if (!match) return 0;
  const num = Number(match[0]);
  const lower = String(salaryText).toLowerCase();
  if (lower.includes('lpa')) return num * 100000;
  if (lower.includes('month')) return num * 12;
  return num;
}

// GET /api/jobs - Retrieve all jobs with optional search, filter, and sort
router.get('/', async (req, res, next) => {
  try {
    let jobs = await readJobs();
    const { search, location, type, experience, featured, sort = 'latest' } = req.query;

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      jobs = jobs.filter((job) => {
        const skillsText = Array.isArray(job.skills) ? job.skills.join(' ').toLowerCase() : '';
        return (
          job.title.toLowerCase().includes(q) ||
          job.company.toLowerCase().includes(q) ||
          job.description.toLowerCase().includes(q) ||
          skillsText.includes(q)
        );
      });
    }

    if (location && location.trim() && location.toLowerCase() !== 'all') {
      const loc = location.trim().toLowerCase();
      jobs = jobs.filter((job) => job.location.toLowerCase().includes(loc));
    }

    if (type && type.trim() && type.toLowerCase() !== 'all') {
      const jobType = type.trim().toLowerCase();
      jobs = jobs.filter((job) => job.type.toLowerCase() === jobType);
    }

    if (experience && experience.trim() && experience.toLowerCase() !== 'all') {
      const exp = experience.trim().toLowerCase();
      jobs = jobs.filter((job) => job.experience.toLowerCase() === exp);
    }

    if (featured === 'true') {
      jobs = jobs.filter((job) => Boolean(job.featured));
    }

    if (sort === 'oldest') {
      jobs.sort((a, b) => new Date(a.postedDate) - new Date(b.postedDate));
    } else if (sort === 'salary_desc') {
      jobs.sort((a, b) => (b.salaryMin || parseSalaryMin(b.salary)) - (a.salaryMin || parseSalaryMin(a.salary)));
    } else {
      jobs.sort((a, b) => new Date(b.postedDate) - new Date(a.postedDate));
    }

    res.json({
      success: true,
      count: jobs.length,
      data: jobs,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/jobs/:id - Retrieve a specific job
router.get('/:id', async (req, res, next) => {
  try {
    const jobs = await readJobs();
    const job = jobs.find((item) => String(item.id) === String(req.params.id));

    if (!job) {
      return res.status(404).json({
        success: false,
        message: `Job with ID "${req.params.id}" was not found.`,
      });
    }

    res.json({
      success: true,
      data: job,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/jobs - Add a new job listing
router.post('/', async (req, res, next) => {
  try {
    const {
      title,
      company,
      companyInfo,
      location,
      workMode,
      type,
      experience,
      salary,
      skills,
      description,
      responsibilities,
      featured,
    } = req.body;

    const errors = [];
    if (!title || String(title).trim().length < 3) {
      errors.push('Job title must be at least 3 characters.');
    }
    if (!company || String(company).trim().length < 2) {
      errors.push('Company name must be at least 2 characters.');
    }
    if (!location || String(location).trim().length < 2) {
      errors.push('Location is required.');
    }
    if (!type || !ALLOWED_TYPES.includes(type)) {
      errors.push(`Job type must be one of: ${ALLOWED_TYPES.join(', ')}.`);
    }
    if (!experience || !ALLOWED_EXPERIENCE.includes(experience)) {
      errors.push(`Experience level must be one of: ${ALLOWED_EXPERIENCE.join(', ')}.`);
    }
    if (!salary || String(salary).trim().length < 2) {
      errors.push('Salary information is required.');
    }
    if (!description || String(description).trim().length < 20) {
      errors.push('Job description must be at least 20 characters.');
    }

    const parsedSkills = Array.isArray(skills)
      ? skills.map((s) => String(s).trim()).filter(Boolean)
      : String(skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    if (parsedSkills.length === 0) {
      errors.push('At least one required skill must be provided.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const jobs = await readJobs();
    const normalizedTitle = String(title).trim().toLowerCase();
    const normalizedCompany = String(company).trim().toLowerCase();
    const normalizedLocation = String(location).trim().toLowerCase();

    const duplicate = jobs.find(
      (j) =>
        j.title.toLowerCase() === normalizedTitle &&
        j.company.toLowerCase() === normalizedCompany &&
        j.location.toLowerCase() === normalizedLocation
    );

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'A job listing with the same title, company, and location already exists.',
      });
    }

    const parsedResponsibilities = Array.isArray(responsibilities)
      ? responsibilities.map((r) => String(r).trim()).filter(Boolean)
      : String(responsibilities || '')
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean);

    const newJob = {
      id: `job-${Date.now()}`,
      title: String(title).trim(),
      company: String(company).trim(),
      companyInfo:
        companyInfo && String(companyInfo).trim()
          ? String(companyInfo).trim()
          : `${String(company).trim()} is hiring talented professionals and students through JobConnect.`,
      location: String(location).trim(),
      workMode:
        workMode && String(workMode).trim()
          ? String(workMode).trim()
          : normalizedLocation === 'remote'
          ? 'Remote'
          : 'On-site',
      type,
      experience,
      salary: String(salary).trim(),
      salaryMin: parseSalaryMin(salary),
      skills: parsedSkills,
      description: String(description).trim(),
      responsibilities:
        parsedResponsibilities.length > 0
          ? parsedResponsibilities
          : ['Collaborate with cross-functional teams to deliver high-quality software solutions.'],
      featured: Boolean(featured),
      postedDate: new Date().toISOString(),
    };

    jobs.unshift(newJob);
    await writeJobs(jobs);

    res.status(201).json({
      success: true,
      message: 'Job listing created successfully.',
      data: newJob,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
module.exports.readJobs = readJobs;
