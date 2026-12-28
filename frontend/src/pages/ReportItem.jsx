import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import InteractiveMap from '../components/InteractiveMap.jsx';
import { ArrowRight, ArrowLeft, Check, Plus, Search as SearchIcon, MapPin, UploadCloud } from 'lucide-react';

export default function ReportItem() {
  const { currentItemType, setPage } = useApp();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form States
  const [category, setCategory] = useState('Bags');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  
  const [description, setDescription] = useState('');
  const [identifyingFeatures, setIdentifyingFeatures] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  
  const [locationName, setLocationName] = useState('');
  const [latitude, setLatitude] = useState(12.9716);
  const [longitude, setLongitude] = useState(77.5946);
  const [mapFocusCoords, setMapFocusCoords] = useState(null);
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');
  const [lostFoundDate, setLostFoundDate] = useState(new Date().toISOString().split('T')[0]);
  const [lostFoundTime, setLostFoundTime] = useState('16:00');

  const isLost = currentItemType === 'lost';
  const isDocOrCard = category === 'Documents' || category === 'Cards';
  const MIN_DESC_WORDS = 10;
  const MAX_DESC_WORDS = 50;
  const descWordCount = description.trim() ? description.trim().split(/\s+/).length : 0;
  const isDescValid = descWordCount >= MIN_DESC_WORDS && descWordCount <= MAX_DESC_WORDS;

  // Reset wizard cleanly when switching between Report Lost and Report Found
  useEffect(() => {
    setStep(1);
    setCategory('Bags');
    setName('');
    setBrand('');
    setColor('');
    setDescription('');
    setIdentifyingFeatures('');
    setImageFiles([]);
    setImagePreviews([]);
    setLocationName('');
    setMapFocusCoords(null);
    setLocationSuggestions([]);
    setGeoMessage('');
  }, [currentItemType]);

  // Handle Multiple Photo Picker & Drag-and-Drop (max 5 images)
  const appendImageFiles = (fileList) => {
    const validImages = Array.from(fileList).filter(f => f.type.startsWith('image/'));
    if (validImages.length === 0) return;

    const remainingSlots = Math.max(0, 5 - imageFiles.length);
    const filesToAdd = validImages.slice(0, remainingSlots);
    if (filesToAdd.length === 0) return;

    setImageFiles(prev => [...prev, ...filesToAdd]);
    const newPreviews = filesToAdd.map(file => URL.createObjectURL(file));
    setImagePreviews(prev => [...prev, ...newPreviews]);
  };

  const handlePhotoAdd = (e) => {
    appendImageFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    appendImageFiles(e.dataTransfer.files);
  };

  const handlePhotoRemove = (index) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  // Search places via OpenStreetMap Nominatim (free, no API key required)
  const fetchLocationSuggestions = async (queryText, autoMoveFirst = false) => {
    const q = queryText.trim();
    if (q.length < 2) {
      setLocationSuggestions([]);
      setGeoMessage('');
      return;
    }

    setGeoLoading(true);
    setGeoMessage('');
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('Geocoding lookup failed');
      const results = await res.json();

      if (results.length === 0) {
        setLocationSuggestions([]);
        if (autoMoveFirst) {
          setGeoMessage('No exact match found on map — you can click anywhere on the map to pin it.');
        }
        return;
      }

      if (autoMoveFirst) {
        const first = results[0];
        const lat = parseFloat(first.lat);
        const lng = parseFloat(first.lon);
        setLatitude(lat);
        setLongitude(lng);
        setMapFocusCoords({ lat, lng, zoom: 16 });
        setLocationSuggestions(results);
      } else {
        setLocationSuggestions(results);
      }
    } catch {
      if (autoMoveFirst) {
        setGeoMessage('Could not search map right now — please click directly on the map to pin.');
      }
    } finally {
      setGeoLoading(false);
    }
  };

  // Debounced live location suggestions while typing in Step 3
  useEffect(() => {
    if (step !== 3) return;
    const trimmed = locationName.trim();
    if (trimmed.length < 3) {
      setLocationSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      fetchLocationSuggestions(trimmed, false);
    }, 600);
    return () => clearTimeout(timer);
  }, [locationName, step]);

  const handleSelectSuggestion = (place) => {
    const lat = parseFloat(place.lat);
    const lng = parseFloat(place.lon);
    const shortName = place.display_name.split(',').slice(0, 3).join(', ');
    setLocationName(shortName);
    setLatitude(lat);
    setLongitude(lng);
    setMapFocusCoords({ lat, lng, zoom: 16 });
    setLocationSuggestions([]);
    setGeoMessage('');
  };

  // Submit form data multipart request
  const handleSubmit = async () => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('type', currentItemType);
      formData.append('category', category);
      formData.append('name', name);
      formData.append('brand', brand);
      formData.append('color', color);
      formData.append('description', description);
      formData.append('identifying_features', identifyingFeatures);
      formData.append('location_name', locationName);
      formData.append('latitude', latitude);
      formData.append('longitude', longitude);
      formData.append('lost_found_date', lostFoundDate);
      formData.append('lost_found_time', lostFoundTime);
      
      imageFiles.forEach(file => {
        formData.append('image', file);
      });

      await api.createReport(formData);
      alert(`${currentItemType === 'lost' ? 'Lost' : 'Found'} report submitted successfully!`);
      setPage('dashboard');
    } catch (err) {
      console.error(err);
      alert('Error creating report: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      {/* Report Mode Banner (Lost vs Found) */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
        padding: '0.9rem 1.25rem',
        borderRadius: '12px',
        marginBottom: '1.5rem',
        backgroundColor: isLost ? '#fef2f2' : '#ecfdf5',
        border: `1px solid ${isLost ? '#fecaca' : '#a7f3d0'}`
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.3rem', color: isLost ? '#b91c1c' : '#047857' }}>
            {isLost ? 'Report Lost Item' : 'Report Found Item'}
          </h1>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-medium)', marginTop: '0.15rem' }}>
            {isLost
              ? 'Share details and ownership proof so finders can match and return your item.'
              : 'Share what you found while keeping secret verification clues private.'}
          </p>
        </div>
        <span className={`badge ${isLost ? 'badge-danger' : 'badge-success'}`}>
          {isLost ? 'Lost Report' : 'Found Report'}
        </span>
      </div>
      
      {/* Step Progress indicators (Frames 4-7) */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '2.5rem',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '1rem'
      }}>
        {['1. Item Details', '2. Description', '3. Location & Time', '4. Review & Submit'].map((label, idx) => {
          const stepNum = idx + 1;
          const isActive = step === stepNum;
          const isDone = step > stepNum;
          return (
            <div key={label} style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: isActive ? 'var(--primary-color)' : isDone ? 'var(--success-color)' : 'var(--text-light)',
              fontWeight: isActive || isDone ? 700 : 500,
              fontSize: '0.9rem'
            }}>
              <span style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: isActive ? 'var(--primary-light)' : isDone ? 'var(--success-light)' : 'var(--bg-app)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                border: isActive ? '1px solid var(--primary-color)' : 'none'
              }}>
                {isDone ? <Check size={14} /> : stepNum}
              </span>
              <span>{label}</span>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ padding: '2.5rem 2rem' }}>
        
        {/* ================= STEP 1: ITEM DETAILS ================= */}
        {step === 1 && (
          <div>
            <h2 style={{ marginBottom: '1.5rem' }}>Step 1: Core Item Details</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', alignItems: 'center' }}>
              
              {/* Left Column: Modern Drag & Drop Photo Upload Card */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  backgroundColor: '#f8fafc',
                  borderRadius: '16px',
                  border: isDragging ? '2px dashed #2563eb' : '1px solid #e2e8f0',
                  padding: '1.25rem',
                  minHeight: '360px',
                  justifyContent: 'space-between',
                  transition: 'var(--transition-fast)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-medium)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Item Photo
                  </span>
                  <span
                    className={`badge ${currentItemType === 'lost' ? 'badge-danger' : 'badge-success'}`}
                    style={{ fontSize: '0.68rem' }}
                  >
                    {currentItemType === 'lost' ? 'Lost • Optional' : 'Found • Recommended'}
                  </span>
                </div>

                {imagePreviews.length === 0 ? (
                  <label style={{
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    gap: '0.65rem',
                    padding: '2rem 1.25rem',
                    borderRadius: '12px',
                    border: isDragging ? '2px dashed #2563eb' : '2px dashed #cbd5e1',
                    backgroundColor: isDragging ? '#eff6ff' : '#ffffff',
                    cursor: 'pointer',
                    transition: 'var(--transition-fast)'
                  }}>
                    <div style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '50%',
                      backgroundColor: currentItemType === 'lost' ? '#fef2f2' : '#ecfdf5',
                      color: currentItemType === 'lost' ? '#dc2626' : '#059669',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <UploadCloud size={26} />
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-dark)' }}>
                      {currentItemType === 'lost'
                        ? 'Add old photo (Optional)'
                        : 'Drop found item photo here'}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-medium)', maxWidth: '240px', lineHeight: 1.45 }}>
                      {currentItemType === 'lost'
                        ? 'Have a gallery or reference photo? Drag & drop or click to attach.'
                        : 'Click to browse or drag & drop clear photos so the owner can recognize it.'}
                    </p>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      color: '#64748b',
                      padding: '0.25rem 0.7rem',
                      borderRadius: '9999px',
                      border: '1px solid #e2e8f0',
                      backgroundColor: '#f8fafc'
                    }}>
                      JPG • PNG • WEBP (Max 5)
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handlePhotoAdd}
                      style={{ display: 'none' }}
                    />
                  </label>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flexGrow: 1, justifyContent: 'space-between' }}>
                    <div style={{
                      width: '100%',
                      height: '210px',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      border: '1px solid #e2e8f0',
                      backgroundColor: '#ffffff',
                      padding: '0.35rem'
                    }}>
                      <img
                        src={imagePreviews[0]}
                        alt="Item Preview"
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {imagePreviews.map((preview, idx) => (
                        <div
                          key={idx}
                          style={{
                            width: '64px',
                            height: '64px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            position: 'relative',
                            overflow: 'hidden',
                            backgroundColor: '#ffffff'
                          }}
                        >
                          <img src={preview} alt="Upload Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <button
                            type="button"
                            onClick={() => handlePhotoRemove(idx)}
                            style={{
                              position: 'absolute',
                              top: '2px',
                              right: '2px',
                              width: '16px',
                              height: '16px',
                              borderRadius: '50%',
                              backgroundColor: 'rgba(239, 68, 68, 0.9)',
                              color: 'white',
                              border: 'none',
                              fontSize: '0.6rem',
                              fontWeight: 'bold',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer'
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      ))}

                      {imagePreviews.length < 5 && (
                        <label
                          style={{
                            width: '64px',
                            height: '64px',
                            borderRadius: '8px',
                            border: '2px dashed #cbd5e1',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            backgroundColor: '#ffffff',
                            color: 'var(--text-medium)',
                            fontSize: '0.65rem',
                            fontWeight: 600
                          }}
                        >
                          <Plus size={15} />
                          <span>Add More</span>
                          <input
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={handlePhotoAdd}
                            style={{ display: 'none' }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Inputs */}
              <div>
                <div className="form-group">
                  <label className="form-label">Item Category *</label>
                  <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Bags">Bags / Backpacks</option>
                    <option value="Electronics">Electronics (Phones, Laptops, Accessories)</option>
                    <option value="Documents">Official Documents & Passports</option>
                    <option value="Wallets">Wallets & Purses</option>
                    <option value="Cards">Bank Cards / College IDs</option>
                    <option value="Keys">Keys</option>
                    <option value="Clothing">Clothing & Accessories</option>
                    <option value="Other">Other Items</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Item Name *</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder={isDocOrCard ? 'e.g., Aadhaar Card / College ID' : 'e.g., Nike Black Backpack'} 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">
                      {isDocOrCard ? 'Issuing Authority / Document Type *' : 'Brand / Manufacturer *'}
                    </label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder={isDocOrCard ? 'e.g., UIDAI / Aadhaar, SBI' : 'e.g., Nike'} 
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Primary Color *</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g., Black" 
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
                  <button 
                    onClick={() => setStep(2)} 
                    className="btn btn-primary"
                    disabled={!name.trim() || !brand.trim() || !color.trim()}
                  >
                    Next Step <ArrowRight size={16} />
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ================= STEP 2: DESCRIPTION & DETAILS ================= */}
        {step === 2 && (
          <div>
            <h2 style={{ marginBottom: '1.25rem' }}>
              {isLost ? 'Step 2: How & What Was Lost' : 'Step 2: Found Item Condition & Clues'}
            </h2>

            <div className="form-group">
              <label className="form-label">
                {isLost ? 'Describe How You Lost It *' : 'Visible Description of Found Item *'}
              </label>
              <textarea 
                className="form-textarea" 
                rows="4" 
                placeholder={
                  isLost
                    ? "e.g., I lost my black Nike backpack with a laptop sleeve near the college library reading room around 4 PM."
                    : "e.g., Found a black Nike backpack near the college library steps around 4:20 PM in good condition."
                }
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                marginTop: '0.35rem',
                fontSize: '0.75rem',
                fontWeight: 600
              }}>
                <span style={{
                  color: descWordCount === 0
                    ? 'var(--text-medium)'
                    : descWordCount < MIN_DESC_WORDS
                      ? '#d97706'
                      : descWordCount > MAX_DESC_WORDS
                        ? 'var(--danger-color)'
                        : '#059669'
                }}>
                  {descWordCount === 0
                    ? `Write between ${MIN_DESC_WORDS} and ${MAX_DESC_WORDS} words.`
                    : descWordCount < MIN_DESC_WORDS
                      ? `Add ${MIN_DESC_WORDS - descWordCount} more word${MIN_DESC_WORDS - descWordCount === 1 ? '' : 's'} (minimum ${MIN_DESC_WORDS}).`
                      : descWordCount > MAX_DESC_WORDS
                        ? `Too long — please keep within ${MAX_DESC_WORDS} words.`
                        : `✔ Good description (${descWordCount} words).`}
                </span>
                <span style={{
                  color: descWordCount > MAX_DESC_WORDS ? 'var(--danger-color)' : 'var(--text-medium)',
                  whiteSpace: 'nowrap'
                }}>
                  {descWordCount} / {MAX_DESC_WORDS} words
                </span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                {isLost
                  ? 'Proof of Ownership Clues (Only you & the finder verify this) *'
                  : 'Hidden Verification Clues (Kept private from public feed) *'}
              </label>
              <input 
                type="text" 
                className="form-input" 
                placeholder={
                  isLost
                    ? "e.g., Red keychain inside front pocket, name written inside, last 4 digits"
                    : "e.g., What is inside, sticker color, keychain — hidden so only the real owner can name it"
                }
                value={identifyingFeatures}
                onChange={(e) => setIdentifyingFeatures(e.target.value)}
                required
              />
              <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)', marginTop: '0.35rem' }}>
                {isLost
                  ? 'Add details only the real owner knows to prove ownership when claiming.'
                  : 'Other users cannot see this on the public Dashboard—only the true owner will know it.'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button onClick={() => setStep(1)} className="btn btn-outline">
                <ArrowLeft size={16} /> Back
              </button>
              <button onClick={() => setStep(3)} className="btn btn-primary" disabled={!isDescValid || !identifyingFeatures.trim()}>
                Next Step <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 3: LOCATION & MAP ================= */}
        {step === 3 && (
          <div>
            <h2 style={{ marginBottom: '1rem' }}>
              {isLost ? 'Step 3: Where & When You Lost It' : 'Step 3: Where & When You Found It'}
            </h2>
            
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">
                {isLost ? 'Where did you lose / last see it? *' : 'Where did you find it? *'}
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: '1 1 240px' }}>
                  <SearchIcon size={15} color="var(--text-light)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g., RNSIT Bengaluru, Majestic Metro, Indiranagar" 
                    value={locationName}
                    onChange={(e) => {
                      setLocationName(e.target.value);
                      setGeoMessage('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        fetchLocationSuggestions(locationName, true);
                      }
                    }}
                    required
                    style={{ paddingLeft: '2.1rem' }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => fetchLocationSuggestions(locationName, true)}
                  className="btn btn-outline"
                  style={{ whiteSpace: 'nowrap', backgroundColor: '#ffffff' }}
                  disabled={geoLoading || locationName.trim().length < 2}
                >
                  <MapPin size={15} /> {geoLoading ? 'Searching...' : 'Find on Map'}
                </button>
              </div>

              {geoMessage && (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)', marginTop: '0.35rem' }}>
                  {geoMessage}
                </div>
              )}

              {locationSuggestions.length > 0 && (
                <div style={{
                  marginTop: '0.4rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  boxShadow: 'var(--shadow-md)',
                  maxHeight: '185px',
                  overflowY: 'auto'
                }}>
                  {locationSuggestions.map(place => (
                    <button
                      key={place.place_id}
                      type="button"
                      onClick={() => handleSelectSuggestion(place)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '0.55rem 0.85rem',
                        border: 'none',
                        borderBottom: '1px solid #f1f5f9',
                        background: 'none',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        color: 'var(--text-dark)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.45rem'
                      }}
                    >
                      <MapPin size={14} color="var(--primary-color)" style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{place.display_name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Leaflet picker map component */}
            <div className="form-group">
              <label className="form-label">Pin Location on Map *</label>
              <InteractiveMap 
                isPicker={true} 
                selectedCoords={mapFocusCoords}
                onLocationSelect={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }} 
              />
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-medium)' }}>
                <span>Lat: {latitude.toFixed(5)}</span>
                <span>Lng: {longitude.toFixed(5)}</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
              <div className="form-group">
                <label className="form-label">
                  {currentItemType === 'lost' ? 'Date Lost *' : 'Date Found *'}
                </label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={lostFoundDate}
                  onChange={(e) => setLostFoundDate(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">
                  {isLost ? 'Time Lost *' : 'Time Found *'}
                </label>
                <input 
                  type="time" 
                  className="form-input" 
                  value={lostFoundTime}
                  onChange={(e) => setLostFoundTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button onClick={() => setStep(2)} className="btn btn-outline">
                <ArrowLeft size={16} /> Back
              </button>
              <button onClick={() => setStep(4)} className="btn btn-primary" disabled={!locationName.trim()}>
                Next Step <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 4: REVIEW & SUBMIT ================= */}
        {step === 4 && (
          <div>
            <h2 style={{ marginBottom: '1.5rem' }}>
              {isLost ? 'Step 4: Review Lost Item Report' : 'Step 4: Review Found Item Report'}
            </h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>Report Type:</span>
                <span style={{ textTransform: 'capitalize', fontWeight: 700, color: currentItemType === 'lost' ? 'var(--danger-color)' : 'var(--success-color)' }}>
                  {currentItemType} Item
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>Item Name:</span>
                <span style={{ fontWeight: 700 }}>{name} ({category})</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>
                  {isDocOrCard ? 'Issuer / Doc Type & Color:' : 'Brand & Color:'}
                </span>
                <span>{brand || 'N/A'} / {color}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>Description:</span>
                <span style={{ fontStyle: 'italic', fontSize: '0.9rem' }}>"{description}"</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>Location:</span>
                <span>{locationName}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>GPS Coordinates:</span>
                <span>{latitude.toFixed(5)}, {longitude.toFixed(5)}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>
                  {isLost ? 'Date Lost & Time:' : 'Date Found & Time:'}
                </span>
                <span>{lostFoundDate} at {lostFoundTime}</span>
              </div>

              {imagePreviews.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', paddingBottom: '0.75rem' }}>
                  <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>Photo Attachments:</span>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {imagePreviews.map((preview, idx) => (
                      <img 
                        key={idx} 
                        src={preview} 
                        alt={`Review ${idx + 1}`} 
                        style={{ width: '80px', height: '80px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--border-color)' }} 
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button onClick={() => setStep(3)} className="btn btn-outline" disabled={loading}>
                <ArrowLeft size={16} /> Back
              </button>
              <button onClick={handleSubmit} className="btn btn-success" style={{ padding: '0.75rem 2rem' }} disabled={loading}>
                {loading ? 'Submitting...' : 'Submit Report ✔'}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
