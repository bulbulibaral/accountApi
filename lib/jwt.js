const jwt = require('jsonwebtoken');

function signAccessToken(payload, scopes) {
  const tokenPayload = Object.assign({}, payload);
  tokenPayload.scope = Array.isArray(scopes) ? scopes : ['customer'];
  return jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRY });
}

function signRefreshToken(payload, scopes) {
  const tokenPayload = Object.assign({}, payload);
  tokenPayload.scope = Array.isArray(scopes) ? scopes : ['customer'];
  return jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRY });
}

function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { signAccessToken, signRefreshToken, verifyToken };