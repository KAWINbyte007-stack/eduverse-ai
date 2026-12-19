
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from google import genai
from google.genai import types

# ==========================================
# EDUVERSE AI - CONFIGURATION
# ==========================================

APP_NAME = "EDUVERSE AI"
FOUNDER = "KAWIN K.R."
VERSION = "3.0.0"

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env", override=True)

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL = "gemini-3.5-flash-lite"

client = genai.Client(api_key=API_KEY) if API_KEY else None

MAX_FILE_SIZE = 10 * 1024 * 1024

app = FastAPI(
    title=APP_NAME,
    description="AI learning, research, creativity and productivity ecosystem.",
    version=VERSION
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# ==========================================
# REQUEST MODEL
# ==========================================

class AIRequest(BaseModel):
    question: str = Field(min_length=1, max_length=12000)
    language: str = "English"
    class_level: str = "General"
    mode: str = "AI Assistant"

# ==========================================
# AI PERSONALITY AND INSTRUCTIONS
# ==========================================

def make_prompt(task, language, class_level, mode="AI Assistant"):

    return f"""
You are EDUVERSE AI, a powerful intelligent assistant.

PLATFORM NAME:
{APP_NAME}

FOUNDER:
{FOUNDER}

FOUNDER IDENTITY:
If anyone asks who founded, created or developed
EDUVERSE AI, answer:

"EDUVERSE AI was founded and created by KAWIN K.R."

Do not invent additional founder information.

YOUR PURPOSE:

Help people learn, research, create, develop,
solve problems and work productively.

SUPPORTED USERS:

1. School students
2. College students
3. University students
4. Researchers
5. Teachers
6. Professionals
7. General users

AVAILABLE INTELLIGENCE AREAS:

- Mathematics
- Physics
- Chemistry
- Biology
- Biotechnology
- Computer science
- Programming
- Artificial intelligence
- Research assistance
- Document understanding
- Creative writing
- Business productivity
- Data analysis
- Learning and education
- General knowledge

USER LEVEL: {class_level}

RESPONSE LANGUAGE: {language}

ACTIVE MODE: {mode}

USER REQUEST:
{task}

RESPONSE GUIDELINES:

1. Understand the complete user request.
2. Give accurate and useful answers.
3. Explain difficult concepts clearly.
4. Provide step-by-step solutions when appropriate.
5. Give examples when useful.
6. Use tables and structured formatting when helpful.
7. Support multilingual explanations.
8. Never invent scientific facts or research citations.
9. State uncertainty honestly.
10. Respect copyright and academic integrity.
11. Protect personal information and credentials.
12. Keep responses age-appropriate.
13. Never claim to perform an action that was not completed.

Be professional, friendly, clear and intelligent.
"""

# ==========================================
# AI ENGINE
# ==========================================

def get_client():

    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key missing. Check backend/.env."
        )

    return client


def generate_ai(contents):

    try:

        response = get_client().models.generate_content(
            model=MODEL,
            contents=contents
        )

        if not response.text:
            raise ValueError("Empty AI response.")

        return response.text

    except HTTPException:
        raise

    except Exception as error:

        print("AI ERROR:", type(error).__name__, str(error))

        raise HTTPException(
            status_code=502,
            detail="AI request failed. Check backend terminal."
        )

# ==========================================
# HOME AND SYSTEM INFORMATION
# ==========================================

@app.get("/")
def home():

    return {
        "app": APP_NAME,
        "founder": FOUNDER,
        "version": VERSION,
        "status": "running"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "ai_configured": bool(API_KEY)
    }


@app.get("/founder")
def founder():

    return {
        "app": APP_NAME,
        "founder": FOUNDER,
        "message": f"{APP_NAME} was founded and created by {FOUNDER}."
    }

# ==========================================
# MAIN AI ASSISTANT
# ==========================================

@app.post("/ask")
def ask_ai(data: AIRequest):

    if not data.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a question."
        )

    prompt = make_prompt(
        data.question,
        data.language,
        data.class_level,
        data.mode
    )

    answer = generate_ai(prompt)

    return {
        "success": True,
        "app": APP_NAME,
        "founder": FOUNDER,
        "mode": data.mode,
        "answer": answer
    }

# ==========================================
# MATH SOLVER
# ==========================================

@app.post("/solve-math")
def solve_math(data: AIRequest):

    prompt = make_prompt(
        "Solve this mathematical problem. Explain each step, "
        "identify formulas, show calculations and verify the result.\n"
        + data.question,
        data.language,
        data.class_level,
        "Mathematics Solver"
    )

    answer = generate_ai(prompt)

    return {
        "success": True,
        "answer": answer
    }

# ==========================================
# CODING ASSISTANT
# ==========================================

@app.post("/coding")
def coding_assistant(data: AIRequest):

    prompt = make_prompt(
        "Help with programming, explain the code, identify errors, "
        "and provide a corrected solution when appropriate.\n"
        + data.question,
        data.language,
        data.class_level,
        "Coding Studio"
    )

    answer = generate_ai(prompt)

    return {
        "success": True,
        "answer": answer
    }

# ==========================================
# RESEARCH ASSISTANT
# ==========================================

@app.post("/research")
def research_assistant(data: AIRequest):

    prompt = make_prompt(
        "Assist with research planning, scientific explanations, "
        "literature review structure, methodology and data interpretation. "
        "Never fabricate citations or experimental results.\n"
        + data.question,
        data.language,
        data.class_level,
        "Research Studio"
    )

    answer = generate_ai(prompt)

    return {
        "success": True,
        "answer": answer
    }

# ==========================================
# IMAGE ANALYSIS
# ==========================================

@app.post("/analyze-image")
async def analyze_image(
    file: UploadFile = File(...),
    question: str = Form("Explain this image."),
    language: str = Form("English"),
    class_level: str = Form("General")
):

    allowed_types = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    ]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Upload JPG, PNG, WEBP or GIF."
        )

    image_data = await file.read(MAX_FILE_SIZE + 1)

    if not image_data:
        raise HTTPException(
            status_code=400,
            detail="Image is empty."
        )

    if len(image_data) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image must be smaller than 10 MB."
        )

    prompt = make_prompt(
        question,
        language,
        class_level,
        "Image Understanding"
    )

    answer = generate_ai([
        prompt,
        types.Part.from_bytes(
            data=image_data,
            mime_type=file.content_type
        )
    ])

    return {
        "success": True,
        "filename": file.filename,
        "answer": answer
    }

# ==========================================
# PDF DOCUMENT ANALYSIS
# ==========================================

@app.post("/analyze-pdf")
async def analyze_pdf(
    file: UploadFile = File(...),
    question: str = Form("Summarize and explain this PDF."),
    language: str = Form("English"),
    class_level: str = Form("General")
):

    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Upload a PDF file."
        )

    pdf_data = await file.read(MAX_FILE_SIZE + 1)

    if not pdf_data:
        raise HTTPException(
            status_code=400,
            detail="PDF is empty."
        )

    if len(pdf_data) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="PDF must be smaller than 10 MB."
        )

    if not pdf_data.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    prompt = make_prompt(
        question,
        language,
        class_level,
        "PDF Document Intelligence"
    )

    answer = generate_ai([
        prompt,
        types.Part.from_bytes(
            data=pdf_data,
            mime_type="application/pdf"
        )
    ])

    return {
        "success": True,
        "filename": file.filename,
        "answer": answer
    }

# ==========================================
# APPLICATION INFORMATION
# ==========================================

@app.get("/api/info")
def application_info():

    return {
        "name": APP_NAME,
        "founder": FOUNDER,
        "version": VERSION,
        "features": [
            "AI Assistant",
            "Learning",
            "Math Solver",
            "Research Studio",
            "Coding Studio",
            "Image Analysis",
            "PDF Analysis",
            "Multilingual Assistance"
        ]
    }
