const { NewsletterSubscriber } = require('../models');
const { findOrCreateRecord } = require('../utils/dbHelpers');
const { sendSuccess } = require('../utils/errors');

async function subscribe(req, res, next) {
  try {
    const email = req.body.email.trim().toLowerCase();
    const [sub, created] = await findOrCreateRecord(
      NewsletterSubscriber,
      { email },
      { isActive: true }
    );
    if (!created && !sub.isActive) {
      sub.isActive = true;
      await sub.save();
    }
    return sendSuccess(res, {
      statusCode: created ? 201 : 200,
      message: created
        ? 'Welcome to KOVA Dispatch! You are subscribed.'
        : 'You are already subscribed to our dispatch.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { subscribe };
