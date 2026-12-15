const jsondb = require('../services/jsondb');
const env = require('./env');
const path = require('path');

async function connectDB(dir) {
  await jsondb.connectDB(dir || process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
  if (!env.isTest) console.log(`✅ JSON database ready at ${process.env.DATA_DIR || path.join(__dirname, '..', 'data')}`);
}

async function disconnectDB() {
  await jsondb.disconnectDB();
}

module.exports = { connectDB, disconnectDB };
