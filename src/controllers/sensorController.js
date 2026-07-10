const SensorData = require('../models/SensorData');
const Crop = require('../models/Crop');
const Alert = require('../models/Alert');

// @desc    Ingest IoT sensor telemetry and evaluate alerts
// @route   POST /api/sensors/data
// @access  Public (Simulating IoT sensor device)
exports.ingestSensorData = async (req, res) => {
  try {
    const { cropId, temperature, humidity, soilMoisture, ph } = req.body;

    if (!cropId || temperature === undefined || humidity === undefined || soilMoisture === undefined || ph === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide all sensor readings and cropId' });
    }

    const crop = await Crop.findById(cropId);
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop configuration not found' });
    }

    // Save historical log
    const sensorReading = await SensorData.create({
      crop: cropId,
      temperature,
      humidity,
      soilMoisture,
      ph
    });

    const thresholds = crop.thresholds;
    const io = req.app.get('io');
    const farmerIdStr = crop.user.toString();

    // Parameters to analyze
    const parameters = [
      { key: 'temperature', value: temperature, min: thresholds.tempMin, max: thresholds.tempMax, label: 'Temperature' },
      { key: 'humidity', value: humidity, min: thresholds.humidityMin, max: thresholds.humidityMax, label: 'Humidity' },
      { key: 'soilMoisture', value: soilMoisture, min: thresholds.soilMoistureMin, max: thresholds.soilMoistureMax, label: 'Soil Moisture' },
      { key: 'ph', value: ph, min: thresholds.phMin, max: thresholds.phMax, label: 'pH' }
    ];

    const newAlerts = [];
    const resolvedAlertIds = [];

    for (const param of parameters) {
      const isLow = param.value < param.min;
      const isHigh = param.value > param.max;

      if (isLow || isHigh) {
        // Check if there is already an active alert for this crop and parameter
        const activeAlert = await Alert.findOne({
          crop: cropId,
          parameter: param.key,
          status: 'Active'
        });

        if (!activeAlert) {
          // Create new alert
          const alertMsg = isLow 
            ? `${param.label} drop detected! Current: ${param.value}, Minimum limit is ${param.min}` 
            : `${param.label} spike detected! Current: ${param.value}, Maximum limit is ${param.max}`;

          const createdAlert = await Alert.create({
            user: crop.user,
            crop: cropId,
            parameter: param.key,
            value: param.value,
            thresholdMin: param.min,
            thresholdMax: param.max,
            message: alertMsg,
            status: 'Active'
          });

          newAlerts.push(createdAlert);
        }
      } else {
        // Value is within bounds. Auto-resolve any existing active alert for this parameter
        const activeAlert = await Alert.findOne({
          crop: cropId,
          parameter: param.key,
          status: 'Active'
        });

        if (activeAlert) {
          activeAlert.status = 'Resolved';
          await activeAlert.save();
          resolvedAlertIds.push(activeAlert._id);
        }
      }
    }

    // Emit live update payload to user room
    if (io) {
      // Send fresh sensor reading
      io.to(farmerIdStr).emit('sensor-update', {
        cropId,
        cropName: crop.name,
        reading: sensorReading
      });

      // Send new alerts triggered
      newAlerts.forEach(alert => {
        io.to(farmerIdStr).emit('new-alert', alert);
      });

      // Send status of auto-resolved alerts
      if (resolvedAlertIds.length > 0) {
        io.to(farmerIdStr).emit('alerts-resolved', {
          cropId,
          resolvedIds: resolvedAlertIds
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Sensor data ingested successfully',
      data: sensorReading,
      alertsTriggeredCount: newAlerts.length,
      alertsResolvedCount: resolvedAlertIds.length
    });

  } catch (error) {
    console.error('Sensor Ingestion Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get historical sensor metrics for a crop
// @route   GET /api/sensors/history/:cropId
// @access  Private
exports.getSensorHistory = async (req, res) => {
  try {
    const crop = await Crop.findOne({ _id: req.params.cropId, user: req.user.id });
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found or unauthorized' });
    }

    // Get last 50 readings
    const history = await SensorData.find({ crop: req.params.cropId })
      .sort({ timestamp: -1 })
      .limit(50);

    res.json({
      success: true,
      data: history.reverse() // Sort chronologically for frontend charting
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all alerts for the farmer
// @route   GET /api/sensors/alerts
// @access  Private
exports.getAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find({ user: req.user.id })
      .populate('crop', 'name')
      .sort({ timestamp: -1 });

    res.json({
      success: true,
      data: alerts
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Manually resolve an active alert
// @route   PUT /api/sensors/alerts/:id/resolve
// @access  Private
exports.resolveAlert = async (req, res) => {
  try {
    const alert = await Alert.findOne({ _id: req.params.id, user: req.user.id });
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    alert.status = 'Resolved';
    await alert.save();

    res.json({
      success: true,
      message: 'Alert marked as resolved',
      data: alert
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
