const mongoose = require('mongoose');
module.exports = mongoose.model('Incident', new mongoose.Schema({
  monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true, index: true },
  startedAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date, default: null },
  cause: String,
}));