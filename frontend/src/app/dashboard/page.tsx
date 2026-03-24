'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import EventCard from '@/components/EventCard';
import { Calendar, Ticket, Loader2 } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('tickets');
  const [tickets, setTickets] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ticketsRes, eventsRes] = await Promise.all([
          api.get('/tickets/my-tickets'),
          api.get('/events/my-events')
        ]);
        setTickets(ticketsRes.data || []);
        setMyEvents(eventsRes.data || []);
      } catch (error) {
        console.error("Dashboard fetch error", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '100px' }}><Loader2 className="animate-spin" size={40} color="var(--primary-color)" /></div>;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
      <div style={{ marginBottom: '40px' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>Welcome, {user?.name.split(' ')[0]}</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>Manage your tickets and hosted events</p>
      </div>

      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
        <button 
          onClick={() => setActiveTab('tickets')}
          style={{ 
            background: 'none', 
            border: 'none', 
            fontSize: '1.2rem', 
            fontWeight: activeTab === 'tickets' ? 'bold' : 'normal',
            color: activeTab === 'tickets' ? 'var(--primary-color)' : 'var(--text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            position: 'relative'
          }}
        >
          <Ticket size={20} /> My Tickets
          {activeTab === 'tickets' && <div style={{ position: 'absolute', bottom: '-12px', left: 0, right: 0, height: '3px', background: 'var(--primary-color)', borderRadius: '3px' }} />}
        </button>
        <button 
           onClick={() => setActiveTab('events')}
           style={{ 
            background: 'none', 
            border: 'none', 
            fontSize: '1.2rem', 
            fontWeight: activeTab === 'events' ? 'bold' : 'normal',
            color: activeTab === 'events' ? 'var(--primary-color)' : 'var(--text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            position: 'relative'
          }}
        >
          <Calendar size={20} /> Hosted Events
          {activeTab === 'events' && <div style={{ position: 'absolute', bottom: '-12px', left: 0, right: 0, height: '3px', background: 'var(--primary-color)', borderRadius: '3px' }} />}
        </button>
      </div>

      {activeTab === 'tickets' && (
        <div>
          {tickets.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center', background: 'var(--surface-color)', borderRadius: '16px', border: '1px dashed var(--border-color)' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>You haven't bought any tickets yet.</p>
              <button onClick={() => window.location.href='/events'} style={{ padding: '12px 24px', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Explore Events</button>
            </div>
          ) : (
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '30px' }}>
                {tickets.map((t: any) => (
                   <div key={t.id} style={{ background: 'var(--surface-color)', borderRadius: '16px', padding: '20px', border: '1px solid var(--border-color)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                        <span style={{ fontSize: '12px', background: 'var(--bg-color)', padding: '4px 8px', borderRadius: '4px', color: 'var(--text-secondary)' }}>{t.ticket_ref}</span>
                        <span style={{ fontSize: '12px', background: t.status === 'confirmed' ? 'rgba(75, 192, 192, 0.2)' : 'rgba(255, 206, 86, 0.2)', color: t.status === 'confirmed' ? '#4bc0c0' : '#ffce56', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold' }}>
                           {t.status.toUpperCase()}
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 10px 0' }}>Ticket to Event</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>{t.ticket_type === 'paid' ? 'Paid Ticket' : 'Free Entry'}</p>
                      
                      {t.qr_code && (
                         <div style={{ background: 'white', padding: '10px', borderRadius: '8px', display: 'inline-block' }}>
                           <img src={t.qr_code} alt="QR Code" style={{ width: '120px', height: '120px' }} />
                         </div>
                      )}
                   </div>
                ))}
             </div>
          )}
        </div>
      )}

      {activeTab === 'events' && (
        <div>
          {myEvents.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center', background: 'var(--surface-color)', borderRadius: '16px', border: '1px dashed var(--border-color)' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>You haven't hosted any events yet.</p>
              <button onClick={() => window.location.href='/create-event'} style={{ padding: '12px 24px', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Create Event</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '30px' }}>
              {myEvents.map((event: any) => (
                <div key={event.id} onClick={() => window.location.href=`/manage/${event.slug}`} style={{ cursor: 'pointer' }}>
                  <EventCard event={event} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
