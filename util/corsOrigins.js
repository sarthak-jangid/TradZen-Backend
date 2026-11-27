const defaultOrigins = [
  "https://tradzen-frontend-1.onrender.com",
  "https://tradzen-dashboard.onrender.com",
  "http://localhost:5173",
  "http://localhost:5174",
];

const configuredOrigins = process.env.CORS_ORIGINS;

module.exports = (configuredOrigins ? configuredOrigins.split(",") : defaultOrigins)
  .map((origin) => origin.trim())
  .filter(Boolean);
