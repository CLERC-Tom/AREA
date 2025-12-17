import smtplib, json
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from supabase_info import PASSWORD_MAIL
from flask import Blueprint, request, jsonify, session, redirect

email_bp = Blueprint("email", __name__, url_prefix="/email")

def send_email(receiver, subject, corps):
    smtp_server = "smtp.gmail.com"
    smtp_port = 587
    gmail_address = "moktarea.marseille@gmail.com"
    password = PASSWORD_MAIL

    msg = MIMEMultipart("alternative")
    msg["From"] = gmail_address
    msg["To"] = receiver
    msg["Subject"] = subject

    raw_text = "Please view this email in an HTML-compatible email viewer."
    msg.attach(MIMEText(raw_text, "plain"))
    msg.attach(MIMEText(corps, "html"))

    try:
        with smtplib.SMTP(smtp_server, smtp_port) as server:
            server.starttls()
            server.login(gmail_address, password)
            server.send_message(msg)

        return jsonify({"ok": True, "message": "Email Sent"}, 200)
    except Exception as e:
        return jsonify({"ok": False, "message": f"{e}"}, 500)

@email_bp.route("/send-email", methods=["POST"])
def send_workflow():
    request_data = request.get_json()
    if request_data.get("check_api", False):
        return jsonify({"status": "ok"}), 200

    message = request_data.get("message", "Error")
    receiver = request_data.get("receiver", "Error")
    workflow = request_data.get("workflow", {"Error"})
    name = workflow.get("name", "Error")

    html_content = f"""
    <!DOCTYPE html>
    <html lang="en">

    <head>
        <meta charset="UTF-8">
        <title>MokAction {name}</title>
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
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            }}

            .logo {{
                width: 100px;
            }}

            h2 {{
                color: #3e2723;
                font-size: 22px;
                margin: 0px;
            }}

            .status-badge {{
                display: inline-block;
                background-color: #4caf50;
                color: white;
                padding: 6px 16px;
                border-radius: 20px;
                font-size: 13px;
                font-weight: bold;
                margin: 5px;
            }}

            .message {{
                font-size: 20px;
                color: #555;
                font-weight: bold;
                margin: 20px 0;
                padding: 15px;
            }}

            .footer {{
                font-size: 13px;
                color: #888;
                margin-top: 30px;
            }}

            .code-block {{
                background-color: #2f3136;
                border-radius: 8px;
                padding: 16px;
                text-align: left;
                font-family: 'Source Code Pro', Consolas, monospace;
                font-size: 14px;
                color: #dcddde;
                white-space: pre;
                word-wrap: normal;
                margin-top: 15px;
                overflow-x: auto;
            }}

        </style>
    </head>

    <body>
        <div class="container">
            <img src="https://avatars.githubusercontent.com/oa/3173681?s=140&u=6c5367b6234c305308b21772c1388c685dc523fd&v=4" alt="Moktarea Logo" class="logo">

            <h2>Workflow : {name}</h2>

            <div class="status-badge">✓</div>

            <div class="message">{message}</div>

            <div class="footer">
                <p>You can modify or disable this action at any time from your dashboard</p>
                <div class="code-block">{json.dumps(workflow, indent=4, ensure_ascii=False)}</div>
            </div>
        </div>
    </body>

    </html>

    """

    return send_email(
        receiver=receiver,
        subject=f"Mokaction - {name}",
        corps=html_content
    )
