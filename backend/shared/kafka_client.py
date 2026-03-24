"""
Shared Kafka client helpers.
Uses aiokafka for async producer/consumer operations.
"""
import os
import json
import asyncio
import logging
from aiokafka import AIOKafkaProducer, AIOKafkaConsumer
from aiokafka.errors import KafkaConnectionError
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")

# ── Kafka Topics ────────────────────────────────────────────────────────────────
TOPICS = {
    "TICKET_PURCHASED": "ticket.purchased",
    "PAYMENT_SUCCESS": "payment.success",
    "PAYMENT_FAILED": "payment.failed",
    "EVENT_CREATED": "event.created",
    "ATTENDEE_CHECKED_IN": "attendee.checked_in",
    "NOTIFICATION_EMAIL": "notification.email",
}


# ── Producer ────────────────────────────────────────────────────────────────────
async def get_producer() -> AIOKafkaProducer:
    producer = AIOKafkaProducer(
        bootstrap_servers=KAFKA_BOOTSTRAP,
        value_serializer=lambda v: json.dumps(v).encode("utf-8"),
        acks="all",  # Wait for all replicas — no message loss
        retry_backoff_ms=200,
    )
    await producer.start()
    return producer


async def publish_event(topic: str, payload: dict, retries: int = 3):
    """Publish a message to a Kafka topic with retry logic."""
    for attempt in range(retries):
        try:
            producer = await get_producer()
            try:
                await producer.send_and_wait(topic, payload)
                logger.info(f"✅ Published to {topic}: {payload}")
                return
            finally:
                await producer.stop()
        except KafkaConnectionError as e:
            logger.warning(f"⚠️ Kafka publish attempt {attempt + 1} failed: {e}")
            if attempt < retries - 1:
                await asyncio.sleep(2 ** attempt)
            else:
                logger.error(f"❌ Failed to publish to {topic} after {retries} attempts")


# ── Consumer ────────────────────────────────────────────────────────────────────
async def get_consumer(topic: str, group_id: str) -> AIOKafkaConsumer:
    consumer = AIOKafkaConsumer(
        topic,
        bootstrap_servers=KAFKA_BOOTSTRAP,
        group_id=group_id,
        value_deserializer=lambda v: json.loads(v.decode("utf-8")),
        auto_offset_reset="earliest",
        enable_auto_commit=False,  # Explicit commit for reliability
    )
    await consumer.start()
    return consumer
