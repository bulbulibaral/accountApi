const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('../lib/jwt');
const { randomUUID } = require('crypto');

const User = require('../models/User');
const sessionStore = require('../lib/sessionStore');

const router = express.Router();

// PUBLIC ROUTES

// REGISTER
const registerUser = async (req, res) => {
  try {
    const { email, password, username } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password required' });
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({ error: 'email already registered' });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      uuid: randomUUID(),
      email,
      password: hashed,
      username,
    });

    res.status(201).json({
      user: {
        uuid: user.uuid,
        email: user.email,
        username: user.username,
      },
    });
  } catch (err) {
    console.error('POST /users/register:', err);
    res.status(500).json({ error: 'internal error' });
  }
};

// LOGIN
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password required' });
    }

    const user = await User.findOne({ email }).lean();
    if (!user) {
      return res.status(401).json({ error: 'invalid credentials' });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({ error: 'invalid credentials' });
    }

    const sessionId = sessionStore.createSession({
      userId: user.uuid,
      email: user.email,
    });

  // include scopes from DB if present; fallback to default handled by jwt lib
  const scopes = (user && user.scopes) ? user.scopes : undefined;

  // pass trusted scopes as the second argument (do not rely on values inside payload)
  const accessToken = jwt.signAccessToken({ sub: user.uuid, email: user.email }, scopes);
  const refreshToken = jwt.signRefreshToken({ sub: user.uuid, email: user.email }, scopes);

    sessionStore.attachRefreshToken(sessionId, refreshToken);

    res.json({
      accessToken,
      refreshToken,
      user: {
        uuid: user.uuid,
        email: user.email,
        username: user.username,
      },
    });
  } catch (err) {
    console.error('POST /users/login:', err);
    res.status(500).json({ error: 'internal error' });
  }
};

// REFRESH TOKEN
const getRefreshToken = async (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken required' });
  }

  let payload;
  try {
    payload = jwt.verifyToken(refreshToken);
  } catch {
    return res.status(401).json({ error: 'invalid refresh token' });
  }

  const session = sessionStore.getSessionByRefreshToken(refreshToken);
  if (!session) {
    return res.status(401).json({ error: 'refresh token not recognized' });
  }

  // try to fetch latest scopes from DB so updated permissions are applied
  let user;
  try {
    user = await User.findOne({ uuid: payload.sub }).lean();
  } catch (err) {
    console.error('Error loading user for refresh token:', err);
  }

  const scopes = (user && user.scopes) ? user.scopes : (Array.isArray(payload.scope) ? payload.scope : ['customer']);

  const newAccessToken = jwt.signAccessToken({ sub: payload.sub, email: payload.email }, scopes);

  const newRefreshToken = jwt.signRefreshToken({ sub: payload.sub, email: payload.email }, scopes);

  const sid = sessionStore.getSessionIdByRefreshToken(refreshToken);
  if (sid) {
    sessionStore.destroySessionByRefreshToken(refreshToken);
    sessionStore.attachRefreshToken(sid, newRefreshToken);
  }

  res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
};

function requireAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'missing token' });
  }

  try {
    req.user = jwt.verifyToken(auth.slice(7));
    next();
  } catch {
    res.status(401).json({ error: 'invalid or expired token' });
  }
}

router.use(requireAuth);


// PROTECTED ROUTES

// LIST USERS (NO PASSWORDS, NO IDS)
const getAllUsers = async (req, res) => {
  const users = await User.find()
    .select('uuid email username')
    .lean();

  res.json({ count: users.length, users });
};

const getUserByUuid = async (req, res) => {
  if (!req.user || req.user.sub !== req.params.uuid) {
    return res.status(403).json({ error: 'invalid access' });
  }

  const user = await User.findOne({ uuid: req.params.uuid })
    .select('uuid email username')
    .lean();

  if (!user) {
    return res.status(404).json({ error: 'user not found' });
  }

  res.json({ user });
};

// LOGOUT
const logoutUser = (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken required' });
  }

  const session = sessionStore.getSessionByRefreshToken(refreshToken);
  if (!session || session.userId !== req.user.sub) {
    return res.status(403).json({ error: 'forbidden' });
  }

  sessionStore.destroySessionByRefreshToken(refreshToken);
  res.json({ ok: true });
};

module.exports = {
  registerUser,
  loginUser,
  getUserByUuid,
  getAllUsers,
  logoutUser,
  getRefreshToken
};
