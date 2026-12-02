import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Fetch organization dashboard statistics (Frame 9/K.37)
router.get('/stats/:orgId', authenticateToken, (req, res) => {
  try {
    const orgId = parseInt(req.params.orgId);
    
    // Auth validation check: Staff/Admin must match orgId
    if (req.user.role !== 'super_admin' && req.user.organization_id !== orgId) {
      return res.status(403).json({ message: 'Forbidden. You do not belong to this organization.' });
    }

    const itemsTable = db.table('items');
    const matchesTable = db.table('matches');
    const claimsTable = db.table('claims');

    const lostReports = itemsTable.find({ organization_id: orgId, type: 'lost' });
    const foundReports = itemsTable.find({ organization_id: orgId, type: 'found' });
    
    // Count potential matches for this organization
    const foundItemIds = foundReports.map(item => item.id);
    const potentialMatches = matchesTable.getAll().filter(match => 
      foundItemIds.includes(match.found_item_id) && match.status === 'potential'
    ).length;

    // Count pending claims
    const pendingClaims = claimsTable.getAll().filter(claim => {
      const match = matchesTable.findOne({ id: claim.match_id });
      if (!match) return false;
      const foundItem = itemsTable.findOne({ id: match.found_item_id });
      return foundItem && foundItem.organization_id === orgId && claim.status === 'submitted';
    }).length;

    // Count returned items
    const returnedItems = itemsTable.find({ organization_id: orgId, status: 'returned' }).length;

    // Calculate recovery rate
    const totalLost = lostReports.length;
    const recoveryRate = totalLost > 0 ? Math.round((returnedItems / totalLost) * 100) : 0;

    res.json({
      lost_count: totalLost,
      found_count: foundReports.length,
      potential_matches_count: potentialMatches,
      pending_claims_count: pendingClaims,
      returned_count: returnedItems,
      recovery_rate: recoveryRate
    });
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving dashboard stats.', error: err.message });
  }
});

// List staff accounts for an organization
router.get('/staff/:orgId', authenticateToken, requireRole(['org_admin', 'super_admin']), (req, res) => {
  try {
    const orgId = parseInt(req.params.orgId);
    
    if (req.user.role !== 'super_admin' && req.user.organization_id !== orgId) {
      return res.status(403).json({ message: 'Forbidden. Access denied.' });
    }

    const staff = db.table('users').find({ organization_id: orgId, role: 'staff' });
    
    res.json(staff.map(s => ({
      id: s.id,
      name: s.name,
      email: s.email,
      phone: s.phone,
      created_at: s.created_at
    })));
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving staff list.', error: err.message });
  }
});

// Create new staff account
router.post('/staff', authenticateToken, requireRole(['org_admin', 'super_admin']), (req, res) => {
  try {
    const { name, email, phone, password, organization_id } = req.body;

    if (!name || !email || !phone || !password || !organization_id) {
      return res.status(400).json({ message: 'Missing staff profile information.' });
    }

    const orgId = parseInt(organization_id);

    if (req.user.role !== 'super_admin' && req.user.organization_id !== orgId) {
      return res.status(403).json({ message: 'Forbidden. You can only create staff for your own organization.' });
    }

    const usersTable = db.table('users');
    const existing = usersTable.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'User with this email already exists.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const newStaff = usersTable.insert({
      name,
      email,
      phone,
      password_hash: passwordHash,
      role: 'staff',
      organization_id: orgId
    });

    res.status(201).json({
      id: newStaff.id,
      name: newStaff.name,
      email: newStaff.email,
      phone: newStaff.phone,
      role: newStaff.role
    });
  } catch (err) {
    res.status(500).json({ message: 'Error creating staff member.', error: err.message });
  }
});

// Location hotspots analysis (Frame I.32)
router.get('/hotspots/:orgId', authenticateToken, (req, res) => {
  try {
    const orgId = parseInt(req.params.orgId);
    
    if (req.user.role !== 'super_admin' && req.user.organization_id !== orgId) {
      return res.status(403).json({ message: 'Forbidden. Access denied.' });
    }

    const items = db.table('items').find({ organization_id: orgId });
    const locationCounts = {};

    items.forEach(item => {
      // Clean up location names slightly for aggregation
      const loc = item.location_name.split(',')[0].trim();
      locationCounts[loc] = (locationCounts[loc] || 0) + 1;
    });

    // Format output as array sorted by weight
    const hotspots = Object.keys(locationCounts).map(loc => {
      let severity = 'low';
      if (locationCounts[loc] >= 5) severity = 'high';
      else if (locationCounts[loc] >= 2) severity = 'medium';
      
      return {
        location: loc,
        count: locationCounts[loc],
        severity
      };
    }).sort((a, b) => b.count - a.count);

    res.json(hotspots);
  } catch (err) {
    res.status(500).json({ message: 'Error aggregating hotspots.', error: err.message });
  }
});

// User Notifications endpoints
router.get('/notifications', authenticateToken, (req, res) => {
  try {
    const notifs = db.table('notifications').find({ user_id: req.user.id })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json(notifs);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching notifications.', error: err.message });
  }
});

// Mark notification as read
router.put('/notifications/:id/read', authenticateToken, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const notifsTable = db.table('notifications');
    const notif = notifsTable.findOne({ id });

    if (!notif) return res.status(404).json({ message: 'Notification not found.' });
    if (notif.user_id !== req.user.id) return res.status(403).json({ message: 'Forbidden.' });

    const updated = notifsTable.update({ id }, { is_read: 1 });
    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ message: 'Error updating notification status.', error: err.message });
  }
});

// Register a new organization
router.post('/', authenticateToken, requireRole(['super_admin']), (req, res) => {
  try {
    const { name, type, address } = req.body;
    if (!name || !type || !address) {
      return res.status(400).json({ message: 'Organization name, type, and address are required.' });
    }
    const orgsTable = db.table('organizations');
    const newOrg = orgsTable.insert({ name, type, address });
    res.status(201).json(newOrg);
  } catch (err) {
    res.status(500).json({ message: 'Error registering organization.', error: err.message });
  }
});

export default router;
