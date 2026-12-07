import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import { Send, Phone, Lock, Unlock, ShieldCheck, HelpCircle } from 'lucide-react';
import verifiedShield from '../assets/verified_shield.jpg';

export default function ChatPage() {
  const { user, currentMatchId, setPage } = useApp();
  
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  
  // Consent sharing states
  const [consentStatus, setConsentStatus] = useState({
    my_consent: false,
    partner_consent: false,
    phone_unlocked: false,
    partner_phone: null
  });

  // Verification Question States
  const [verificationAnswer, setVerificationAnswer] = useState('');
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [claimSubmitted, setClaimSubmitted] = useState(false);

  // Incoming Requests states
  const [incomingRequests, setIncomingRequests] = useState([]);

  useEffect(() => {
    loadChatData();
  }, []);

  // Poll messages if a chat is active
  useEffect(() => {
    if (!selectedChat) return;
    
    loadMessagesAndConsent();
    const interval = setInterval(loadMessagesAndConsent, 4000);
    return () => clearInterval(interval);
  }, [selectedChat]);

  const loadChatData = async () => {
    try {
      // 1. Fetch potential matches (chats only available for contact_accepted / claimed status)
      const list = await api.getMatches();
      const activeChats = list.filter(m => 
        m.status === 'contact_accepted' || 
        m.status === 'claimed' || 
        m.status === 'resolved'
      );
      setChats(activeChats);

      // If matches redirect parameters exist, select it
      if (currentMatchId) {
        const matchingChat = activeChats.find(c => c.id === parseInt(currentMatchId));
        if (matchingChat) handleSelectChat(matchingChat);
      }

      // 2. Fetch contact requests list to respond
      const reqList = await api.getContactRequests();
      const incoming = reqList.filter(r => r.receiver_id === user.id && r.status === 'pending');
      setIncomingRequests(incoming);
    } catch (err) {
      console.error('Error loading chat list:', err);
    }
  };

  const loadMessagesAndConsent = async () => {
    if (!selectedChat) return;
    try {
      const msgList = await api.getMessages(selectedChat.id);
      setMessages(msgList);

      const consent = await api.getConsentStatus(selectedChat.id);
      setConsentStatus(consent);
    } catch (err) {
      console.error('Error fetching chat details:', err);
    }
  };

  const handleSelectChat = (chat) => {
    setSelectedChat(chat);
    setVerificationAnswer('');
    setVerificationSuccess(chat.status === 'resolved');
    setClaimSubmitted(chat.status === 'claimed');
    setVerificationError('');
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedChat) return;

    try {
      await api.sendMessage(selectedChat.id, messageText);
      setMessageText('');
      loadMessagesAndConsent();
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  const handleConsentToggle = async () => {
    if (!selectedChat) return;
    try {
      const nextConsent = !consentStatus.my_consent ? 1 : 0;
      await api.updateConsent(selectedChat.id, nextConsent);
      loadMessagesAndConsent();
    } catch (err) {
      console.error('Error toggling phone consent:', err);
    }
  };

  const handleAcceptRequest = async (reqId) => {
    try {
      await api.respondContactRequest(reqId, 'accepted');
      alert('Contact request accepted! Chat is now enabled.');
      loadChatData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeclineRequest = async (reqId) => {
    try {
      await api.respondContactRequest(reqId, 'declined');
      loadChatData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Check verification answers client-side or post to server
  const handleVerifyAnswer = async () => {
    setVerificationError('');
    if (!verificationAnswer.trim()) {
      setVerificationError('Please enter an answer.');
      return;
    }

    const lostItem = selectedChat.lost_item;
    const answerLower = verificationAnswer.toLowerCase();
    
    // Check if the answer matches keywords from identifying features or description
    const keywords = (lostItem.identifying_features + ' ' + lostItem.color + ' ' + lostItem.brand)
      .toLowerCase()
      .split(/\s+/)
      .filter(w => w.length > 2);

    const matchesKeywords = keywords.some(word => answerLower.includes(word));

    if (matchesKeywords) {
      try {
        await api.submitClaim(selectedChat.id, 'Submitted via in-app chat ownership verification.', [
          { question: 'Ownership validation description check', answer: verificationAnswer }
        ]);
        setClaimSubmitted(true);
      } catch (err) {
        setVerificationError('Error submitting claim: ' + err.message);
      }
    } else {
      setVerificationError('Ownership validation failed. Details do not match lost report profiles.');
    }
  };

  const handleMarkReturned = async () => {
    try {
      // Mark lost and found items as returned (resolved)
      await api.updateItemStatus(selectedChat.lost_item.id, 'returned', 'Returned to owner via secure chat.');
      await api.updateItemStatus(selectedChat.found_item.id, 'returned', 'Returned to owner via secure chat.');
      alert('Status updated to Returned successfully!');
      setPage('dashboard');
    } catch (err) {
      alert(err.message);
    }
  };

  const partnerName = selectedChat 
    ? (selectedChat.lost_item.reporter_id === user.id 
        ? selectedChat.found_item.reporter_name 
        : selectedChat.lost_item.reporter_name) 
    : '';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
      
      {/* Left Column: Chats & Requests list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Incoming Contact Requests Pane */}
        {incomingRequests.length > 0 && (
          <div className="card" style={{ border: '1px solid #fcd34d', backgroundColor: '#fffbeb' }}>
            <h3 style={{ fontSize: '0.9rem', color: '#b45309', marginBottom: '0.75rem' }}>Incoming Contact Requests</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {incomingRequests.map(req => (
                <div key={req.id} style={{ fontSize: '0.8rem', backgroundColor: 'white', padding: '0.75rem', borderRadius: '6px', border: '1px solid #fcd34d' }}>
                  <div style={{ fontWeight: 700 }}>{req.sender_name}</div>
                  <div style={{ color: 'var(--text-medium)', margin: '0.25rem 0' }}>Wants to discuss match for your "{req.item_name}"</div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <button onClick={() => handleAcceptRequest(req.id)} className="btn btn-success" style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}>
                      Accept
                    </button>
                    <button onClick={() => handleDeclineRequest(req.id)} className="btn btn-danger" style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}>
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chat List */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Active Chats</h3>
          {chats.length === 0 ? (
            <div style={{ color: 'var(--text-light)', fontSize: '0.85rem', padding: '1rem 0', textAlign: 'center' }}>
              No active chat sessions. Accept a contact request to start messaging.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {chats.map(chat => {
                const isSelected = selectedChat?.id === chat.id;
                const otherName = chat.lost_item.reporter_id === user.id 
                  ? chat.found_item.reporter_name 
                  : chat.lost_item.reporter_name;
                
                return (
                  <div 
                    key={chat.id}
                    onClick={() => handleSelectChat(chat)}
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      backgroundColor: isSelected ? 'var(--primary-light)' : 'var(--bg-app)',
                      cursor: 'pointer',
                      borderLeft: isSelected ? '4px solid var(--primary-color)' : '4px solid transparent',
                      transition: 'var(--transition-fast)'
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: isSelected ? 'var(--primary-color)' : 'var(--text-dark)' }}>
                      {otherName}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-medium)', marginTop: '0.15rem' }}>
                      Item: {chat.lost_item.name}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Right Column: Chat Window / Messaging (Frame 11) */}
      <div>
        {selectedChat ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Chat Pane */}
            <div className="chat-container">
              {/* Chat Header */}
              <div style={{
                padding: '1rem',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: 'white'
              }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Chat with {partnerName}</h3>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-medium)' }}>
                    Reference Match: {selectedChat.lost_item.name}
                  </span>
                </div>
                
                {/* Consent Status Indicator */}
                <button 
                  onClick={handleConsentToggle}
                  style={{
                    border: '1px solid var(--border-color)',
                    background: 'none',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '20px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    color: consentStatus.my_consent ? 'var(--success-color)' : 'var(--text-medium)',
                    backgroundColor: consentStatus.my_consent ? 'var(--success-light)' : 'transparent'
                  }}
                >
                  <Phone size={12} />
                  <span>{consentStatus.my_consent ? 'Shared Phone' : 'Share Phone'}</span>
                </button>
              </div>

              {/* Message History */}
              <div className="chat-messages">
                {messages.length === 0 ? (
                  <div style={{ color: 'var(--text-light)', fontSize: '0.85rem', textAlign: 'center', margin: 'auto' }}>
                    Send a message to initiate communication. Coordinate pickup details or describe the item.
                  </div>
                ) : (
                  messages.map(msg => {
                    const isMyMsg = msg.sender_id === user.id;
                    return (
                      <div 
                        key={msg.id}
                        className={`chat-bubble ${isMyMsg ? 'chat-bubble-sent' : 'chat-bubble-received'}`}
                      >
                        <div>{msg.message_text}</div>
                        <div className="chat-time">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Chat Input */}
              {selectedChat.status !== 'resolved' ? (
                <form onSubmit={handleSendMessage} style={{
                  padding: '1rem',
                  borderTop: '1px solid var(--border-color)',
                  backgroundColor: 'white',
                  display: 'flex',
                  gap: '0.75rem'
                }}>
                  <input 
                    type="text"
                    className="form-input"
                    placeholder="Type your message..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '0.625rem 1.25rem' }}>
                    <Send size={16} />
                  </button>
                </form>
              ) : (
                <div style={{ padding: '1rem', textAlign: 'center', backgroundColor: 'var(--success-light)', color: 'var(--success-color)', fontWeight: 700, fontSize: '0.9rem' }}>
                  This case has been resolved and returned to its owner.
                </div>
              )}
            </div>

            {/* Consent Unlocked phone banner (Frame 11 Privacy) */}
            <div className="card" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc',
              padding: '1rem 1.5rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {consentStatus.phone_unlocked ? <Unlock size={18} color="var(--success-color)" /> : <Lock size={18} color="var(--text-light)" />}
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Consent Phone Sharing</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)' }}>
                    {consentStatus.phone_unlocked 
                      ? 'Mutual consent verified! Phone numbers unlocked.' 
                      : 'Numbers are masked. Toggle "Share Phone" above. Requires mutual consent.'}
                  </div>
                </div>
              </div>
              
              {consentStatus.phone_unlocked && (
                <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--primary-color)' }}>
                  {consentStatus.partner_phone}
                </div>
              )}
            </div>

            {/* ================= OWNERSHIP VERIFICATION WIDGET (Frame 12/22) ================= */}
            {!(selectedChat.lost_item?.status === 'returned' && selectedChat.found_item?.status === 'returned') && (
              <div className="card" style={{ border: '1px solid var(--border-color)', backgroundColor: 'white' }}>
                
                {(verificationSuccess || selectedChat.status === 'resolved') ? (
                  /* Frame 12: Ownership Verified Success badge */
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '1rem',
                    padding: '1rem 0'
                  }}>
                    <div style={{
                      width: '180px',
                      height: '180px',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: 'var(--shadow-md)',
                      marginBottom: '0.5rem'
                    }}>
                      <img src={verifiedShield} alt="Ownership Verified" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div>
                      <h2 style={{ color: 'var(--success-color)', marginBottom: '0.25rem' }}>Ownership Verified! 🎉</h2>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)', maxWidth: '400px' }}>
                        The finder approved the ownership claim. You can mark both items as returned once the handoff is complete.
                      </p>
                    </div>
                    <button 
                      onClick={handleMarkReturned} 
                      className="btn btn-success" 
                      style={{ padding: '0.75rem 2.5rem', fontWeight: 800, borderRadius: '8px' }}
                    >
                      Mark as Returned
                    </button>
                  </div>
                ) : (claimSubmitted || selectedChat.status === 'claimed') ? (
                  <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                    <h3 style={{ color: 'var(--primary-color)', marginBottom: '0.5rem' }}>Claim Submitted for Finder Review</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-medium)', marginBottom: '1rem' }}>
                      {selectedChat.found_item?.reporter_id === user.id
                        ? 'The owner has submitted a claim for this item. Review and approve or reject it in Claims & Approvals.'
                        : 'Your ownership details were sent to the finder for approval.'}
                    </p>
                    <button onClick={() => setPage('claims')} className="btn btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}>
                      Go to Claims &amp; Approvals
                    </button>
                  </div>
                ) : selectedChat.lost_item?.reporter_id === user.id ? (
                  /* Verification Questionnaire Prompt (for the owner) */
                  <div>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <ShieldCheck size={18} color="var(--primary-color)" />
                      <span>Ownership Verification Challenge</span>
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-medium)', marginBottom: '1.25rem' }}>
                      To claim this item, answer with identifying details from your original lost report so the finder can verify ownership:
                    </p>

                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem' }}>
                        Identify features: Describe key accessories or markings on the item.
                      </label>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="e.g. Red keychain, sticker on cover..."
                        value={verificationAnswer}
                        onChange={(e) => setVerificationAnswer(e.target.value)}
                      />
                    </div>

                    {verificationError && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--danger-color)', marginBottom: '0.75rem', fontWeight: 600 }}>
                        {verificationError}
                      </div>
                    )}

                    <button onClick={handleVerifyAnswer} className="btn btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.8rem' }}>
                      Submit Claim for Verification
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-medium)' }}>
                    Once the owner submits their ownership claim, you can approve or reject it under <strong>Claims &amp; Approvals</strong>.
                  </div>
                )}
              </div>
            )}

          </div>
        ) : (
          <div className="card" style={{ display: 'flex', height: '400px', alignItems: 'center', justifyContent: 'center', color: 'var(--text-light)' }}>
            Select an active chat session to begin messaging and coordinate secure recovery.
          </div>
        )}
      </div>

    </div>
  );
}
