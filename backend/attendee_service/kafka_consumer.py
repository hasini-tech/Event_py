"""
Attendee Service — Kafka Consumer.
Listens to 'ticket.purchased' and auto-creates Attendee records.
"""
import asyncio, logging, sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from shared.kafka_client import get_consumer, TOPICS
from shared.database import SessionLocal
from .models import Attendee

logger = logging.getLogger(__name__)


async def consume_ticket_purchased():
    logger.info("🎧 Attendee Service: listening on 'ticket.purchased'")
    consumer = None
    while True:
        try:
            consumer = await get_consumer(TOPICS["TICKET_PURCHASED"], group_id="attendee-service-tickets")
            async for msg in consumer:
                data = msg.value
                logger.info(f"📨 ticket.purchased received: {data}")
                db = SessionLocal()
                try:
                    existing = db.query(Attendee).filter(
                        Attendee.ticket_id == data.get("ticket_id")
                    ).first()
                    if not existing:
                        attendee = Attendee(
                            event_id=data["event_id"],
                            user_id=data["user_id"],
                            ticket_id=data["ticket_id"],
                        )
                        db.add(attendee)
                        db.commit()
                        logger.info(f"✅ Attendee record created for ticket {data['ticket_id']}")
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
