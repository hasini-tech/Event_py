"""
Ticket Service — Kafka Consumer.
Listens to 'payment.success' and confirms the ticket automatically.
This runs as a background task inside the FastAPI lifespan.
"""
import asyncio
import logging
import sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from shared.kafka_client import get_consumer, TOPICS
from shared.database import SessionLocal
from .models import Ticket

logger = logging.getLogger(__name__)


async def consume_payment_success():
    """
    Listens for payment.success messages and updates ticket status to confirmed.
    Runs indefinitely as a background asyncio task.
    """
    logger.info("🎧 Ticket Service Kafka consumer starting — listening on 'payment.success'")
    consumer = None
    while True:
        try:
            consumer = await get_consumer(
                TOPICS["PAYMENT_SUCCESS"],
                group_id="ticket-service-payment"
            )
            async for msg in consumer:
                data = msg.value
                logger.info(f"📨 Received payment.success: {data}")
                ticket_ref = data.get("ticket_ref")
                if not ticket_ref:
                    await consumer.commit()
                    continue

                db = SessionLocal()
                try:
                    ticket = db.query(Ticket).filter(Ticket.ticket_ref == ticket_ref).first()
                    if ticket:
                        ticket.status = "confirmed"
                        ticket.payment_status = "completed"
                        ticket.ticket_type = "paid"
                        db.commit()
                        logger.info(f"✅ Ticket {ticket_ref} confirmed after payment")
                    else:
                        logger.warning(f"⚠️ Ticket not found for ref: {ticket_ref}")
                finally:
                    db.close()

                await consumer.commit()

        except Exception as e:
            logger.error(f"❌ Kafka consumer error: {e}. Retrying in 5s...")
            await asyncio.sleep(5)
        finally:
            if consumer:
                try:
                    await consumer.stop()
                except Exception:
                    pass
