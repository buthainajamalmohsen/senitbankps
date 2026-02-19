const express = require('express');
const cors = require('cors');
const { port } = require('./config');
const apiRoutes = require('./routes/api');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/', apiRoutes);

// Root route
app.get('/', (req, res) => {
    res.send('SenitBankPS Intelligence Engine Backend is running');
});

// Start Server
app.listen(port, () => {
    console.log(`
  🚀 Server is running on port ${port}
  🔗 API endpoints: http://localhost:${port}/api
  🛠️  Health check: http://localhost:${port}/health
  `);
});
