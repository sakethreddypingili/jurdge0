const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const db = require('./db');
const requestIdMiddleware = require('./middleware/requestId');
const rateLimitMiddleware = require('./middleware/rateLimit');
const { startRetentionScheduler } = require('./services/retentionService');
const { getOpenApiSpec } = require('./services/openapiService');
const { errorResponse } = require('./utils/response');

// v1 Route Handlers
const authRoutes = require('./routes/v1/auth');
const meRoutes = require('./routes/v1/me');
const executionRoutes = require('./routes/v1/executions');
const testSuiteRoutes = require('./routes/v1/testSuites');
const batchRoutes = require('./routes/v1/batches');
const requestRoutes = require('./routes/v1/requests');
const languageRoutes = require('./routes/v1/languages');
const apiKeyRoutes = require('./routes/v1/apiKeys');
const analyticsRoutes = require('./routes/v1/analytics');
const webhookRoutes = require('./routes/v1/webhooks');
const healthRoutes = require('./routes/v1/health');

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Parsing Middlewares
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('combined'));

// Request ID & Rate Limiting
app.use(requestIdMiddleware);
app.use(rateLimitMiddleware(240));

// OpenAPI Specification & Interactive Docs UI
app.get('/openapi.json', (req, res) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const baseUrl = `${protocol}://${host}/api/v1`;
  res.json(getOpenApiSpec(baseUrl));
});

app.get('/docs', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Judge0 Cloud API Interactive Docs</title>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
        <style>
          body { margin: 0; background: #0f172a; }
          .swagger-ui { filter: invert(88%) hue-rotate(180deg); }
          .swagger-ui .topbar { display: none; }
        </style>
      </head>
      <body>
        <div id="swagger-ui"></div>
        <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js" charset="UTF-8"></script>
        <script>
          window.onload = () => {
            window.ui = SwaggerUIBundle({
              url: '/openapi.json',
              dom_id: '#swagger-ui',
              deepLinking: true,
              presets: [SwaggerUIBundle.presets.apis],
              layout: "BaseLayout"
            });
          };
        </script>
      </body>
    </html>
  `);
});

// Mount /api/v1 Endpoints
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/me', meRoutes);
app.use('/api/v1/executions', executionRoutes);
app.use('/api/v1/test-suites', testSuiteRoutes);
app.use('/api/v1/batches', batchRoutes);
app.use('/api/v1/requests', requestRoutes);
app.use('/api/v1/languages', languageRoutes);
app.use('/api/v1/api-keys', apiKeyRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/webhooks', webhookRoutes);
app.use('/api/v1/health', healthRoutes);

// Compatibility redirect /api/health -> /api/v1/health
app.get('/api/health', (req, res) => res.redirect('/api/v1/health'));
app.get('/health', (req, res) => res.redirect('/api/v1/health'));

// 404 Handler
app.use((req, res) => {
  return errorResponse(res, 'ENDPOINT_NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found.`, 404);
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Unhandled Server Error]', err);
  return errorResponse(res, 'INTERNAL_SERVER_ERROR', err.message || 'An unexpected error occurred.', 500);
});

// Start Server
async function startServer() {
  await db.initDb();
  startRetentionScheduler();

  app.listen(PORT, () => {
    console.log(`[Judge0 Platform API v1] Listening on port ${PORT}`);
    console.log(`[OpenAPI Spec] Available at http://localhost:${PORT}/openapi.json`);
    console.log(`[Interactive Docs] Available at http://localhost:${PORT}/docs`);
  });
}

startServer().catch(err => {
  console.error('Fatal initialization error:', err);
  process.exit(1);
});
