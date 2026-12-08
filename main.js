const path = require('path');

process.env.SWAK_ROOT_DIR = __dirname;
require(path.join(__dirname, 'application', 'server.js'));