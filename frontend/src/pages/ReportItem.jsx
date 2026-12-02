import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../utils/api.js';
import InteractiveMap from '../components/InteractiveMap.jsx';
import { Mic, ArrowRight, ArrowLeft, Send, Sparkles, Check, Plus } from 'lucide-react';
import backpackBlue from '../assets/backpack_blue.jpg';
import backpackBlack from '../assets/backpack_black.jpg';

export default function ReportItem() {
  const { user, organizations, currentItemType, setPage } = useApp();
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
  
  const [locationName, setLocationName] = useState('');
  const [latitude, setLatitude] = useState(12.9716);
  const [longitude, setLongitude] = useState(77.5946);
  const [lostFoundDate, setLostFoundDate] = useState(new Date().toISOString().split('T')[0]);
  const [lostFoundTime, setLostFoundTime] = useState('16:00');
  const [orgId, setOrgId] = useState(organizations[0]?.id || '1');

  // Speech Recognition States
  const [isListening, setIsListening] = useState(false);
  const [voiceBanner, setVoiceBanner] = useState('');

  // Handle Multiple Photo Picker
  const handlePhotoAdd = (e) => {
    const files = Array.from(e.target.files);
    setImageFiles(prev => [...prev, ...files]);
    
    // Create preview object URLs
    const newPreviews = files.map(file => URL.createObjectURL(file));
    setImagePreviews(prev => [...prev, ...newPreviews]);
  };

  const handlePhotoRemove = (index) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  // HTML5 Web Speech API Transcription & Custom NLP Entity Extraction
  const startVoiceRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Your browser does not support Speech Recognition. Please try Google Chrome or MS Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceBanner('');
    };

    recognition.onerror = (e) => {
      console.error(e.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = (event) => {
      const speechText = event.results[0][0].transcript;
      setDescription(speechText);
      
      // Execute entity parser
      parseSpeechEntities(speechText);
    };

    recognition.start();
  };

  // Custom NLP Entity Parser logic
  const parseSpeechEntities = (text) => {
    const lower = text.toLowerCase();
    let extractedColor = '';
    let extractedBrand = '';
    let extractedCat = '';
    let extractedLoc = '';

    // 1. Parse Color
    const colors = ['black', 'blue', 'red', 'white', 'silver', 'grey', 'brown', 'navy', 'green', 'yellow'];
    for (const c of colors) {
      if (lower.includes(c)) {
        extractedColor = c.charAt(0).toUpperCase() + c.slice(1);
        setColor(extractedColor);
        break;
      }
    }

    // 2. Parse Brand
    const brands = ['nike', 'adidas', 'apple', 'samsung', 'dell', 'hp', 'lenovo', 'sony', 'casio'];
    for (const b of brands) {
      if (lower.includes(b)) {
        extractedBrand = b.charAt(0).toUpperCase() + b.slice(1);
        setBrand(extractedBrand);
        break;
      }
    }

    // 3. Parse Category
    if (lower.includes('backpack') || lower.includes('bag')) {
      extractedCat = 'Bags';
      setCategory('Bags');
    } else if (lower.includes('phone') || lower.includes('laptop') || lower.includes('mobile') || lower.includes('electronics')) {
      extractedCat = 'Electronics';
      setCategory('Electronics');
    } else if (lower.includes('card') || lower.includes('passport') || lower.includes('document') || lower.includes('id')) {
      extractedCat = 'Documents';
      setCategory('Documents');
    } else if (lower.includes('wallet') || lower.includes('purse')) {
      extractedCat = 'Wallets';
      setCategory('Wallets');
    }

    // 4. Parse Location
    const prepositions = ['near the', 'at the', 'in the', 'on the', 'around the', 'near', 'at', 'in'];
    for (const prep of prepositions) {
      const index = lower.indexOf(prep);
      if (index !== -1) {
        const rawLoc = text.substring(index + prep.length).trim().split('.')[0];
        extractedLoc = rawLoc.charAt(0).toUpperCase() + rawLoc.slice(1);
        setLocationName(extractedLoc);
        break;
      }
    }

    // Trigger feedback banner
    let alertMsg = 'Voice Analyzed! ';
    if (extractedCat) alertMsg += `Category: [${extractedCat}] `;
    if (extractedBrand) alertMsg += `Brand: [${extractedBrand}] `;
    if (extractedColor) alertMsg += `Color: [${extractedColor}] `;
    if (extractedLoc) alertMsg += `Location: [${extractedLoc}] `;
    
    setVoiceBanner(alertMsg === 'Voice Analyzed! ' ? 'Voice text captured. No clear properties matched.' : alertMsg);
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
      formData.append('organization_id', orgId);
      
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
              
              {/* Left Column: 3D visual & Multiple Photo Upload slots */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                backgroundColor: 'var(--bg-app)',
                borderRadius: '16px',
                border: '1px solid var(--border-color)',
                padding: '1.5rem',
                minHeight: '440px',
                justifyContent: 'space-between'
              }}>
                {/* 3D Visual Preview */}
                <div style={{
                  width: '200px',
                  height: '200px',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-md)',
                  backgroundColor: 'white'
                }}>
                  <img 
                    src={category === 'Bags' ? backpackBlue : backpackBlack} 
                    alt="Item Preview" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                  />
                </div>

                {/* Upload Slots */}
                <div style={{ width: '100%', marginTop: '1.5rem' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-medium)', marginBottom: '0.5rem' }}>
                    Upload Photos (Add up to 5 photos)
                  </div>
                  
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {imagePreviews.map((preview, idx) => (
                      <div 
                        key={idx} 
                        style={{
                          width: '70px',
                          height: '70px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          position: 'relative',
                          overflow: 'hidden'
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
                          width: '70px',
                          height: '70px',
                          borderRadius: '8px',
                          border: '2px dashed var(--border-color)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          backgroundColor: 'white',
                          color: 'var(--text-medium)',
                          fontSize: '0.65rem',
                          fontWeight: 600,
                          transition: 'var(--transition-fast)'
                        }}
                        className="hover-card"
                      >
                        <Plus size={16} />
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
                  
                  <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', marginTop: '0.5rem', fontSize: '0.7rem', color: 'var(--text-light)' }}>
                    <span>📁 Clear photos from multiple angles increases match accuracy</span>
                  </div>
                </div>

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
                    placeholder="e.g., Nike Black Backpack" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Brand / Manufacturer (Optional)</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g., Nike" 
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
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
                    disabled={!name || !color}
                  >
                    Next Step <ArrowRight size={16} />
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ================= STEP 2: DESCRIPTION & SPEECH ================= */}
        {step === 2 && (
          <div>
            <h2 style={{ marginBottom: '1rem' }}>Step 2: Description & Photo</h2>
            
            {/* Real speech to text recorder */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8fafc',
              padding: '1rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              marginBottom: '1.5rem'
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-dark)' }}>🎙️ Real Voice-Based Reporting</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-medium)' }}>
                  Speak details like brand, color, category, or location. We'll transcribe and parse them.
                </div>
              </div>
              
              <div style={{ position: 'relative' }}>
                {isListening && (
                  <>
                    <div className="voice-wave-ring" />
                    <div className="voice-wave-ring-delayed" />
                  </>
                )}
                <button 
                  onClick={startVoiceRecording}
                  className="btn btn-primary"
                  style={{
                    width: '45px',
                    height: '45px',
                    borderRadius: '50%',
                    padding: 0,
                    position: 'relative',
                    zIndex: 2,
                    backgroundColor: isListening ? 'var(--danger-color)' : 'var(--primary-color)'
                  }}
                >
                  <Mic size={18} />
                </button>
              </div>
            </div>

            {voiceBanner && (
              <div style={{
                backgroundColor: 'var(--success-light)',
                color: 'var(--success-color)',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1.5rem',
                border: '1px solid #c6f6d5'
              }}>
                <Sparkles size={16} />
                <span>{voiceBanner}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Item Description *</label>
              <textarea 
                className="form-textarea" 
                rows="4" 
                placeholder="Describe how, where or when you lost/found the item. E.g. 'I lost my black backpack with a red keychain near the college library around 4 PM.'"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Special / Identifying Features</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="e.g., Red keychain on zipper, scratch on front" 
                value={identifyingFeatures}
                onChange={(e) => setIdentifyingFeatures(e.target.value)}
              />
            </div>



            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button onClick={() => setStep(1)} className="btn btn-outline">
                <ArrowLeft size={16} /> Back
              </button>
              <button onClick={() => setStep(3)} className="btn btn-primary" disabled={!description}>
                Next Step <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 3: LOCATION & MAP ================= */}
        {step === 3 && (
          <div>
            <h2 style={{ marginBottom: '1rem' }}>Step 3: Location, Time & Map</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Reporting Organization *</label>
                <select className="form-select" value={orgId} onChange={(e) => setOrgId(e.target.value)}>
                  {organizations.map(org => (
                    <option key={org.id} value={org.id}>{org.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Specific Location Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g., Library Second Floor" 
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Leaflet picker map component */}
            <div className="form-group">
              <label className="form-label">Pin Location on Map *</label>
              <InteractiveMap 
                isPicker={true} 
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
                <label className="form-label">Date Lost/Found *</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={lostFoundDate}
                  onChange={(e) => setLostFoundDate(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Approximate Time *</label>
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
              <button onClick={() => setStep(4)} className="btn btn-primary" disabled={!locationName}>
                Next Step <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 4: REVIEW & SUBMIT ================= */}
        {step === 4 && (
          <div>
            <h2 style={{ marginBottom: '1.5rem' }}>Step 4: Review Your Report</h2>
            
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
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>Brand & Color:</span>
                <span>{brand || 'N/A'} / {color}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>Description:</span>
                <span style={{ fontStyle: 'italic', fontSize: '0.9rem' }}>"{description}"</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>Location Details:</span>
                <span>{locationName} (at {organizations.find(o => o.id === parseInt(orgId))?.name})</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>GPS Coordinates:</span>
                <span>{latitude.toFixed(5)}, {longitude.toFixed(5)}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-medium)' }}>Date & Time:</span>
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
