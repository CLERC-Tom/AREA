import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from supabase_info import PASSWORD_MAIL

def send_email(receiver, subject, corps, html=False):
    smtp_server = "smtp.gmail.com"
    smtp_port = 587
    gmail_address = "moktarea.marseille@gmail.com"
    password = PASSWORD_MAIL

    msg = MIMEMultipart("alternative")
    msg["From"] = gmail_address
    msg["To"] = receiver
    msg["Subject"] = subject

    if html:
        # Version texte en fallback (pour les clients email qui ne supportent pas HTML)
        raw_text = "Please view this email in an HTML-compatible email viewer."
        msg.attach(MIMEText(raw_text, "plain"))
        # Version HTML
        msg.attach(MIMEText(corps, "html"))
    else:
        msg.attach(MIMEText(corps, "plain"))

    with smtplib.SMTP(smtp_server, smtp_port) as server:
        server.starttls()
        server.login(gmail_address, password)
        server.send_message(msg)

    print(f"✅ Mail sent to {receiver}")

def send_mokaction_activated(receiver, action_info):
    html_content = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>MokAction Activated</title>
      <style>
        body {{
          font-family: Arial, sans-serif;
          background-color: #f9f6f4;
          color: #333;
          margin: 0;
          padding: 0;
        }}
        .container {{
          max-width: 500px;
          margin: 30px auto;
          background: #ffffff;
          border-radius: 12px;
          padding: 30px;
          text-align: center;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }}
        .logo {{
          width: 100px;
        }}
        h2 {{
          color: #3e2723;
          font-size: 22px;
          margin-bottom: 15px;
        }}
        p {{
          font-size: 15px;
          color: #555;
          margin-bottom: 25px;
        }}
        .code-block {{
          background-color: #2f3136;
          border-radius: 8px;
          padding: 16px;
          margin: 25px 0;
          text-align: left;
          font-family: 'Source Code Pro', Consolas, monospace;
          font-size: 14px;
          color: #dcddde;
          white-space: pre-wrap;
          word-wrap: break-word;
        }}
        .status-badge {{
          display: inline-block;
          background-color: #4caf50;
          color: white;
          padding: 6px 16px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: bold;
          margin: 15px 0;
        }}
        .footer {{
          margin-top: 25px;
          font-size: 12px;
          color: #888;
        }}
      </style>
    </head>
    <body>
      <div class="container">
        <img src="https://avatars.githubusercontent.com/oa/3173681?s=140&u=6c5367b6234c305308b21772c1388c685dc523fd&v=4" alt="AREA Logo" class="logo">

        <h2>🚀 MokAction Activated</h2>

        <div class="status-badge">✓ ACTIVE</div>

        <p>Your MokAction is now activated and operational!</p>

        <div class="code-block">{action_info}</div>

        <p>Your automation is ready and will monitor the configured events.</p>

        <div class="footer">
          <p>You can modify or disable this action at any time from your dashboard.</p>
        </div>
      </div>
    </body>
    </html>
    """

    send_email(
        receiver=receiver,
        subject="MokAction is Activated",
        corps=html_content,
        html=True
    )


# Exemple d'utilisation
def exemple_mokaction():
    action_details = """Action: GitHub → Discord
    Déclencheur: Nouveau commit sur main
    Cible: Canal #notifications
    Fréquence: Temps réel"""

    send_mokaction_activated(
        receiver="xmarano@gmail.com",
        action_info=action_details
    )

if __name__ == "__main__":
    exemple_mokaction()
