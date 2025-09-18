import users from '../models/user.js';
import jwt from 'jsonwebtoken';
const SECRET = 'supersecret';

export function findUserByEmail(email) {
  return users.find(u => u.email === email);
}

export function registerUser(name, email, password) {
  if (findUserByEmail(email)) return null;
  const newUser = { id: users.length + 1, name, email, password };
  users.push(newUser);
  return { name: newUser.name, email: newUser.email };
}

export function authenticate(email, password) {
  const user = findUserByEmail(email);
  if (user && user.password === password) {
    const token = jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: '1h' });
    return { token };
  }
  return null;
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}


