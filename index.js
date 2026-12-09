import 'dotenv/config';
import { pathToFileURL } from 'url';
import app from './src/app.js';

const PORT = parseInt(process.env.PORT || '5000', 10);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_URL = String(
  process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`
).replace(/\/+$/, '');

// Start server only when executed directly (not when imported in tests)
const isDirectExecution = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  app.listen(PORT, HOST, () => {
    console.log(`🚀 Alumni Web & API server listening on ${HOST}:${PORT} (${PUBLIC_URL})`);
    console.log(`👥 Users (MVC View): ${PUBLIC_URL}/users`);
    console.log(`📢 Announcements (MVC View): ${PUBLIC_URL}/announcements`);
    console.log(`💼 Jobs (MVC View): ${PUBLIC_URL}/jobs`);
    console.log(`📅 Events (MVC View): ${PUBLIC_URL}/events`);
    console.log(`🏥 Health check: ${PUBLIC_URL}/api/health`);
    console.log(`📚 Swagger docs: ${PUBLIC_URL}/api/swagger`);
  });
}

export default app;
