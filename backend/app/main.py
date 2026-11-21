import json
import os
import math
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List

app = FastAPI(title="Finova AI Backend API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "db.json")

def load_db():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_db(data):
    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

@app.get("/")
def read_root():
    return {"message": "Finova AI FastAPI Backend Service", "status": "online"}

@app.get("/api/user")
def get_user():
    db = load_db()
    return db["user"]

@app.get("/api/health-score")
def get_health_score():
    db = load_db()
    return db["healthScore"]

@app.get("/api/transactions")
def get_transactions():
    db = load_db()
    return db["transactions"]

@app.get("/api/budgets")
def get_budgets():
    db = load_db()
    return db["budgets"]

@app.get("/api/bills")
def get_bills():
    db = load_db()
    return db["bills"]

@app.get("/api/goals")
def get_goals():
    db = load_db()
    return db["goals"]

@app.get("/api/anomalies")
def get_anomalies():
    db = load_db()
    return db["anomalies"]

@app.get("/api/notifications")
def get_notifications():
    db = load_db()
    return db["notifications"]

class ChatRequest(BaseModel):
    message: str

@app.post("/api/ai/chat")
def ai_chat(req: ChatRequest):
    db = load_db()
    msg = req.message.lower()
    income = db["user"].get("monthlyIncome", 45000)
    
    if "emi" in msg or "afford" in msg:
        return {
            "answer": f"Based on your income of ₹{income:,}, existing bill commitments, and discretionary spending, an EMI of ₹10,000 would leave narrow margins. A safer option is targeting an EMI below ₹6,000.",
            "dataSummary": {"income": income, "recommendedMax": 6000}
        }
    
    if "laptop" in msg or "macbook" in msg or "goal" in msg:
        return {
            "answer": "Your MacBook Air M3 goal target is ₹60,000 (Saved: ₹23,500). Due to food spending reaching 94% of budget, completion is projected to delay by 12 days.",
            "dataSummary": {"goal": "MacBook Air M3", "delayDays": 12}
        }
        
    return {
        "answer": f"Your current Financial Health Score is {db['healthScore']['score']}/100. Total balance is ₹{db['user']['totalBalance']:,}.",
        "dataSummary": {"healthScore": db['healthScore']['score']}
    }
