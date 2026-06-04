import os
# Fix for OpenSSL module initialization error on standalone Python runtimes (e.g. Vercel)
os.environ["OPENSSL_CONF"] = "/dev/null"

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from backend.routes.extract import router as extract_router

app = FastAPI(title="Synthrium Invoice Scanner")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(extract_router, prefix="/api")

# Determine base path for static files (works both locally and optionally in Vercel)
# Vercel handles static files on its own, but this helps local development.
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Add a specific route for index.html at root
@app.get("/")
async def read_index():
    return FileResponse(os.path.join(BASE_DIR, "index.html"))

# Add route for Logo.png
@app.get("/Logo.png")
async def read_logo():
    return FileResponse(os.path.join(BASE_DIR, "Logo.png"))

# Mount static files
if os.path.exists(os.path.join(BASE_DIR, "css")):
    app.mount("/css", StaticFiles(directory=os.path.join(BASE_DIR, "css")), name="css")
if os.path.exists(os.path.join(BASE_DIR, "js")):
    app.mount("/js", StaticFiles(directory=os.path.join(BASE_DIR, "js")), name="js")
