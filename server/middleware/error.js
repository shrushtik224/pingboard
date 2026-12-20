module.exports = (err, req, res, next) => {
  if (err.name === 'ZodError')
    return res.status(400).json({ message: err.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') });
  if (err.status === 400) return res.status(400).json({ message: err.message });
  if (err.name === 'ValidationError')
    return res.status(400).json({ message: Object.values(err.errors).map(e => e.message).join(', ') });
  if (err.name === 'CastError')
    return res.status(400).json({ message: 'Invalid ID' });
  if (err.code === 11000)
    return res.status(409).json({ message: 'Email already registered' });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
};