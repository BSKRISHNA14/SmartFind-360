import React, { useState } from 'react';
import { api } from '../utils/api.js';
import {
  MapPin,
  Calendar,
  User,
  Tag,
  ShieldCheck,
  Send,
  ArrowRight,
  Clock,
  X,
  Lock,
  Backpack,
  Package,
  Smartphone,
  Wallet,
  KeyRound,
  FileText
} from 'lucide-react';
import backpackBlue from '../assets/backpack_blue.jpg';
import backpackBlack from '../assets/backpack_black.jpg';

/** Shared item preview image or category placeholder with uncropped contain framing. */
export function ItemPreviewImage({ item, showStockFallback = true }) {
  const firstImage = item?.image_path ? item.image_path.split(',')[0].trim() : null;
  const cat = (item?.category || '').toLowerCase();
  const isBag = cat.includes('bag');
  const fallbackImg = showStockFallback && isBag
    ? (item?.type === 'lost' ? backpackBlue : backpackBlack)
    : null;
  const imgUrl = firstImage ? `http://localhost:5000/${firstImage}` : fallbackImg;

  if (imgUrl) {
    return (
      <img
        src={imgUrl}
        alt={item?.name || 'Item'}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block'
        }}
      />
    );
  }

  let Icon = Package;
  if (cat.includes('electronic') || cat.includes('phone')) Icon = Smartphone;
  else if (cat.includes('wallet')) Icon = Wallet;
  else if (cat.includes('key')) Icon = KeyRound;
  else if (cat.includes('doc') || cat.includes('card')) Icon = FileText;
  else if (isBag) Icon = Backpack;

  const isLost = item?.type === 'lost';
  const isFound = item?.type === 'found';
  const bg = !showStockFallback && isLost
    ? 'linear-gradient(135deg, #fef2f2 0%, #fff7ed 100%)'
    : !showStockFallback && isFound
      ? 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)'
      : 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)';
  const iconColor = !showStockFallback && isLost
    ? '#dc2626'
    : !showStockFallback && isFound
      ? '#059669'
      : '#2563eb';

  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.45rem',
      background: bg,
      color: iconColor
    }}>
      <Icon size={48} strokeWidth={1.6} />
      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {item?.category || 'Item'}
      </span>
    </div>
  );
}

export default function ItemDetailsModal({ item, currentUserId, onClose, setPage, onOpenHistory, onRefresh }) {
  const [connecting, setConnecting] = useState(false);

  if (!item) return null;

  const isOwnItem = item.reporter_id === currentUserId;

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const res = await api.connectToItem(item.id);
      if (res.status === 'already_connected') {
        onClose();
        setPage('chat', { matchId: res.match?.id });
        return;
      }
      if (res.status === 'incoming_pending') {
        alert(res.message);
        onClose();
        setPage('chat');
        return;
      }
      alert(res.message || 'Contact request sent!');
      if (onRefresh) onRefresh();
      onClose();
      setPage('chat');
    } catch (err) {
      alert(err.message || 'Could not initiate contact request.');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.45)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem'
    }}>
      <div className="card" style={{ width: '100%', maxWidth: '580px', padding: '1.35rem 1.5rem', maxHeight: '92vh', overflowY: 'auto', margin: 0 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.9rem', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
              <span className={`badge ${item.type === 'lost' ? 'badge-danger' : 'badge-success'}`}>
                {item.type === 'lost' ? 'Lost Item' : 'Found Item'}
              </span>
              <span className="badge badge-info" style={{ textTransform: 'uppercase' }}>{item.status}</span>
              {isOwnItem && <span className="badge badge-primary">Your Report</span>}
            </div>
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>{item.name}</h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Close details"
            style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-medium)', padding: '0.25rem' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Side-by-Side Image + Metadata */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '1rem',
          alignItems: 'stretch',
          marginBottom: '1rem'
        }}>
          <div style={{
            width: '100%',
            height: '180px',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '1px solid #e2e8f0',
            background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <ItemPreviewImage item={item} />
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '0.6rem',
            backgroundColor: 'var(--bg-app)',
            padding: '0.9rem 1rem',
            borderRadius: '12px',
            fontSize: '0.84rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Tag size={15} color="var(--primary-color)" style={{ flexShrink: 0 }} />
              <span><strong>Category:</strong> {item.category}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={15} color="var(--primary-color)" style={{ flexShrink: 0 }} />
              <span><strong>Reported By:</strong> {isOwnItem ? 'You' : (item.reporter_name || 'Member')}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
              <MapPin size={15} color="var(--primary-color)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span><strong>Location:</strong> {item.location_name}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={15} color="var(--primary-color)" style={{ flexShrink: 0 }} />
              <span><strong>Date:</strong> {item.lost_found_date}{item.lost_found_time ? ` at ${item.lost_found_time}` : ''}</span>
            </div>
            {(item.brand || item.color) && (
              <div>
                <strong>Brand / Color:</strong> {item.brand || 'N/A'} / {item.color || 'N/A'}
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        <div style={{ marginBottom: '0.9rem', fontSize: '0.88rem' }}>
          <div style={{ fontWeight: 700, marginBottom: '0.25rem', color: 'var(--text-dark)' }}>Description</div>
          <p style={{ margin: 0, color: 'var(--text-medium)', lineHeight: 1.45 }}>
            {item.description || 'No description provided.'}
          </p>
        </div>

        {/* Identifying Features / Privacy Note */}
        {item.identifying_features ? (
          <div style={{
            padding: '0.7rem 0.9rem',
            borderRadius: '8px',
            backgroundColor: '#f8fafc',
            border: '1px solid var(--border-color)',
            fontSize: '0.82rem',
            marginBottom: '1rem'
          }}>
            <strong>Identifying Features:</strong> {item.identifying_features}
          </div>
        ) : (!isOwnItem && item.type === 'found') ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.65rem 0.9rem',
            borderRadius: '8px',
            backgroundColor: '#f8fafc',
            border: '1px solid var(--border-color)',
            fontSize: '0.78rem',
            color: 'var(--text-medium)',
            marginBottom: '1rem'
          }}>
            <Lock size={15} color="var(--primary-color)" />
            <span>Specific identifying clues are kept private so the finder can verify true ownership.</span>
          </div>
        ) : null}

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          borderTop: '1px solid var(--border-color)',
          paddingTop: '0.95rem'
        }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {onOpenHistory && (
              <button
                onClick={() => {
                  onClose();
                  onOpenHistory(item);
                }}
                className="btn btn-outline"
                style={{ fontSize: '0.85rem' }}
              >
                <Clock size={15} /> Audit Log
              </button>
            )}
            <button onClick={onClose} className="btn btn-outline" style={{ fontSize: '0.85rem' }}>
              Close
            </button>
          </div>

          {isOwnItem ? (
            <button
              onClick={() => {
                onClose();
                setPage('matches');
              }}
              className="btn btn-primary"
              style={{ fontSize: '0.9rem' }}
            >
              <ShieldCheck size={16} /> View Matches <ArrowRight size={15} />
            </button>
          ) : item.status === 'returned' ? (
            <span className="badge badge-success" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              ✔ Item Already Returned
            </span>
          ) : (
            <button
              onClick={handleConnect}
              className={item.type === 'found' ? 'btn btn-primary' : 'btn btn-success'}
              style={{ fontSize: '0.9rem' }}
              disabled={connecting}
            >
              <Send size={15} />
              {connecting
                ? 'Connecting...'
                : item.type === 'found'
                  ? 'This is Mine — Claim & Contact Finder'
                  : 'I Found This — Contact Owner'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
