const express = require('express');
const router = express.Router();
const { ingestSensorData, getSensorHistory, getAlerts, resolveAlert } = require('../controllers/sensorController');
const { protect } = require('../middleware/authMiddleware');

// Public endpoint for IoT sensor post payloads
router.post('/data', ingestSensorData);

// Protected endpoints for farmers to query metrics and handle alerts
router.get('/history/:cropId', protect, getSensorHistory);
router.get('/alerts', protect, getAlerts);
router.put('/alerts/:id/resolve', protect, resolveAlert);

module.exports = router;
