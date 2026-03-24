'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CreateEvent() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    is_online: false,
    cover_image: '',
    is_paid: false,
    ticket_price: 0,
    max_seats: 0
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const target = e.target as HTMLInputElement;
      setFormData({ ...formData, [name]: target.checked });
    } else if (type === 'number') {
      setFormData({ ...formData, [name]: parseFloat(value) || 0 });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Create date object (combine date and time simply)
      const submitData = {
        ...formData,
        date: new Date(formData.date).toISOString() // Valid ISO string
      };

      const res = await api.post('/events', submitData);
      router.push(`/manage/${res.data.slug}`);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create event');
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '40px 20px', paddingBottom: '100px' }}>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '30px' }}>Create New Event</h1>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ background: 'var(--surface-color)', padding: '40px', borderRadius: '16px', border: '1px solid var(--border-color)' }}
      >
        {error && <div style={{ background: 'rgba(255,101,132,0.1)', color: '#ff6584', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px', textAlign: 'center' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Event Title</label>
            <input required type="text" name="title" value={formData.title} onChange={handleChange} placeholder="e.g. Next.js Developer Meetup" style={{ width: '100%', padding: '14px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white', fontSize: '16px' }} />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Description</label>
            <textarea required name="description" value={formData.description} onChange={handleChange} placeholder="Describe your event..." rows={5} style={{ width: '100%', padding: '14px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white', fontSize: '16px', resize: 'vertical' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Date</label>
              <input required type="date" name="date" value={formData.date} onChange={handleChange} style={{ width: '100%', padding: '14px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white', fontSize: '16px', colorScheme: 'dark' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Time</label>
              <input required type="time" name="time" value={formData.time} onChange={handleChange} style={{ width: '100%', padding: '14px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white', fontSize: '16px', colorScheme: 'dark' }} />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--bg-color)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <input type="checkbox" id="is_online" name="is_online" checked={formData.is_online} onChange={handleChange} style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color)', cursor: 'pointer' }} />
            <label htmlFor="is_online" style={{ cursor: 'pointer', fontSize: '16px' }}>This is an online event</label>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>{formData.is_online ? 'Meeting URL (Zoom, Google Meet)' : 'Physical Address'}</label>
            <input required type="text" name="location" value={formData.location} onChange={handleChange} placeholder={formData.is_online ? 'https://zoom.us/...' : '123 Main St...'} style={{ width: '100%', padding: '14px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white', fontSize: '16px' }} />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Cover Image URL (Optional)</label>
            <input type="url" name="cover_image" value={formData.cover_image} onChange={handleChange} placeholder="https://images.unsplash.com/..." style={{ width: '100%', padding: '14px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white', fontSize: '16px' }} />
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '10px 0' }} />

          <h3 style={{ fontSize: '1.2rem', margin: '0' }}>Ticketing & Capacity</h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--bg-color)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <input type="checkbox" id="is_paid" name="is_paid" checked={formData.is_paid} onChange={handleChange} style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color)', cursor: 'pointer' }} />
            <label htmlFor="is_paid" style={{ cursor: 'pointer', fontSize: '16px' }}>This is a paid event</label>
          </div>

          {formData.is_paid && (
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Ticket Price ($ USD)</label>
              <input type="number" name="ticket_price" value={formData.ticket_price} onChange={handleChange} min="1" step="0.50" style={{ width: '100%', padding: '14px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white', fontSize: '16px' }} />
            </div>
          )}

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Total Capacity <span style={{ color: 'var(--primary-color)' }}>(0 for unlimited)</span></label>
            <input type="number" name="max_seats" value={formData.max_seats} onChange={handleChange} min="0" style={{ width: '100%', padding: '14px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white', fontSize: '16px' }} />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            style={{ width: '100%', padding: '16px', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '1.2rem', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '20px' }}
          >
            {loading ? <Loader2 className="animate-spin" size={24} /> : 'Publish Event'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
