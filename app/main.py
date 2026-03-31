# from fastapi import FastAPI
# from fastapi.middleware.cors import CORSMiddleware
# from app.api.chat import router

# app = FastAPI(title="Chatbot API", version="1.0.0")

# # ✅ CORS FIX (THIS IS THE KEY)
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[
#         "http://localhost:5173",
#         "http://127.0.0.1:5173"
#     ],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# app.include_router(router)
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from app.api.chat import router

app = FastAPI(title="Chatbot API", version="1.0.0")

# -------------------------
# CORS CONFIG
# -------------------------

# -------------------------
# CORS CONFIG
# -------------------------

origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------
# ROUTERS
# -------------------------

app.include_router(router, prefix="/api")

@app.get("/health")
def health():
    return {"status": "ok"}
