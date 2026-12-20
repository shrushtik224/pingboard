const router = require('express').Router();
const { z } = require('zod');
const auth = require('../middleware/auth');
const Monitor = require('../models/Monitor');
const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const { assertSafeUrl } = require('../services/ssrf');
const { runCheck } = require('../services/checker');

const schema = z.object({
  name: z.string().min(1).max(60),
  url: z.string().url(),
  method: z.enum(['GET', 'HEAD']).default('GET'),
  expectedStatus: z.number().int().min(100).max(599).default(200),
  intervalMin: z.union([z.literal(1), z.literal(5), z.literal(10)]).default(5),
});

router.use(auth);

const findOwned = (req) => Monitor.findOne({ _id: req.params.id, user: req.userId });

router.get('/', async (req, res, next) => {
  try { res.json(await Monitor.find({ user: req.userId }).sort('-createdAt')); } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = schema.parse(req.body);
    await assertSafeUrl(data.url).catch(e => { e.status = 400; throw e; });
    const monitor = await Monitor.create({ ...data, user: req.userId });
    runCheck(monitor).catch(console.error);
    res.status(201).json(monitor);
  } catch (e) { next(e); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = schema.partial().parse(req.body);
    if (data.url) await assertSafeUrl(data.url).catch(e => { e.status = 400; throw e; });
    const m = await Monitor.findOneAndUpdate({ _id: req.params.id, user: req.userId }, data, { new: true });
    if (!m) return res.status(404).json({ message: 'Monitor not found' });
    res.json(m);
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const m = await Monitor.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!m) return res.status(404).json({ message: 'Monitor not found' });
    await Promise.all([CheckResult.deleteMany({ monitor: m._id }), Incident.deleteMany({ monitor: m._id })]);
    res.json({ message: 'Deleted' });
  } catch (e) { next(e); }
});

router.post('/:id/check', async (req, res, next) => {
  try {
    const m = await findOwned(req);
    if (!m) return res.status(404).json({ message: 'Monitor not found' });
    res.json(await runCheck(m));
  } catch (e) { next(e); }
});

router.get('/:id/stats', async (req, res, next) => {
  try {
    const m = await findOwned(req);
    if (!m) return res.status(404).json({ message: 'Monitor not found' });
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    const [agg] = await CheckResult.aggregate([
      { $match: { monitor: m._id, checkedAt: { $gte: since } } },
      { $group: { _id: null, total: { $sum: 1 },
          up: { $sum: { $cond: [{ $eq: ['$status', 'up'] }, 1, 0] } },
          avgResponse: { $avg: '$responseTime' } } },
    ]);
    const history = await CheckResult.find({ monitor: m._id, checkedAt: { $gte: since } })
      .sort('checkedAt').select('status responseTime checkedAt -_id').limit(500);
    const incidents = await Incident.find({ monitor: m._id }).sort('-startedAt').limit(20);
    res.json({
      uptime24h: agg ? +((agg.up / agg.total) * 100).toFixed(2) : null,
      avgResponse: agg ? Math.round(agg.avgResponse) : null,
      history, incidents,
    });
  } catch (e) { next(e); }
});

module.exports = router;