"""
Shared email service using aiosmtplib (async SMTP).
Replaces the Node.js nodemailer utility.
"""
import os
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import aiosmtplib  # type: ignore
from dotenv import load_dotenv  # type: ignore

load_dotenv()
logger = logging.getLogger(__name__)

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
FROM_NAME = os.getenv("FROM_NAME", "Evently Platform")


async def send_email(to: str, subject: str, html_body: str):
    """Send an HTML email asynchronously."""
    if not SMTP_USER or not SMTP_PASS:
        logger.warning("⚠️ SMTP not configured — skipping email send")
        return

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{FROM_NAME} <{SMTP_USER}>"
    msg["To"] = to
    msg.attach(MIMEText(html_body, "html"))

    try:
        await aiosmtplib.send(
            msg,
            hostname=SMTP_HOST,
            port=SMTP_PORT,
            username=SMTP_USER,
            password=SMTP_PASS,
            start_tls=True,
        )
        logger.info(f"✅ Email sent to {to}: {subject}")
    except Exception as e:
        logger.error(f"❌ Failed to send email to {to}: {e}")


async def send_ticket_confirmation(to: str, name: str, event_title: str, ticket_id: str, qr_code_url: str):
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
      <h2 style="color: #6c63ff;">🎫 Your Ticket is Confirmed!</h2>
      <p>Hi <strong>{name}</strong>,</p>
      <p>You're registered for <strong>{event_title}</strong>.</p>
      <p><strong>Ticket ID:</strong> {ticket_id}</p>
      <img src="{qr_code_url}" alt="QR Code" style="width:200px;" />
      <p style="color: #666;">Show this QR code at the event entrance.</p>
      <hr/>
      <p style="font-size:12px; color:#999;">© 2026 Evently Platform</p>
    </div>
    """
    await send_email(to, f"Your ticket for {event_title}", html)


async def send_welcome_email(to: str, name: str):
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
      <h2 style="color: #6c63ff;">👋 Welcome to Evently!</h2>
      <p>Hi <strong>{name}</strong>, your account has been created successfully.</p>
      <p>Start exploring events or host your own!</p>
      <hr/>
      <p style="font-size:12px; color:#999;">© 2026 Evently Platform</p>
    </div>
    """
    await send_email(to, "Welcome to Evently!", html)
