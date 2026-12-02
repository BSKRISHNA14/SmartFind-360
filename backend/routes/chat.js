import express from 'express';
import db from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Send contact request
router.post('/request', authenticateToken, (req, res) => {
  try {
    const { match_id } = req.body;
    if (!match_id) {
      return res.status(400).json({ message: 'Match ID required.' });
    }

    const matchesTable = db.table('matches');
    const itemsTable = db.table('items');
    const requestsTable = db.table('contact_requests');
    const notifTable = db.table('notifications');

    const match = matchesTable.findOne({ id: parseInt(match_id) });
    if (!match) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const lostItem = itemsTable.findOne({ id: match.lost_item_id });
    const foundItem = itemsTable.findOne({ id: match.found_item_id });

    if (!lostItem || !foundItem) {
      return res.status(400).json({ message: 'Linked items not found.' });
    }

    // Identify sender (must be one of the reporters)
    const isLostReporter = lostItem.reporter_id === req.user.id;
    const isFoundReporter = foundItem.reporter_id === req.user.id;

    if (!isLostReporter && !isFoundReporter) {
      return res.status(403).json({ message: 'Forbidden. You are not a party to this match.' });
    }

    const receiverId = isLostReporter ? foundItem.reporter_id : lostItem.reporter_id;

    // Check if request already exists
    const existingReq = requestsTable.findOne({ match_id: match.id, sender_id: req.user.id });
    if (existingReq) {
      return res.status(400).json({ message: 'Contact request already sent.' });
    }

    const newRequest = requestsTable.insert({
      match_id: match.id,
      sender_id: req.user.id,
      receiver_id: receiverId,
      status: 'pending'
    });

    // Update match status
    matchesTable.update({ id: match.id }, { status: 'contact_requested' });

    // Send notification to receiver
    notifTable.insert({
      user_id: receiverId,
      type: 'contact',
      title: '📞 Contact Request Received',
      message: `${req.user.name} wants to contact you regarding a matching item: "${isLostReporter ? foundItem.name : lostItem.name}".`,
      is_read: 0
    });

    res.status(201).json(newRequest);
  } catch (err) {
    res.status(500).json({ message: 'Error sending contact request.', error: err.message });
  }
});

// Respond to contact request (Accept / Decline)
router.post('/respond', authenticateToken, (req, res) => {
  try {
    const { request_id, status } = req.body; // status: 'accepted' or 'declined'

    if (!request_id || !['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ message: 'Request ID and valid status (accepted/declined) are required.' });
    }

    const requestsTable = db.table('contact_requests');
    const matchesTable = db.table('matches');
    const notifTable = db.table('notifications');

    const request = requestsTable.findOne({ id: parseInt(request_id) });
    if (!request) {
      return res.status(404).json({ message: 'Contact request not found.' });
    }

    // Verify receiver is responding
    if (request.receiver_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden. You are not the recipient of this request.' });
    }

    // Update request
    requestsTable.update({ id: request.id }, {
      status,
      responded_at: new Date().toISOString()
    });

    // Update match status
    const matchStatus = status === 'accepted' ? 'contact_accepted' : 'contact_declined';
    matchesTable.update({ id: request.match_id }, { status: matchStatus });

    // Notify sender
    notifTable.insert({
      user_id: request.sender_id,
      type: 'contact',
      title: status === 'accepted' ? '✅ Contact Request Accepted' : '❌ Contact Request Declined',
      message: `${req.user.name} has ${status} your contact request. Chat is now ${status === 'accepted' ? 'enabled' : 'disabled'}.`,
      is_read: 0
    });

    res.json({ message: `Contact request ${status}.` });
  } catch (err) {
    res.status(500).json({ message: 'Error responding to contact request.', error: err.message });
  }
});

// Fetch user's incoming & outgoing contact requests
router.get('/requests', authenticateToken, (req, res) => {
  try {
    const requests = db.table('contact_requests').getAll().filter(r => 
      r.sender_id === req.user.id || r.receiver_id === req.user.id
    );
    const usersTable = db.table('users');
    const matchesTable = db.table('matches');
    const itemsTable = db.table('items');

    const enrichedRequests = requests.map(reqs => {
      const sender = usersTable.findOne({ id: reqs.sender_id });
      const receiver = usersTable.findOne({ id: reqs.receiver_id });
      const match = matchesTable.findOne({ id: reqs.match_id });
      
      let itemName = 'Unknown Item';
      if (match) {
        // Find which item is yours
        const lostItem = itemsTable.findOne({ id: match.lost_item_id });
        if (lostItem) itemName = lostItem.name;
      }

      return {
        ...reqs,
        item_name: itemName,
        sender_name: sender ? sender.name : 'Unknown User',
        receiver_name: receiver ? receiver.name : 'Unknown User'
      };
    });

    res.json(enrichedRequests);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving contact requests.', error: err.message });
  }
});

// Fetch messages for a match
router.get('/messages/:matchId', authenticateToken, (req, res) => {
  try {
    const matchId = parseInt(req.params.matchId);
    
    // Authorization check: User must be a party of the match items
    const match = db.table('matches').findOne({ id: matchId });
    if (!match) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    const lostItem = db.table('items').findOne({ id: match.lost_item_id });
    const foundItem = db.table('items').findOne({ id: match.found_item_id });

    if (lostItem.reporter_id !== req.user.id && foundItem.reporter_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden. You are not authorized to view this chat.' });
    }

    const messages = db.table('messages').find({ match_id: matchId });
    const usersTable = db.table('users');

    const enrichedMessages = messages.map(msg => {
      const sender = usersTable.findOne({ id: msg.sender_id });
      return {
        ...msg,
        sender_name: sender ? sender.name : 'Unknown User'
      };
    });

    res.json(enrichedMessages);
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving messages.', error: err.message });
  }
});

// Post a new chat message
router.post('/messages', authenticateToken, (req, res) => {
  try {
    const { match_id, message_text } = req.body;

    if (!match_id || !message_text) {
      return res.status(400).json({ message: 'Match ID and message text are required.' });
    }

    const matchId = parseInt(match_id);
    const matchesTable = db.table('matches');
    const match = matchesTable.findOne({ id: matchId });
    
    if (!match) {
      return res.status(404).json({ message: 'Match not found.' });
    }

    // Verify contact request was accepted
    if (match.status !== 'contact_accepted' && match.status !== 'claimed') {
      return res.status(400).json({ message: 'Chat is locked. Contact request must be accepted first.' });
    }

    const lostItem = db.table('items').findOne({ id: match.lost_item_id });
    const foundItem = db.table('items').findOne({ id: match.found_item_id });

    if (lostItem.reporter_id !== req.user.id && foundItem.reporter_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden. You are not a party in this chat.' });
    }

    const receiverId = lostItem.reporter_id === req.user.id ? foundItem.reporter_id : lostItem.reporter_id;

    const messagesTable = db.table('messages');
    const newMsg = messagesTable.insert({
      match_id: matchId,
      sender_id: req.user.id,
      message_text
    });

    // Alert receiver of a new chat message
    db.table('notifications').insert({
      user_id: receiverId,
      type: 'chat',
      title: `💬 Message from ${req.user.name}`,
      message: message_text.substring(0, 50) + (message_text.length > 50 ? '...' : ''),
      is_read: 0
    });

    res.status(201).json(newMsg);
  } catch (err) {
    res.status(500).json({ message: 'Error posting message.', error: err.message });
  }
});

// Share Phone Number Consent Toggle
router.post('/consent', authenticateToken, (req, res) => {
  try {
    const { match_id, phone_shared } = req.body; // phone_shared: 1 or 0

    if (match_id === undefined || phone_shared === undefined) {
      return res.status(400).json({ message: 'Match ID and phone shared consent state are required.' });
    }

    const matchId = parseInt(match_id);
    const consentsTable = db.table('consents');

    // Check if record exists
    const existing = consentsTable.findOne({ match_id: matchId, user_id: req.user.id });
    if (existing) {
      consentsTable.update({ match_id: matchId, user_id: req.user.id }, { phone_shared: parseInt(phone_shared) });
    } else {
      consentsTable.insert({
        match_id: matchId,
        user_id: req.user.id,
        phone_shared: parseInt(phone_shared)
      });
    }

    res.json({ message: 'Mobile consent updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error updating mobile sharing consent.', error: err.message });
  }
});

// Check consent sharing & unlock phone numbers
router.get('/consent/:matchId', authenticateToken, (req, res) => {
  try {
    const matchId = parseInt(req.params.matchId);
    
    // Auth Check
    const match = db.table('matches').findOne({ id: matchId });
    if (!match) return res.status(404).json({ message: 'Match not found.' });

    const lostItem = db.table('items').findOne({ id: match.lost_item_id });
    const foundItem = db.table('items').findOne({ id: match.found_item_id });

    if (lostItem.reporter_id !== req.user.id && foundItem.reporter_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden. Access denied.' });
    }

    const partnerId = lostItem.reporter_id === req.user.id ? foundItem.reporter_id : lostItem.reporter_id;
    const consentsTable = db.table('consents');

    const myConsent = consentsTable.findOne({ match_id: matchId, user_id: req.user.id });
    const partnerConsent = consentsTable.findOne({ match_id: matchId, user_id: partnerId });

    const myConsentShared = myConsent ? myConsent.phone_shared === 1 : false;
    const partnerConsentShared = partnerConsent ? partnerConsent.phone_shared === 1 : false;
    const phoneUnlocked = myConsentShared && partnerConsentShared;

    let partnerPhone = null;
    if (phoneUnlocked) {
      const partner = db.table('users').findOne({ id: partnerId });
      if (partner) partnerPhone = partner.phone;
    }

    res.json({
      my_consent: myConsentShared,
      partner_consent: partnerConsentShared,
      phone_unlocked: phoneUnlocked,
      partner_phone: partnerPhone
    });
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving mobile consent.', error: err.message });
  }
});

export default router;
