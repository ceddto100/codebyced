const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'No token provided' });
    }

    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
};

// For public GET routes: a visitor without a token goes through as a visitor, an
// admin gets req.admin. A bad or expired token is a 401, as everywhere else.
const optionalAuth = (req, res, next) => {
  res.vary('Authorization');
  if (!req.headers.authorization) return next();
  res.set('Cache-Control', 'private, no-store');
  return auth(req, res, next);
};

module.exports = auth;
module.exports.optionalAuth = optionalAuth;
