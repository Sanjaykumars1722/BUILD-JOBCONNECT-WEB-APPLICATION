const express = require('express');
const cors = require('cors');
const path = require('path');

const jobsRouter = require('./routes/jobs');
const applicationsRouter = require('./routes/applications');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'OK',
    service: 'JobConnect API',
    timestamp: new Date().toISOString(),
  });
});

// Core REST API routes
app.use('/api/jobs', jobsRouter);
app.use('/api/applications', applicationsRouter);

// GET /api/stats - Retrieve dashboard statistics
app.get('/api/stats', async (req, res, next) => {
  try {
    const [jobs, applications] = await Promise.all([
      jobsRouter.readJobs(),
      applicationsRouter.readApplications(),
    ]);

    const internships = jobs.filter((job) => job.type === 'Internship').length;
    const fullTimeJobs = jobs.filter((job) => job.type === 'Full-Time').length;
    const remoteJobs = jobs.filter(
      (job) =>
        job.location.toLowerCase().includes('remote') ||
        (job.workMode && job.workMode.toLowerCase() === 'remote')
    ).length;
    const companiesCount = new Set(jobs.map((job) => job.company.trim().toLowerCase())).size;

    res.json({
      success: true,
      data: {
        totalJobs: jobs.length,
        fullTimeJobs,
        internships,
        remoteJobs,
        companiesCount,
        totalApplications: applications.length,
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/contact - Validate and acknowledge contact form submissions
app.post('/api/contact', (req, res) => {
  const { name, email, subject, message } = req.body || {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const errors = [];

  if (!name || String(name).trim().length < 2) {
    errors.push('Please enter your name (at least 2 characters).');
  }
  if (!email || !emailRegex.test(String(email).trim())) {
    errors.push('Please enter a valid email address.');
  }
  if (!subject || String(subject).trim().length < 3) {
    errors.push('Please enter a subject (at least 3 characters).');
  }
  if (!message || String(message).trim().length < 10) {
    errors.push('Message must be at least 10 characters.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors,
    });
  }

  res.status(200).json({
    success: true,
    message: 'Thank you for reaching out! Your message has been received by the JobConnect team.',
    data: {
      ticketId: `MSG-${Date.now().toString().slice(-6)}`,
      receivedAt: new Date().toISOString(),
    },
  });
});

// API 404 handler
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.method} ${req.originalUrl} not found.`,
  });
});

// Serve frontend static files
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

app.get('/', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Global JSON error handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload in request body.',
    });
  }
  res.status(err.status || 500).json({
    success: false,
    message: 'An unexpected server error occurred. Please try again later.',
  });
});

app.listen(PORT, () => {
  console.log(`JobConnect server running at http://localhost:${PORT}`);
});
