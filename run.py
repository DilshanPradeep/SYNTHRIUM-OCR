import uvicorn
import socket
import os

def get_local_ip():
    try:
        # Create a dummy socket to figure out the local IP routing
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

if __name__ == "__main__":
    local_ip = get_local_ip()
    
    ssl_key = "key.pem"
    ssl_cert = "cert.pem"
    use_ssl = os.path.exists(ssl_key) and os.path.exists(ssl_cert)
    protocol = "https" if use_ssl else "http"
    
    print("\n" + "="*50)
    print("🚀 Synthrium Invoice Scanner Server Starting...")
    print("="*50)
    print("\n📱 TO ACCESS THIS SITE FROM YOUR PHONE:\n")
    print("Make sure your phone is on the SAME Wi-Fi as this computer.")
    print("Open your phone's browser and type EXACTLY this URL:\n")
    print(f"👉  {protocol}://{local_ip}:8000  👈")
    if use_ssl:
        print("\nNote: Since this uses a self-signed certificate, your browser will warn you.")
        print("Click 'Advanced' -> 'Proceed' to bypass the warning and allow camera access.")
    print("\n" + "="*50 + "\n")
    
    if use_ssl:
        uvicorn.run(
            "backend.main:app", 
            host="0.0.0.0", 
            port=8000, 
            reload=True,
            ssl_keyfile=ssl_key,
            ssl_certfile=ssl_cert
        )
    else:
        # Run the uvicorn server on 0.0.0.0
        uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
