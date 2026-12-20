const mongoose = require('mongoose');
const s = new mongoose.Schema({
  monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
  status: { type: String, enum: ['up', 'down'], required: true },
  statusCode: Number,
  responseTime: Number,
  error: String,
  checkedAt: { type: Date, default: Date.now },
});
s.index({ monitor: 1, checkedAt: -1 });
s.index({ checkedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });
module.exports = mongoose.model('CheckResult', s);