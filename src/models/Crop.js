const mongoose = require('mongoose');

const cropSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Please add a crop name']
  },
  variety: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['Growing', 'Harvested', 'Planning'],
    default: 'Growing'
  },
  plantedDate: {
    type: Date,
    default: Date.now
  },
  thresholds: {
    tempMin: { type: Number, default: 15 },
    tempMax: { type: Number, default: 35 },
    humidityMin: { type: Number, default: 40 },
    humidityMax: { type: Number, default: 85 },
    soilMoistureMin: { type: Number, default: 30 },
    soilMoistureMax: { type: Number, default: 80 },
    phMin: { type: Number, default: 5.5 },
    phMax: { type: Number, default: 7.5 }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Crop', cropSchema);
