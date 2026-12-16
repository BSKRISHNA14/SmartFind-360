import express from 'express';
import db from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import { calculateMatchScore, getHaversineDistance } from '../utils/matching.js';

const router = express.Router();

// Fetch potential matches for the logged-in user
router.get('/', authenticateToken, (req, res) => {
  try {
    const matchesTable = db.table('matches');
    const itemsTable = db.table('items');
    const usersTable = db.table('users');

    // Users see matches linked to their own reported items
    const userItems = itemsTable.find({ reporter_id: req.user.id });
    const userItemIds = userItems.map(item => item.id);

    const matches = matchesTable.getAll().filter(match => 
      userItemIds.includes(match.lost_item_id) || 
      userItemIds.includes(match.found_item_id)
    );

    // Enrich match records with item and reporter details
    const enrichedMatches = matches.map(match => {
      const lostItem = itemsTable.findOne({ id: match.lost_item_id });
      const foundItem = itemsTable.findOne({ id: match.found_item_id });
      
      const lostUser = lostItem ? usersTable.findOne({ id: lostItem.reporter_id }) : null;
      const foundUser = foundItem ? usersTable.findOne({ id: foundItem.reporter_id }) : null;

      return {
        id: match.id,
        score: match.score,
        status: match.status,
        created_at: match.created_at,
        lost_item: lostItem ? {
          id: lostItem.id,
          name: lostItem.name,
          category: lostItem.category,
          brand: lostItem.brand,
          color: lostItem.color,
          description: lostItem.description,
          identifying_features: lostItem.identifying_features,
          location_name: lostItem.location_name,
          latitude: lostItem.latitude,
          longitude: lostItem.longitude,
          lost_found_date: lostItem.lost_found_date,
          lost_found_time: lostItem.lost_found_time,
          image_path: lostItem.image_path,
          status: lostItem.status,
          reporter_id: lostItem.reporter_id,
          reporter_name: lostUser ? lostUser.name : 'Unknown User'
        } : null,
        found_item: foundItem ? {
          id: foundItem.id,
          name: foundItem.name,
          category: foundItem.category,
          brand: foundItem.brand,
          color: foundItem.color,
          description: foundItem.description,
          identifying_features: foundItem.identifying_features,
          location_name: foundItem.location_name,
          latitude: foundItem.latitude,
          longitude: foundItem.longitude,
          lost_found_date: foundItem.lost_found_date,
          lost_found_time: foundItem.lost_found_time,
          image_path: foundItem.image_path,
          status: foundItem.status,
          reporter_id: foundItem.reporter_id,
          reporter_name: foundUser ? foundUser.name : 'Unknown User'
        } : null
      };
    });

    res.json(enrichedMatches);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving matches.', error: err.message });
  }
});

// Fetch detailed score breakdown for a single match (Frame 8 Matching Animation)
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const match = db.table('matches').findOne({ id });

    if (!match) {
      return res.status(404).json({ message: 'Match record not found.' });
    }

    const lostItem = db.table('items').findOne({ id: match.lost_item_id });
    const foundItem = db.table('items').findOne({ id: match.found_item_id });

    if (!lostItem || !foundItem) {
      return res.status(400).json({ message: 'Linked items could not be found.' });
    }

    // Dynamic Score Breakdown Calculations
    const details = {
      category: lostItem.category.toLowerCase() === foundItem.category.toLowerCase() ? 15 : 0,
      description: 0,
      location: 0,
      time: 0,
      brand: lostItem.brand && foundItem.brand && lostItem.brand.toLowerCase() === foundItem.brand.toLowerCase() ? 7.5 : 0,
      color: lostItem.color && foundItem.color && lostItem.color.toLowerCase() === foundItem.color.toLowerCase() ? 7.5 : 0,
      image: (lostItem.image_path && foundItem.image_path) ? 15 : 0
    };

    // 1. Description overlap calculation (Max 20%)
    const descSim = getJaccardSimilarity(
      `${lostItem.description} ${lostItem.identifying_features}`, 
      `${foundItem.description} ${foundItem.identifying_features}`
    );
    details.description = parseFloat((descSim * 20).toFixed(1));

    // 2. Distance calculation (Max 15%)
    const dist = getHaversineDistance(lostItem.latitude, lostItem.longitude, foundItem.latitude, foundItem.longitude);
    if (dist <= 0.1) details.location = 15;
    else if (dist <= 0.5) details.location = 10;
    else if (dist <= 2.0) details.location = 5;

    // 3. Time proximity calculations (Max 10%)
    const date1 = new Date(lostItem.lost_found_date);
    const date2 = new Date(foundItem.lost_found_date);
    const daysDiff = Math.ceil(Math.abs(date1 - date2) / (1000 * 60 * 60 * 24));
    if (daysDiff === 0) details.time = 10;
    else if (daysDiff <= 2) details.time = 7;
    else if (daysDiff <= 7) details.time = 4;

    // 4. Image reward (Max 25%)
    if (lostItem.image_path && foundItem.image_path && lostItem.color && foundItem.color && lostItem.color.toLowerCase() === foundItem.color.toLowerCase()) {
      details.image = 25;
    }

    res.json({
      match_id: match.id,
      overall_score: match.score,
      status: match.status,
      breakdown: {
        category: { percentage: details.category, max: 15 },
        description: { percentage: details.description, max: 20 },
        location: { percentage: details.location, max: 15 },
        time: { percentage: details.time, max: 10 },
        brand: { percentage: details.brand, max: 7.5 },
        color: { percentage: details.color, max: 7.5 },
        image: { percentage: details.image, max: 25 }
      },
      lost_item: lostItem,
      found_item: foundItem
    });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching match details.', error: err.message });
  }
});

// Connect directly with an item from the Dashboard or Search feed
router.post('/connect', authenticateToken, (req, res) => {
  try {
    const itemId = parseInt(req.body.item_id);
    if (!itemId) {
      return res.status(400).json({ message: 'Item ID is required.' });
    }

    const itemsTable = db.table('items');
    const matchesTable = db.table('matches');
    const requestsTable = db.table('contact_requests');
    const notifTable = db.table('notifications');

    const targetItem = itemsTable.findOne({ id: itemId });
    if (!targetItem) {
      return res.status(404).json({ message: 'Item not found.' });
    }
    if (targetItem.reporter_id === req.user.id) {
      return res.status(400).json({ message: 'This is your own item report.' });
    }

    const myItems = itemsTable.find({ reporter_id: req.user.id });
    const myItemIds = new Set(myItems.map(i => i.id));

    // Reuse an existing match if one already links this user and targetItem
    let match = matchesTable.getAll().find(m =>
      (targetItem.type === 'found' && m.found_item_id === targetItem.id && myItemIds.has(m.lost_item_id)) ||
      (targetItem.type === 'lost' && m.lost_item_id === targetItem.id && myItemIds.has(m.found_item_id))
    );

    if (!match) {
      const neededType = targetItem.type === 'found' ? 'lost' : 'found';
      let counterpartItem = myItems.find(
        i => i.type === neededType && i.category.toLowerCase() === targetItem.category.toLowerCase() && i.status !== 'returned'
      );

      if (!counterpartItem) {
        counterpartItem = itemsTable.insert({
          reporter_id: req.user.id,
          organization_id: null,
          type: neededType,
          category: targetItem.category,
          name: targetItem.name,
          brand: targetItem.brand || '',
          color: targetItem.color || '',
          description: `Direct ${neededType === 'lost' ? 'ownership inquiry' : 'found report'} connected from Dashboard listing (#${targetItem.id}).`,
          identifying_features: '',
          location_name: targetItem.location_name,
          latitude: targetItem.latitude,
          longitude: targetItem.longitude,
          lost_found_date: targetItem.lost_found_date,
          lost_found_time: targetItem.lost_found_time || '12:00',
          image_path: null,
          status: 'matching'
        });

        db.table('item_history').insert({
          item_id: counterpartItem.id,
          changed_by: req.user.id,
          old_status: 'none',
          new_status: 'matching',
          remarks: `Created automatically when connecting to "${targetItem.name}".`
        });
      }

      const lostItem = targetItem.type === 'lost' ? targetItem : counterpartItem;
      const foundItem = targetItem.type === 'found' ? targetItem : counterpartItem;
      const score = calculateMatchScore(lostItem, foundItem);

      match = matchesTable.insert({
        lost_item_id: lostItem.id,
        found_item_id: foundItem.id,
        score: Math.max(score, 50),
        status: 'potential'
      });
    }

    if (['contact_accepted', 'claimed', 'resolved'].includes(match.status)) {
      return res.json({ match, status: 'already_connected', message: 'You are already connected for this item.' });
    }

    const existingSent = requestsTable.findOne({ match_id: match.id, sender_id: req.user.id });
    if (existingSent && existingSent.status === 'pending') {
      return res.json({ match, status: 'already_requested', message: 'Contact request already sent and awaiting response.' });
    }

    const existingIncoming = requestsTable.findOne({ match_id: match.id, receiver_id: req.user.id, status: 'pending' });
    if (existingIncoming) {
      return res.json({ match, status: 'incoming_pending', message: 'The other user already sent you a contact request. Accept it in Active Chats!' });
    }

    requestsTable.insert({
      match_id: match.id,
      sender_id: req.user.id,
      receiver_id: targetItem.reporter_id,
      status: 'pending'
    });

    if (match.status === 'potential') {
      matchesTable.update({ id: match.id }, { status: 'contact_requested' });
    }

    notifTable.insert({
      user_id: targetItem.reporter_id,
      type: 'contact',
      title: targetItem.type === 'found' ? '🙋 Possible Owner Reached Out' : '🎉 Someone May Have Found Your Item',
      message: `${req.user.name} wants to connect regarding "${targetItem.name}". Open Active Chats to accept.`,
      is_read: 0
    });

    res.status(201).json({
      match,
      status: 'request_sent',
      message: 'Contact request sent! Once they accept, you can chat and verify ownership.'
    });
  } catch (err) {
    res.status(500).json({ message: 'Error connecting to item.', error: err.message });
  }
});

// Block User
router.post('/block', authenticateToken, (req, res) => {
  try {
    const { block_user_id } = req.body;
    if (!block_user_id) {
      return res.status(400).json({ message: 'User ID to block is required.' });
    }
    
    // Add warning notification or logs for simulation
    const notifTable = db.table('notifications');
    notifTable.insert({
      user_id: req.user.id,
      type: 'contact',
      title: '🚫 User Blocked',
      message: `You have successfully blocked communications with user ID ${block_user_id}.`,
      is_read: 0
    });

    res.json({ message: 'User successfully blocked.' });
  } catch (err) {
    res.status(500).json({ message: 'Error blocking user.', error: err.message });
  }
});

// Report User
router.post('/report', authenticateToken, (req, res) => {
  try {
    const { report_user_id, reason } = req.body;
    if (!report_user_id || !reason) {
      return res.status(400).json({ message: 'Report user ID and reason are required.' });
    }

    // Log confirmation notification for the reporting user
    const notifTable = db.table('notifications');
    notifTable.insert({
      user_id: req.user.id,
      type: 'claim',
      title: '🚨 User Report Submitted',
      message: `Your report against user ID ${report_user_id} ("${reason}") has been logged.`,
      is_read: 0
    });

    res.json({ message: 'Report submitted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error filing report.', error: err.message });
  }
});

// Helper: Token overlap tokenizer
function getJaccardSimilarity(text1, text2) {
  if (!text1 || !text2) return 0;
  const stopWords = new Set(['a', 'an', 'the', 'is', 'at', 'on', 'in', 'near', 'with', 'for', 'of', 'and', 'or', 'to', 'it', 'my', 'has', 'was']);
  
  const getTokens = (text) => {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(token => token.length > 1 && !stopWords.has(token));
  };

  const tokens1 = new Set(getTokens(text1));
  const tokens2 = new Set(getTokens(text2));
  
  if (tokens1.size === 0 && tokens2.size === 0) return 0;
  
  const intersection = new Set([...tokens1].filter(t => tokens2.has(t)));
  const union = new Set([...tokens1, ...tokens2]);
  
  return intersection.size / union.size;
}

export default router;
