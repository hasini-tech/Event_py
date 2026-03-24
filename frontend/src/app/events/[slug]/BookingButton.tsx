'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { Loader2 } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_KEY || '');

interface BookingButtonProps {
  event: any;
}

export default function BookingButton({ event }: BookingButtonProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const isSoldOut = event.max_seats > 0 && event.seats_left <= 0;
  const isHost = user && user.id === event.host_id;

  const handleBooking = async () => {
    if (!user) {
      router.push(`/login?redirect=/events/${event.slug}`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Step 1: Book the ticket (generates ticket_ref and handles logic)
      const res = await api.post('/tickets/book', { event_id: event.id });
      const ticket = res.data;

      // Step 2: If paid, create Stripe session and redirect
      if (event.is_paid) {
        const payRes = await api.post('/payments/create-session', {
          eventId: event.id,
          ticketId: ticket.ticket_ref, // Passed to match backend expectation (we renamed it to ticket_ref)
          ticket_ref: ticket.ticket_ref,
          amount: event.ticket_price,
          eventTitle: event.title,
        });
        
        if (payRes.data.url) {
          window.location.href = payRes.data.url;
          return; // Wait for redirect
        }
      }

      // If free, show success
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.response?.data?.message || 'Failed to book ticket');
    } finally {
      setLoading(false);
    }
  };

  if (isHost) {
    return (
      <button 
        onClick={() => router.push(`/manage/${event.slug}`)}
        style={{ width: '100%', padding: '16px', background: 'transparent', color: 'var(--text-primary)', border: '2px solid var(--border-color)', borderRadius: '12px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer' }}
      >
        Manage Event
      </button>
    );
  }

  if (success) {
    return (
      <button disabled style={{ width: '100%', padding: '16px', background: '#4bc0c0', color: 'white', border: 'none', borderRadius: '12px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'default' }}>
        Ticket Confirmed!
      </button>
    );
  }

  return (
    <>
      {error && <div style={{ color: '#ff6584', fontSize: '14px', marginBottom: '10px', textAlign: 'center' }}>{error}</div>}
      <button 
        onClick={handleBooking}
        disabled={loading || isSoldOut}
        style={{ 
          width: '100%', 
          padding: '16px', 
          background: isSoldOut ? 'var(--border-color)' : 'var(--primary-color)', 
          color: isSoldOut ? 'var(--text-secondary)' : 'white', 
          border: 'none', 
          borderRadius: '12px', 
          fontSize: '1.1rem', 
          fontWeight: 'bold', 
          cursor: (loading || isSoldOut) ? 'not-allowed' : 'pointer',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        {loading ? <Loader2 className="animate-spin" size={24} /> : isSoldOut ? 'Sold Out' : 'Get Tickets'}
      </button>
    </>
  );
}
