const axios = require('axios');
const Monitor = require('../models/Monitor');
const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const { assertSafeUrl } = require('./ssrf');

async function runCheck(monitor) {
  const start = Date.now();
  let result;
  try {
    await assertSafeUrl(monitor.url);
    const res = await axios({
      url: monitor.url, method: monitor.method, timeout: 10000,
      maxRedirects: 0, validateStatus: () => true,
    });
    const ok = res.status === monitor.expectedStatus;
    result = {
      status: ok ? 'up' : 'down', statusCode: res.status, responseTime: Date.now() - start,
      error: ok ? null : `Expected ${monitor.expectedStatus}, got ${res.status}`,
    };
  } catch (e) {
    result = { status: 'down', statusCode: null, responseTime: Date.now() - start, error: e.message };
  }

  await CheckResult.create({ monitor: monitor._id, ...result });

  if (result.status === 'down' && monitor.lastStatus !== 'down')
    await Incident.create({ monitor: monitor._id, cause: result.error });
  if (result.status === 'up' && monitor.lastStatus === 'down')
    await Incident.findOneAndUpdate({ monitor: monitor._id, resolvedAt: null }, { resolvedAt: new Date() });

  await Monitor.findByIdAndUpdate(monitor._id, {
    lastStatus: result.status, lastCheckedAt: new Date(), lastResponseTime: result.responseTime,
  });
  return result;
}
module.exports = { runCheck };