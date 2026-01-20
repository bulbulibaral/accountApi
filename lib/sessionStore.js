const { randomUUID } = require('crypto');

// In-memory session store. Simple Map: sessionId -> { userId, email, socketId }
// NOTE: For production use a persistent store (Redis, database, etc.)
const sessions = new Map();
// Map refreshToken -> sessionId for quick lookup
const refreshIndex = new Map();

function createSession({ userId, email }) {
  const sessionId = randomUUID();
  sessions.set(sessionId, { userId, email, socketId: null, refreshToken: null, createdAt: Date.now() });
  return sessionId;
}

function getSession(sessionId) {
  return sessions.get(sessionId);
}

function attachSocket(sessionId, socketId) {
  const s = sessions.get(sessionId);
  if (!s) return false;
  s.socketId = socketId;
  s.updatedAt = Date.now();
  sessions.set(sessionId, s);
  return true;
}

function attachRefreshToken(sessionId, refreshToken) {
  const s = sessions.get(sessionId);
  if (!s) return false;
  s.refreshToken = refreshToken;
  s.updatedAt = Date.now();
  sessions.set(sessionId, s);
  refreshIndex.set(refreshToken, sessionId);
  return true;
}

function getSessionByRefreshToken(refreshToken) {
  const sid = refreshIndex.get(refreshToken);
  if (!sid) return undefined;
  return sessions.get(sid);
}

function getSessionIdByRefreshToken(refreshToken) {
  return refreshIndex.get(refreshToken);
}

function destroySessionByRefreshToken(refreshToken) {
  const sid = refreshIndex.get(refreshToken);
  if (!sid) return false;
  refreshIndex.delete(refreshToken);
  return sessions.delete(sid);
}

function detachSocketBySocketId(socketId) {
  for (const [sid, val] of sessions.entries()) {
    if (val.socketId === socketId) {
      val.socketId = null;
      val.updatedAt = Date.now();
      sessions.set(sid, val);
      return sid;
    }
  }
  return null;
}

function destroySession(sessionId) {
  const s = sessions.get(sessionId);
  if (s && s.refreshToken) refreshIndex.delete(s.refreshToken);
  return sessions.delete(sessionId);
}

function listSessions() {
  return Array.from(sessions.entries()).map(([id, data]) => ({ id, ...data }));
}

module.exports = { createSession, getSession, attachSocket, detachSocketBySocketId, destroySession, listSessions, attachRefreshToken, getSessionByRefreshToken, destroySessionByRefreshToken, getSessionIdByRefreshToken };
