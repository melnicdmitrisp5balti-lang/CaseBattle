const jwt = require('jsonwebtoken');

const JWT_SECRET = 'casebattle_secret_2024';

module.exports = function(req, res, next) {
  const token = req.header('x-auth-token') || (req.header('Authorization') || '').replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ success: false, message: 'Нет токена авторизации' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ success: false, message: 'Недействительный токен' });
  }
};
