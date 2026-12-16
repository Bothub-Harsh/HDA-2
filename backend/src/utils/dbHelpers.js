/**
 * Safe, race-resilient findOrCreate without PostgreSQL PL/pgSQL temp functions.
 */
async function findOrCreateRecord(Model, where, defaults = {}, options = {}) {
  const existing = await Model.findOne({ where, ...options });
  if (existing) {
    return [existing, false];
  }

  try {
    const created = await Model.create({ ...where, ...defaults }, options);
    return [created, true];
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      const winner = await Model.findOne({ where, ...options });
      if (winner) return [winner, false];
    }
    throw err;
  }
}

module.exports = { findOrCreateRecord };
