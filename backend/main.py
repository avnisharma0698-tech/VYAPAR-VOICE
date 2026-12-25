
import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from pydantic import BaseModel

load_dotenv()

app = FastAPI(title="VYAPAR VOICE AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_key = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key=api_key) if api_key else None


class ChatRequest(BaseModel):
    message: str


@app.get("/")
def home():
    return {
        "message": "VYAPAR VOICE AI Backend is running!"
    }


@app.post("/chat")
def chat(request: ChatRequest):
    if not client:
        raise HTTPException(
            status_code=500,
            detail="OpenAI API key is missing. Check backend/.env"
        )

    try:
        response = client.responses.create(
            model="gpt-4.1-mini",
            instructions="""
            You are VYAPAR VOICE, a friendly and intelligent
            business assistant for small shop owners.

            Your job is to:
            - Have natural, helpful conversations.
            - Suggest creative business ideas.
            - Help increase sales and attract customers.
            - Explain business concepts in simple language.
            - Help with inventory and customer management.
            - Give practical advice for everyday shop problems.

            Be friendly, practical and easy to understand.
            Do not invent business data.
            If you do not know something, ask the user.
            """,
            input=request.message,
        )

        return {"reply": response.output_text}

    except Exception as error:
        print("AI ERROR TYPE:", type(error).__name__)
        print("AI ERROR DETAILS:", repr(error))

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
