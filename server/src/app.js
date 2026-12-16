const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const routes = require('./routes');
const { UPLOAD_DIR } = require('./middleware/upload');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const createApp = () => {
	const app = express();
	app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
	// The configured web origins, plus this server's own origin (the single-service demo
	// deployment serves the web app itself, so its origin is not known ahead of time)
	app.use(
		cors((req, cb) => {
			const origin = req.header('Origin');
			const host = req.header('Host');
			const ok = !origin || env.clientOrigins.includes(origin) || origin === `http://${host}` || origin === `https://${host}`;
			cb(null, { origin: ok, credentials: true });
		})
	);
	app.use(express.json({ limit: '100kb' }));
	// Uploaded files: never let a browser guess a type and run it
	app.use('/uploads', express.static(UPLOAD_DIR, { setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff') }));
	app.use('/api', routes);
	// Production single-service deployment: serve the built web app (client/dist) from this
	// same server, so the API, sockets and pages share one origin. Absent in development,
	// where Vite serves the client and proxies here.
	const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
	if (fs.existsSync(path.join(clientDist, 'index.html'))) {
		app.use(express.static(clientDist));
		app.get('*', (req, res, next) => (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') ? next() : res.sendFile(path.join(clientDist, 'index.html'))));
	}
	app.use(notFound);
	app.use(errorHandler);
	return app;
};

module.exports = createApp;
