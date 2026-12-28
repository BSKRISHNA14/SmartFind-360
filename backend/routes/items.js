import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import db from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import { runMatchingForItem } from '../utils/matching.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '..', 'uploads', 'items');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// Create lost or found item report (Supports optional file upload)
router.post('/', authenticateToken, upload.array('image', 5), (req, res) => {
  try {
    const {
      type,
      category,
      name,
      brand,
      color,
      description,
      identifying_features,
      location_name,
      latitude,
      longitude,
      lost_found_date,
      lost_found_time,
      organization_id
    } = req.body;

    if (!type || !category || !name || !description || !identifying_features || !identifying_features.trim() || !location_name || !latitude || !longitude || !lost_found_date || !lost_found_time) {
      return res.status(400).json({ message: 'Missing required report fields (including description and verification clues).' });
    }

    const descWords = description.trim() ? description.trim().split(/\s+/).length : 0;
    if (descWords < 10 || descWords > 50) {
      return res.status(400).json({ message: 'Description must be between 10 and 50 words.' });
    }

    const itemsTable = db.table('items');
    const historyTable = db.table('item_history');

    // Create relative path for uploaded images if exist
    let image_path = null;
    if (req.files && req.files.length > 0) {
      image_path = req.files.map(file => 'uploads/items/' + file.filename).join(',');
    }

    const newItem = itemsTable.insert({
      reporter_id: req.user.id,
      organization_id: organization_id ? parseInt(organization_id) : null,
      type,
      category,
      name,
      brand: brand || '',
      color: color || '',
      description: description || '',
      identifying_features: identifying_features || '',
      location_name,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      lost_found_date,
      lost_found_time,
      image_path,
      status: 'reported'
    });

    // Write audit history log
    historyTable.insert({
      item_id: newItem.id,
      changed_by: req.user.id,
      old_status: 'none',
      new_status: 'reported',
      remarks: `Initial ${type} report filed for "${name}".`
    });

    // Update status to matching as we search
    itemsTable.update({ id: newItem.id }, { status: 'matching' });
    historyTable.insert({
      item_id: newItem.id,
      changed_by: req.user.id,
      old_status: 'reported',
      new_status: 'matching',
      remarks: 'Automated matching engine trigger initialized.'
    });

    // Run matching triggers asynchronously
    setTimeout(() => {
      runMatchingForItem(newItem);
    }, 100);

    res.status(201).json(newItem);
  } catch (err) {
    res.status(500).json({ message: 'Error submitting report.', error: err.message });
  }
});

// Search & filter items
router.get('/', authenticateToken, (req, res) => {
  try {
    const { type, category, organization_id, status, keyword } = req.query;
    
    let query = {};
    if (type) query.type = type;
    if (category) query.category = category;
    if (organization_id) query.organization_id = parseInt(organization_id);
    if (status) query.status = status;

    let items = db.table('items').find(query);

    // Keyword text search filter (avoid probing hidden identifying_features on other users' found items)
    if (keyword) {
      const searchStr = keyword.toLowerCase();
      items = items.filter(item => {
        const canSearchFeatures = item.type !== 'found' || item.reporter_id === req.user.id;
        return (
          item.name.toLowerCase().includes(searchStr) || 
          item.description.toLowerCase().includes(searchStr) ||
          (item.brand && item.brand.toLowerCase().includes(searchStr)) ||
          (canSearchFeatures && item.identifying_features && item.identifying_features.toLowerCase().includes(searchStr)) ||
          item.location_name.toLowerCase().includes(searchStr)
        );
      });
    }

    // Enrich items with reporter name and hide secret clues on other users' found items
    const users = db.table('users');

    const enrichedItems = items.map(item => {
      const reporter = users.findOne({ id: item.reporter_id });
      const hideFeatures = item.type === 'found' && item.reporter_id !== req.user.id;
      return {
        ...item,
        identifying_features: hideFeatures ? null : item.identifying_features,
        reporter_name: reporter ? reporter.name : 'Unknown User'
      };
    });

    res.json(enrichedItems);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching items.', error: err.message });
  }
});

// Fetch reports created by the logged-in user
router.get('/my', authenticateToken, (req, res) => {
  try {
    const items = db.table('items').find({ reporter_id: req.user.id });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching your reports.', error: err.message });
  }
});

// Fetch detailed information of a single item
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const item = db.table('items').findOne({ id });
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    const reporter = db.table('users').findOne({ id: item.reporter_id });
    const hideFeatures = item.type === 'found' && item.reporter_id !== req.user.id;

    res.json({
      ...item,
      identifying_features: hideFeatures ? null : item.identifying_features,
      reporter_name: reporter ? reporter.name : 'Unknown User'
    });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching item details.', error: err.message });
  }
});

// Fetch audit logs / item history
router.get('/:id/history', authenticateToken, (req, res) => {
  try {
    const itemId = parseInt(req.params.id);
    const logs = db.table('item_history').find({ item_id: itemId });
    const users = db.table('users');

    const enrichedLogs = logs.map(log => {
      const changer = users.findOne({ id: log.changed_by });
      return {
        ...log,
        changed_by_name: changer ? changer.name : 'System',
        changed_by_role: changer ? changer.role : 'system'
      };
    });

    res.json(enrichedLogs);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving status history.', error: err.message });
  }
});

// Update item status (with security checks & audit trail triggers)
router.put('/:id/status', authenticateToken, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status, remarks } = req.body;

    if (!status) {
      return res.status(400).json({ message: 'Status field required.' });
    }

    const itemsTable = db.table('items');
    const historyTable = db.table('item_history');
    const item = itemsTable.findOne({ id });

    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    // Users can update their own items, or mark a matched partner's item as returned
    const isOwner = item.reporter_id === req.user.id;
    let isMatchedPartnerForReturn = false;
    if (!isOwner && status === 'returned') {
      const matches = db.table('matches').getAll();
      isMatchedPartnerForReturn = matches.some(m => {
        if (m.lost_item_id !== id && m.found_item_id !== id) return false;
        const partnerItemId = m.lost_item_id === id ? m.found_item_id : m.lost_item_id;
        const partnerItem = itemsTable.findOne({ id: partnerItemId });
        return partnerItem && partnerItem.reporter_id === req.user.id && ['contact_accepted', 'claimed', 'resolved'].includes(m.status);
      });
    }

    if (!isOwner && !isMatchedPartnerForReturn) {
      return res.status(403).json({ message: 'Forbidden. You do not have permission to modify this item status.' });
    }

    const oldStatus = item.status;
    const updated = itemsTable.update({ id }, { status });

    // Append to item history logs
    historyTable.insert({
      item_id: id,
      changed_by: req.user.id,
      old_status: oldStatus,
      new_status: status,
      remarks: remarks || `Status updated from ${oldStatus} to ${status}.`
    });

    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ message: 'Error updating status.', error: err.message });
  }
});

export default router;
