const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  // Debug: Log whether the Authorization header is present (DO NOT LOG TOKENS)
  console.debug('[auth] Authorization header present:', !!authHeader);

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token tidak ditemukan atau tidak valid' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; 
    console.debug('[auth] Authenticated user id:', decoded?.id);
    next();
  } catch (err) {
    console.error('Token invalid:', err);
    res.status(401).json({ message: 'Token tidak valid atau sudah kedaluwarsa' });
  }
};

module.exports = authMiddleware;
