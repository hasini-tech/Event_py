import asyncio
import sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from shared.database import engine, Base
from .routes import router
from .kafka_consumer import consume_payment_success

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    print("✅ Ticket Service: DB tables ready")
    # Start Kafka consumer as background task
    consumer_task = asyncio.create_task(consume_payment_success())
    yield
    consumer_task.cancel()
    print("🔴 Ticket Service: shutting down")


app = FastAPI(title="Ticket Service", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.include_router(router, prefix="/api/tickets", tags=["Tickets"])

@app.get("/")
def root():
    return {"service": "ticket-service", "status": "running"}
