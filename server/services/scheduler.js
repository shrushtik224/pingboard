const cron = require('node-cron');
const Monitor = require('../models/Monitor');
const { runCheck } = require('./checker');

let running = false;
function startScheduler() {
  cron.schedule('* * * * *', async () => {
    if (running) return;
    running = true;
    try {
      const now = Date.now();
      const monitors = await Monitor.find({ isActive: true });
      const due = monitors.filter(m =>
        !m.lastCheckedAt || now - m.lastCheckedAt.getTime() >= m.intervalMin * 60000 - 5000);
      await Promise.allSettled(due.map(runCheck));
    } finally { running = false; }
  });
}
module.exports = { startScheduler };