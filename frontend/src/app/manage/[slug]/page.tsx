'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { Loader2, Users, Download, QrCode } from 'lucide-react';
import { format } from 'date-fns';

export default function ManageEvent() {
  const { slug } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  
  const [event, setEvent] = useState<any>(null);
  const [attendees, setAttendees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchEventData = async () => {
      try {
        // Fetch event details
        const eventRes = await api.get(`/events/${slug}`);
        const eventData = eventRes.data;
        setEvent(eventData);

        // Verify host
        if (eventData.host_id !== user?.id) {
          router.push('/dashboard');
          return;
        }

        // Fetch attendees for this event
        const attendeesRes = await api.get(`/attendees/event/${eventData.id}`);
        setAttendees(attendeesRes.data || []);
      } catch (err) {
        setError('Failed to load event data');
      } finally {
        setLoading(false);
      }
    };
    
    if (user && slug) {
      fetchEventData();
    }
  }, [slug, user, router]);

  const handleExportCSV = async () => {
    try {
      const res = await api.get(`/attendees/export/${event.id}`);
      const data = res.data.data;
      
      if (data.length === 0) return alert('No attendees to export');

      // Simple JSON to CSV conversion
      const header = Object.keys(data[0]).join(',');
      const rows = data.map((obj: any) => Object.values(obj).join(',')).join('\n');
      const csv = `${header}\n${rows}`;

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event.slug}-attendees.csv`;
      a.click();
    } catch (err) {
      alert('Failed to export CSV');
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '100px' }}><Loader2 className="animate-spin" size={40} color="var(--primary-color)" /></div>;
  if (error || !event) return <div style={{ textAlign: 'center', padding: '100px', color: '#ff6584' }}>{error || 'Event not found'}</div>;

  const checkedInCount = attendees.filter((a: any) => a.checked_in).length;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '40px' }}>
        <div>
          <span style={{ fontSize: '12px', background: 'rgba(108, 99, 255, 0.1)', color: 'var(--primary-color)', padding: '6px 12px', borderRadius: '20px', fontWeight: 'bold', marginBottom: '10px', display: 'inline-block' }}>HOST DASHBOARD</span>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>{event.title}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>{format(new Date(event.date), 'MMMM d, yyyy')} • {event.time}</p>
        </div>
        <button 
          onClick={() => router.push(`/check-in/${event.slug}`)}
          style={{ padding: '12px 24px', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <QrCode size={20} /> Open Scanner
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '40px' }}>
        <div style={{ background: 'var(--surface-color)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>Total Sold</h3>
          <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{event.max_seats === 0 ? attendees.length : event.max_seats - event.seats_left}</div>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '5px' }}>{event.max_seats > 0 ? `out of ${event.max_seats} capacity` : 'Unlimited ticket capacity'}</p>
        </div>
        <div style={{ background: 'var(--surface-color)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>Checked In</h3>
          <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{checkedInCount}</div>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '5px' }}>{attendees.length > 0 ? `${Math.round((checkedInCount / attendees.length) * 100)}% of confirmed attendees` : '0%'}</p>
        </div>
        <div style={{ background: 'var(--surface-color)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>Gross Revenue</h3>
          <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#4bc0c0' }}>${(attendees.length * event.ticket_price).toFixed(2)}</div>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '5px' }}>From paid tickets</p>
        </div>
      </div>

      <div style={{ background: 'var(--surface-color)', borderRadius: '16px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
        <div style={{ padding: '24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}><Users size={24} color="var(--primary-color)" /> Attendee List</h2>
          <button 
            onClick={handleExportCSV}
            style={{ padding: '8px 16px', background: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}
          >
            <Download size={16} /> Export CSV
          </button>
        </div>
        
        {attendees.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>No attendees registered yet.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'var(--bg-color)' }}>
                  <th style={{ padding: '16px 24px', fontWeight: 'normal', color: 'var(--text-secondary)' }}>Attendee ID (User)</th>
                  <th style={{ padding: '16px 24px', fontWeight: 'normal', color: 'var(--text-secondary)' }}>Ticket ID</th>
                  <th style={{ padding: '16px 24px', fontWeight: 'normal', color: 'var(--text-secondary)' }}>Status</th>
                  <th style={{ padding: '16px 24px', fontWeight: 'normal', color: 'var(--text-secondary)' }}>Check-in Time</th>
                </tr>
              </thead>
              <tbody>
                {attendees.map((attendee: any, idx: number) => (
                  <tr key={attendee.id} style={{ borderBottom: idx !== attendees.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                    <td style={{ padding: '16px 24px', fontSize: '14px' }}>{attendee.user_id.substring(0, 8)}...</td>
                    <td style={{ padding: '16px 24px', fontFamily: 'monospace', fontSize: '14px' }}>{attendee.ticket_id.substring(0, 8)}...</td>
                    <td style={{ padding: '16px 24px' }}>
                      <span style={{ fontSize: '12px', background: attendee.checked_in ? 'rgba(75, 192, 192, 0.2)' : 'rgba(255, 206, 86, 0.2)', color: attendee.checked_in ? '#4bc0c0' : '#ffce56', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold' }}>
                        {attendee.checked_in ? 'CHECKED IN' : 'CONFIRMED'}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                      {attendee.checked_in_at ? format(new Date(attendee.checked_in_at), 'MMM d, h:mm a') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
