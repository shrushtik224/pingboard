const mongoose = require('mongoose');
const monitorSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  url: { type: String, required: true },
  method: { type: String, enum: ['GET', 'HEAD'], default: 'GET' },
  expectedStatus: { type: Number, default: 200 },
  intervalMin: { type: Number, enum: [1, 5, 10], default: 5 },
  isActive: { type: Boolean, default: true },
  lastStatus: { type: String, enum: ['up', 'down', 'unknown'], default: 'unknown' },
  lastCheckedAt: Date,
  lastResponseTime: Number,
}, { timestamps: true });
module.exports = mongoose.model('Monitor', monitorSchema);


