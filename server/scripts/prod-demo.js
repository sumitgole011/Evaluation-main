// Single-service demo deployment (e.g. Render free tier): an in-memory MongoDB, seeded with
// the demo people, serving the API, sockets and the built web app from one origin.
// Data resets whenever the service restarts; use a real MongoDB (MONGO_URI) to keep it.
//   npm run build && npm start
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { MongoMemoryServer } = require('mongodb-memory-server');

(async () => {
	// Demo only: a fresh secret per boot is fine because the data (and its tokens) reset too.
	// Set JWT_SECRET in the environment for anything real.
	process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
	if (!process.env.MONGO_URI) {
		const mongod = await MongoMemoryServer.create();
		process.env.MONGO_URI = mongod.getUri('vedaz-chat');
		execFileSync(process.execPath, [path.join(__dirname, 'seed.js')], { stdio: 'inherit', env: process.env });
	}
	require('../src/index.js');
})().catch((err) => {
	console.error('[prod-demo] failed to start:', err);
	process.exit(1);
});
