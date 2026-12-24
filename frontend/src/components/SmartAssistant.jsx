import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import { MessageSquareCode, X, Send, Mic, Sparkles } from 'lucide-react';

export default function SmartAssistant() {
  const { user, setPage } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: 'assistant', text: 'Hello! I am your SmartFind 360 AI Assistant. How can I help you recover or report items today?' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef(null);

  // Scroll to bottom whenever messages list updates
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  if (!user) return null; // Only available when logged in

  const handleSend = async (text) => {
    if (!text.trim()) return;

    const userMsg = { sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');

    // Generate response based on user queries
    let reply = "";
    const cleanText = text.toLowerCase();

    try {
      if (cleanText.includes('match') || cleanText.includes('potential')) {
        const matches = await api.getMatches();
        if (matches.length > 0) {
          reply = `I found ${matches.length} potential matches for you. E.g., "${matches[0].lost_item?.name || 'Backpack'}" with a ${matches[0].score}% match score. Would you like me to open the Matches page?`;
        } else {
          reply = "I checked our network, but there are no potential matches for your reported items at the moment. I will notify you immediately once a match is registered!";
        }
      } else if (cleanText.includes('report') || cleanText.includes('lost') || cleanText.includes('found')) {
        reply = "You can report lost or found items directly from the sidebar. You can also use our 'Voice Reporting' feature to speak your item description, and I will extract the details for you. Would you like to go to the Report page?";
      } else if (cleanText.includes('claim') || cleanText.includes('verify')) {
        reply = "To claim an item, view the details of a potential match and click 'Contact Finder'. After messaging, you will be prompted to answer ownership questions to verify it is yours.";
      } else {
        reply = "I am trained to help you navigate SmartFind 360. You can ask me to: 'Check my matches', 'How do I claim an item?', or 'Explain voice reporting'.";
      }
    } catch (err) {
      reply = "Sorry, I had trouble checking that. Please try again.";
    }

    setTimeout(() => {
      setMessages(prev => [...prev, { sender: 'assistant', text: reply }]);
    }, 600);
  };

  // Real-time Web Speech API Speech-to-Text
  const startSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = (event) => {
      const speechToText = event.results[0][0].transcript;
      setInputValue(speechToText);
      handleSend(speechToText);
    };

    recognition.start();
  };

  return (
    <>
      {/* Floating assistant launcher pill */}
      <button type="button" onClick={() => setIsOpen(true)} className="ai-assistant-badge">
        <MessageSquareCode size={18} color="#2563eb" />
        <span>SmartFind AI Assistant</span>
      </button>

      {/* AI Assistant Chat Drawer */}
      <div className={`ai-drawer ${!isOpen ? 'ai-drawer-collapsed' : ''}`}>
        
        {/* Drawer Header */}
        <div style={{
          padding: '1.25rem',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: 'var(--primary-color)',
          color: 'white'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={18} />
            <span style={{ fontWeight: 700 }}>SmartFind AI Assistant</span>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Messages Body */}
        <div style={{
          flexGrow: 1,
          padding: '1rem',
          overflowY: 'auto',
          backgroundColor: '#fafbfe',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem'
        }}>
          {messages.map((msg, index) => (
            <div 
              key={index}
              style={{
                alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                backgroundColor: msg.sender === 'user' ? 'var(--primary-color)' : '#ffffff',
                color: msg.sender === 'user' ? 'white' : 'var(--text-dark)',
                padding: '0.75rem 1rem',
                borderRadius: '12px',
                border: msg.sender === 'user' ? 'none' : '1px solid var(--border-color)',
                maxWidth: '85%',
                fontSize: '0.875rem',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              {msg.text}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Footer */}
        <div style={{
          padding: '1rem',
          borderTop: '1px solid var(--border-color)',
          backgroundColor: 'white'
        }}>


          {/* Controls */}
          <div style={{ display: 'flex', gap: '0.5rem', position: 'relative' }}>
            <input 
              type="text"
              placeholder="Ask anything..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend(inputValue)}
              style={{
                flexGrow: 1,
                padding: '0.625rem 2.5rem 0.625rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                outline: 'none',
                fontSize: '0.875rem'
              }}
            />
            
            {/* Real speech to text mic button */}
            <button 
              onClick={startSpeechRecognition}
              style={{
                position: 'absolute',
                right: '40px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: isListening ? 'var(--danger-color)' : 'var(--text-light)'
              }}
            >
              <Mic size={18} className={isListening ? 'matching-pulse-circle' : ''} />
            </button>

            <button 
              onClick={() => handleSend(inputValue)}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'var(--primary-color)',
                border: 'none',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <Send size={16} />
            </button>
          </div>
          {isListening && (
            <div style={{ fontSize: '0.75rem', color: 'var(--danger-color)', marginTop: '0.25rem', textAlign: 'center', fontWeight: 'bold' }}>
              🎤 Listening (Say something like "Check matches")...
            </div>
          )}
        </div>

      </div>
    </>
  );
}
