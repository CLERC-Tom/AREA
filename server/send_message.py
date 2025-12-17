import os
from twilio.rest import Client
from supabase_info import TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN

client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

def send_sms(to_number, body, media_url=None):
    message = client.messages.create(
        body=body,
        from_="+16814024093",
        media_url=media_url,
        to=to_number
    )
