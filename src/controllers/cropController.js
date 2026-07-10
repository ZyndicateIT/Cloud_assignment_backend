const Crop = require('../models/Crop');
const SensorData = require('../models/SensorData');
const Alert = require('../models/Alert');

// @desc    Get all crops of the authenticated farmer
// @route   GET /api/crops
// @access  Private
exports.getCrops = async (req, res) => {
  try {
    const crops = await Crop.find({ user: req.user.id });
    res.json({
      success: true,
      count: crops.length,
      data: crops
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single crop by ID
// @route   GET /api/crops/:id
// @access  Private
exports.getCropById = async (req, res) => {
  try {
    const crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }
    res.json({
      success: true,
      data: crop
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new crop configuration
// @route   POST /api/crops
// @access  Private
exports.createCrop = async (req, res) => {
  try {
    const { name, variety, status, plantedDate, thresholds } = req.body;

    const crop = await Crop.create({
      user: req.user.id,
      name,
      variety,
      status,
      plantedDate,
      thresholds
    });

    res.status(201).json({
      success: true,
      data: crop
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update crop configuration or thresholds
// @route   PUT /api/crops/:id
// @access  Private
exports.updateCrop = async (req, res) => {
  try {
    let crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }

    crop = await Crop.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.json({
      success: true,
      data: crop
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a crop configuration and its logs
// @route   DELETE /api/crops/:id
// @access  Private
exports.deleteCrop = async (req, res) => {
  try {
    const crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }

    // Delete associated data
    await SensorData.deleteMany({ crop: req.params.id });
    await Alert.deleteMany({ crop: req.params.id });
    await Crop.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Crop and related logs deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
