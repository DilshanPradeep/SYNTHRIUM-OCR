import os
# Fix for OpenSSL module initialization error on Vercel
os.environ["OPENSSL_CONF"] = "/dev/null"

from backend.main import app
