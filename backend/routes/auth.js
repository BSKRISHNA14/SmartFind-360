import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { JWT_SECRET, authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Fetch all registered organizations (for dropdowns)
router.get('/organizations', (req, res) => {
  try {
    const orgs = db.table('organizations').getAll();
    res.json(orgs);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving organizations.', error: err.message });
  }
});

// User Registration
router.post('/register', (req, res) => {
  try {
    const { name, email, phone, password, role, organization_id } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Please provide name, email, phone, and password.' });
    }

    const usersTable = db.table('users');
    
    // Check if user already exists
    const existingUser = usersTable.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists.' });
    }

    // Set defaults
    const userRole = role || 'user';
    const orgId = organization_id ? parseInt(organization_id) : null;

    // Hash password
    const password_hash = bcrypt.hashSync(password, 10);

    const newUser = usersTable.insert({
      name,
      email,
      phone,
      password_hash,
      role: userRole,
      organization_id: orgId
    });

    // Create JWT
    const token = jwt.sign(
      { id: newUser.id, name: newUser.name, email: newUser.email, phone: newUser.phone, role: newUser.role, organization_id: newUser.organization_id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
        organization_id: newUser.organization_id
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed.', error: err.message });
  }
});

// User Login
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password.' });
    }

    const user = db.table('users').findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isValidPassword = bcrypt.compareSync(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Create JWT
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, organization_id: user.organization_id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        organization_id: user.organization_id
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed.', error: err.message });
  }
});

// Get current profile
router.get('/me', authenticateToken, (req, res) => {
  try {
    const user = db.table('users').findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      organization_id: user.organization_id
    });
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving user data.', error: err.message });
  }
});

export default router;
