const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: false },
  uuid: { type: String, required: true, unique: true, index: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String, required: true },
  scopes: { type: [String], default: ['customer'] },
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model('User', UserSchema);
