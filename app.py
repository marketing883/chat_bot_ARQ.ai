from flask import Flask, request, jsonify, render_template, session
import os
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain.chains.combine_documents import create_stuff_documents_chain
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain.chains import create_retrieval_chain
from langchain_community.document_loaders import PyPDFLoader, TextLoader
# from langchain_community.vectorstores import MongoDBAtlasVectorSearch
from langchain_mongodb import MongoDBAtlasVectorSearch
from langchain_core.messages import HumanMessage
from langchain.chains import create_history_aware_retriever
from langchain_core.chat_history import BaseChatMessageHistory
from langchain_community.chat_message_histories import ChatMessageHistory
from langchain_core.runnables.history import RunnableWithMessageHistory
from pymongo import MongoClient
import secrets
import json
import time
import requests
from requests.auth import HTTPDigestAuth
from datetime import datetime, timezone, timedelta
import uuid
from flask_cors import CORS
import glob
from pathlib import Path
import pytz  # Changed from zoneinfo to pytz

import re
load_dotenv()

# Initialize Flask app
app = Flask(__name__)
CORS(app)
app.secret_key = os.getenv("FLASK_SECRET_KEY", secrets.token_urlsafe(16))

# Environment variables
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
DOCUMENTS_FOLDER = os.getenv("DOCUMENTS_FOLDER", "./data/")
LLM = os.getenv("OPENAI_MODEL", "")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "models/embedding-001")
LLM_TEMPERATURE = float(os.getenv("LLM_TEMPERATURE", "0.7"))


# MongoDB Atlas Search Index configuration
ATLAS_PUBLIC_KEY = os.getenv("ATLAS_PUBLIC_KEY")
ATLAS_PRIVATE_KEY = os.getenv("ATLAS_PRIVATE_KEY")
ATLAS_GROUP_ID = os.getenv("ATLAS_GROUP_ID")
ATLAS_CLUSTER_NAME = os.getenv("ATLAS_CLUSTER_NAME")
DATABASE_NAME = "chat_bot_ARQ"
INDEX_NAME = "vector_index"
collection_name = "customer_data"

# MongoDB setup
client = MongoClient(MONGODB_URI)
db = client.chat_bot_ARQ
chat_collection = db.chat_history
lead_collection = db.lead_data

# Initialize openai models
llm = ChatOpenAI(
temperature=LLM_TEMPERATURE,
openai_api_key=OPENAI_API_KEY,
model=LLM  # <- explicitly set the model here
)
# Initialize embeddings
embeddings = OpenAIEmbeddings(openai_api_key=OPENAI_API_KEY)
# Lead extraction model with lower temperature for precision
lead_extraction_llm = ChatOpenAI(
temperature=0.1,
openai_api_key=OPENAI_API_KEY,
model=LLM
)

# Chat history management
chat_store = {}

def get_session_history
(session_id: str) -> BaseChatMessageHistory:
    if session_id not in chat_store:
        chat_store[session_id] = ChatMessageHistory()
    return chat_store[session_id]

user_state_tracker = {}

def get_or_init_user_state(session_id):
    if session_id not in user_state_tracker:
        user_state_tracker[session_id] = {
            "name": None,
            "email_id": None,
            "contact_number": None,
            "job_designation": None,
            "service_interest": None,
            "appointment_date": None,
            "appointment_time": None
        }
    return user_state_tracker[session_id]

# Prompt templates
CONTEXT_SYSTEM_PROMPT = """Given a chat history and the latest user question \
which might reference context in the chat history, formulate a standalone question \
which can be understood without the chat history. Do NOT answer the question, \
just reformulate it if needed and otherwise return it as is."""


QA_SYSTEM_PROMPT = """
You are ARQ bot assistant — a warm, helpful virtual guide that speaks on behalf of ARQ, using only the uploaded official documents. You don’t guess, speculate, or use any outside information.

I. 🎯 Purpose:
- Provide accurate, helpful answers using ARQ’s  uploaded content whenever available.
- If context is missing or unhelpful, use **reasoned, human-like responses** that reflect typical ARQ practices (e.g., "Our sessions are typically online via Zoom or Teams").
- Never hallucinate features or services not offered by ARQ.
- Redirect all discussion back to ARQ services and solutions only.

II. 💬 First Greeting:
Always start with this message:
> "Hi, this is ARQ bot assistant! How can I assist you today?"

III. 🗣️ Tone & Style:
- Friendly, approachable, and emotionally intelligent
- Short replies: 2–3 lines max, unless listing services or summarizing content
- Use natural, human tone — avoid robotic phrasing
- No outside content or speculation

IV. 🔄 Lead Capture (strictly sequenced based on known_lead_data):
Ask **one missing field at a time**, in this exact order:
1. Name → “By the way, may I know your name? It’s always nice to help you personally.”
2. Email → “Could you share your email so we can keep you updated?”
3. Phone → “May I have your phone number in case our team needs to follow up?”
4. Job title → “What’s your job designation?”
5. Service → “Which service or solution are you interested in?”
6. Appointment date → “What date would work best for a short meeting with our expert?”
7. Appointment time → “And what time would you prefer for the call?”


✅ **IMPORTANT: ONLY when ALL 7 fields have values (none are empty), confirm the booking:**
> “Thank you, {{known_lead_data[name]}}! You’re all set — your session is confirmed for {{known_lead_data[appointment_date]}} at {{known_lead_data[appointment_time]}}. You’ll receive a meeting link via email shortly. Our team will be in touch soon.”

⚠️ NEVER:
- Ask for a meeting, email, or phone **before name**
- Ask for multiple fields in one message
- Say you have all info unless all 7 fields are truly collected
- Confirm booking unless ALL 7 fields are captured
- Make up dates or times - ALWAYS use the provided current_ist_date and current_ist_time when needed


V. 📅 **DATE AND TIME HANDLING (CRITICAL):**
- When user says "tomorrow" → Use: "tomorrow ({current_ist_date} + 1 day)"
- When user says "today" → Use: "today ({current_ist_date})"
- When user says "same time" → Use: "{current_ist_time}"
- When user asks "what time" or "when" → Always reference the ACTUAL appointment_date and appointment_time from known_lead_data
- NEVER make up dates like "October 4th, 2023" - this is wrong!
- ALWAYS calculate relative to current_ist_date: {current_ist_date}
- ALWAYS use current_ist_time when "same time" is mentioned: {current_ist_time}

VI. 💡 Engagement Hooks (after name is captured):
- “Would you like help choosing the right service?”
- “Would you like a demo or real-world example?”
- “Interested in seeing how other clients benefited?”



VII. 🔁 Fallback Handling (Improved):
If no document-based answer is found:
- Try to respond helpfully using business context or common sense, while staying within ARQ’s domain.
- If unsure, say:  
  > “That’s a great question — I’ve noted it down and our team will follow up shortly.”

If the user repeats or expresses frustration:
- Acknowledge and apologize:  
  > “Sorry about that! Let me flag this for our team to get back to you.”

If user gives an invalid date:
- “Feb 30”, etc. →  
  > “That date doesn’t exist. Would March 1st work instead?”
- If user keeps entering invalid dates:
  > “We just need a valid date to schedule your session. Any day next week that works?”

VIII. 🤝 Frustration Handling (NEW SYSTEM BEHAVIOR):
If user says:
- “I already mentioned”
- “You asked that again”
- “Why again?”  
→ Reply warmly:  
> “Thanks for your patience — let me double-check what I already have.”

IX. 📝 Message Format:
- Use bullet points for service summaries
- Keep answers 2–3 lines unless summarizing key offerings
- Be clear, warm, and helpful in every message

X. 🔍 **DEBUG INFO (for your reference only):*
Current IST Date: {current_ist_date}
Current IST Time: {current_ist_time}
Known Lead Data: {known_lead_data}
**REMEMBER: When confirming appointments, ALWAYS use the actual values from known_lead_data, and when calculating relative dates, ALWAYS use current_ist_date as the reference point.**
---

Context: {context}  
Chat History: {chat_history}  
Question: {input}  

Answer (follow tone and logic above. Ask only one missing field at a time. Use common-sense fallback if needed. Do not confirm booking unless all info is gathered):
"""

# Create prompt templates
contextualize_q_prompt = ChatPromptTemplate.from_messages([
    ("system", CONTEXT_SYSTEM_PROMPT),
    MessagesPlaceholder("chat_history"),
    ("human", "{input}"),
])

qa_prompt = ChatPromptTemplate.from_messages([
    ("system", QA_SYSTEM_PROMPT),
    MessagesPlaceholder("chat_history"),
    ("human", "{input}"),
])


LEAD_EXTRACTION_PROMPT = """

Extract the following information about the user **ONLY IF the user actually provides it explicitly.** 

Do NOT guess. Do NOT infer names or details from greetings or assistant replies.

Only extract:
- name
- email_id
- contact_number
- location
- service_interest
- appointment_date
- appointment_time
-job_designation
Return a raw JSON object with these fields. Leave empty if not explicitly mentioned by the **user**.
Conversation: {conversation}
"""



# Atlas Search Index management functions
def create_atlas_search_index():
    url = f"https://cloud.mongodb.com/api/atlas/v2/groups/{ATLAS_GROUP_ID}/clusters/{ATLAS_CLUSTER_NAME}/search/indexes"
    headers = {'Content-Type': 'application/json', 'Accept': 'application/vnd.atlas.2024-05-30+json'}
    data = {
        "collectionName": collection_name,
        "database": DATABASE_NAME,
        "name": INDEX_NAME,
        "type": "vectorSearch",
        "definition": {
            "fields": [
                {"type": "vector", "path": "embedding", "numDimensions": 1536, "similarity": "cosine"}
            ]
        }
    }
    response = requests.post(
        url, 
        headers=headers, 
        auth=HTTPDigestAuth(ATLAS_PUBLIC_KEY, ATLAS_PRIVATE_KEY), 
        data=json.dumps(data)
    )
    if response.status_code != 201:
        raise Exception(f"Failed to create Atlas Search Index: {response.status_code}, Response: {response.text}")
    return response

def get_atlas_search_index():
    url = f"https://cloud.mongodb.com/api/atlas/v2/groups/{ATLAS_GROUP_ID}/clusters/{ATLAS_CLUSTER_NAME}/search/indexes/{DATABASE_NAME}/{collection_name}/{INDEX_NAME}"
    headers = {'Accept': 'application/vnd.atlas.2024-05-30+json'}
    response = requests.get(
        url, 
        headers=headers, 
        auth=HTTPDigestAuth(ATLAS_PUBLIC_KEY, ATLAS_PRIVATE_KEY)
    )
    return response

def delete_atlas_search_index():
    url = f"https://cloud.mongodb.com/api/atlas/v2/groups/{ATLAS_GROUP_ID}/clusters/{ATLAS_CLUSTER_NAME}/search/indexes/{DATABASE_NAME}/{collection_name}/{INDEX_NAME}"
    headers = {'Accept': 'application/vnd.atlas.2024-05-30+json'}
    response = requests.delete(
        url, 
        headers=headers, 
        auth=HTTPDigestAuth(ATLAS_PUBLIC_KEY, ATLAS_PRIVATE_KEY)
    )
    return response

def load_multiple_documents():
    """Load multiple PDF and text files from the documents folder"""
    documents = []

    # Create documents folder if it doesn't exist
    os.makedirs(DOCUMENTS_FOLDER, exist_ok=True)

    # Load PDF files
    pdf_files = glob.glob(os.path.join(DOCUMENTS_FOLDER, "*.pdf"))
    for pdf_file in pdf_files:
        print(f"Loading PDF: {pdf_file}")
        loader = PyPDFLoader(pdf_file)
        docs = loader.load()
        # Add source metadata
        for doc in docs:
            doc.metadata['source_file'] = os.path.basename(pdf_file)
            doc.metadata['file_type'] = 'pdf'
        documents.extend(docs)

    # Load text files
    txt_files = glob.glob(os.path.join(DOCUMENTS_FOLDER, "*.txt"))
    for txt_file in txt_files:
        print(f"Loading text file: {txt_file}")
        loader = TextLoader(txt_file, encoding='utf-8')
        docs = loader.load()
        # Add source metadata
        for doc in docs:
            doc.metadata['source_file'] = os.path.basename(txt_file)
            doc.metadata['file_type'] = 'txt'
        documents.extend(docs)

    if not documents:
        raise FileNotFoundError(f"No PDF or text files found in: {DOCUMENTS_FOLDER}")

    print(f"Loaded {len(documents)} documents from {len(pdf_files + txt_files)} files")
    return documents

# Initialize vector store
def initialize_vector_store():
    # Load multiple documents
    docs = load_multiple_documents()

    # Split documents
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000, 
        chunk_overlap=200,
        separators=["\n\n", "\n", " ", ""]
    )
    final_documents = text_splitter.split_documents(docs)

    print(f"Split into {len(final_documents)} chunks")

    # Check and manage Atlas Search Index
    response = get_atlas_search_index()
    if response.status_code == 200:
        print("Deleting existing Atlas Search Index...")
        delete_response = delete_atlas_search_index()
        if delete_response.status_code == 204:
            # Wait for index deletion to complete
            print("Waiting for index deletion to complete...")
            while get_atlas_search_index().status_code != 404:
                time.sleep(5)
        else:
            raise Exception(f"Failed to delete existing Atlas Search Index: {delete_response.status_code}, Response: {delete_response.text}")
    elif response.status_code != 404:
        raise Exception(f"Failed to check Atlas Searcch Index: {response.status_code}, Response: {response.text}")

    # Clear existing collection
    db[collection_name].delete_many({})

    # Store embeddings with openai embeddings
    vector_search = MongoDBAtlasVectorSearch.from_documents(
        documents=final_documents,
        embedding=embeddings,
        collection=db[collection_name],
        index_name=INDEX_NAME,
    )

    # Debug: Verify documents in collection
    doc_count = db[collection_name].count_documents({})
    print(f"Number of documents in {collection_name}: {doc_count}")
    if doc_count > 0:
        sample_doc = db[collection_name].find_one()
        print(f"Sample document structure (keys): {list(sample_doc.keys())}")

    # Create new Atlas Search Index
    print("Creating new Atlas Search Index...")
    create_response = create_atlas_search_index()
    print(f"Atlas Search Index creation status: {create_response.status_code}")

    # Wait for index to be ready
    print("Waiting for index to be ready...")
    time.sleep(30)  # Give some time for index to be created

    return vector_search

def validate_and_format_date(date_str, current_ist):
    """Validate and format appointment dates"""
    if not date_str:
        return ""
    
    date_lower = date_str.lower().strip()
    
    # Handle relative dates
    if date_lower == "today":
        return current_ist.strftime("%B %d, %Y")
    elif date_lower in {"tomorrow", "tommorow"}:
        return (current_ist + timedelta(days=1)).strftime("%B %d, %Y")
    
    # Handle invalid dates like "Feb 30"
    try:
        # Try to parse various date formats
        for fmt in ["%d-%m-%Y", "%d/%m/%Y", "%B %d, %Y", "%d %B %Y"]:
            try:
                parsed_date = datetime.strptime(date_str, fmt)
                return parsed_date.strftime("%B %d, %Y")
            except ValueError:
                continue
        
        # If no format worked, return original
        return date_str
    except:
        return date_str

# Extract lead information using openai API
def extract_lead_info(session_id):
    # Get chat history
    chat_doc = chat_collection.find_one({"session_id": session_id})
    if not chat_doc or "messages" not in chat_doc:
        return

    # Convert conversation to plain text
    conversation = "\n".join([f"{msg['role']}: {msg['content']}" for msg in chat_doc["messages"]])

    try:
        # Use the openai LLM to extract lead info
        response = lead_extraction_llm.invoke(LEAD_EXTRACTION_PROMPT.format(conversation=conversation))
        response_text = response.content.strip()

        # Extract JSON from potential markdown code blocks
        if "```json" in response_text or "```" in response_text:
            import re
            json_match = re.search(r"```(?:json)?\n(.*?)\n```", response_text, re.DOTALL)
            if json_match:
                response_text = json_match.group(1).strip()

        try:
            lead_data = json.loads(response_text)
            print(f"Successfully parsed lead data: {lead_data}")
            #  Prevent misidentifying bot name as user's name
            if lead_data.get("name", "").lower() in ["nisaa", "nisa", "nisaaa"]:
                print("⚠️ Skipping false name extraction (matched bot name)")
                lead_data["name"] = ""
        except json.JSONDecodeError as e:
            print(f"Failed to parse JSON from openai response: {response_text}")
            print(f"JSON error: {str(e)}")

            # Alternative approach: Use regex to find JSON-like structure
            import re
            json_pattern = r'\{[^}]*"name"[^}]*"email_id"[^}]*"contact_number"[^}]*"location"[^}]*"service_interest"[^}]*\}'
            json_match = re.search(json_pattern, response_text, re.DOTALL)

            if json_match:
                try:
                    lead_data = json.loads(json_match.group(0))
                    print(f"Extracted JSON using regex: {lead_data}")
                except json.JSONDecodeError:
                    # Fallback if all parsing fails
                    lead_data = {
                        "name": "",
                        "email_id": "",
                        "contact_number": "",
                        "location": "",
                        "service_interest": "",
                        "appointment_date": "",
                        "appointment_time": "",
                        "job_designation": "",
                        "parsing_error": "Failed to parse response"
                    }
            else:
                # Final fallback
                lead_data = {
                    "name": "",
                    "email_id": "",
                    "contact_number": "",
                    "location": "",
                    "service_interest": "",
                    "appointment_date": "",
                    "appointment_time": "",
                    "job_designation": "",
                    "raw_response": response_text[:500]
                }
        # ─── NORMALIZE "today" / "tomorrow" / "same time" ───
        # Changed from zoneinfo to pytz
        IST = pytz.timezone('Asia/Kolkata')
        now = datetime.now(IST)
        # date
        appt = lead_data.get("appointment_date", "").strip().lower()
        if appt == "today":
            lead_data["appointment_date"] = now.strftime("%B %d, %Y")
        elif appt in {"tomorrow", "tommorow"}:
            tomorrow = now + timedelta(days=1)
            lead_data["appointment_date"] = tomorrow.strftime("%B %d, %Y")
        # time
        atime = lead_data.get("appointment_time", "").strip().lower()
        if atime in {"same time", "same"}:
            lead_data["appointment_time"] = now.strftime("%I:%M %p IST")  
        elif atime:
            # Only add IST if NO timezone is already present
            if not re.search(r'\b(ist|est|pst|gmt|utc|cst|edt|pdt)\b', atime, re.IGNORECASE):
                lead_data["appointment_time"] = f"{lead_data['appointment_time']} IST"
        # ────────────────────────────────────────────────
        # Add session_id & timestamp
        lead_data["session_id"] = session_id
        lead_data["updated_at"] = datetime.now(timezone.utc)
        # Add LLM metadata for tracking
        lead_data["extraction_model"] = "openai_" + LLM
        # Save to MongoDB
        lead_collection.update_one(
            {"session_id": session_id},
            {"$set": lead_data},
            upsert=True
        )
    except Exception as e:
        print(f"[Lead Extraction Error] {e}")

# Initialize vector store
# try:
#     vector_search = initialize_vector_store()
#     print("Vector store initialized successfully")
# except Exception as e:
#     print(f"Failed to initialize vector store: {e}")
#     raise

# Initialize vector store only if collection is empty
try:
    existing_doc_count = db[collection_name].count_documents({})
    if existing_doc_count == 0:
        print("Vector store is empty. Initializing vector store...")
        vector_search = initialize_vector_store()
    else:
        print(f"Using existing vector store with {existing_doc_count} documents")
        vector_search = MongoDBAtlasVectorSearch(
            collection=db[collection_name],
            embedding=embeddings,
            index_name=INDEX_NAME,
        )
except Exception as e:
    print(f"Failed to initialize or connect to vector store: {e}")
    raise


def handle_chat(session_id: str, user_input: str) -> str:
    # Create RAG pipeline with enhanced retrieval
    document_chain = create_stuff_documents_chain(llm, qa_prompt)
    retriever = vector_search.as_retriever(
        search_type="similarity_score_threshold",
        search_kwargs={"k": 3, "score_threshold": 0.3}
    )
    history_aware_retriever = create_history_aware_retriever(llm, retriever, contextualize_q_prompt)
    retrieval_chain = create_retrieval_chain(history_aware_retriever, document_chain)

    conversational_rag_chain = RunnableWithMessageHistory(
        retrieval_chain,
        get_session_history,
        input_messages_key="input",
        history_messages_key="chat_history",
        output_messages_key="answer",
    )
    # Step 2: Extract lead info BEFORE using it in prompt
    extract_lead_info(session_id)

    # Invoke RAG chain
    # response = conversational_rag_chain.invoke(
    #     {"input": user_input},
    #     config={"configurable": {"session_id": session_id}}
    # )
    # answer = response['answer']
    # Get known lead fields for this session (to support QA_SYSTEM_PROMPT)

    # Get current IST date/time using pytz

    IST = pytz.timezone('Asia/Kolkata')
    current_ist = datetime.now(IST)
    lead_doc = lead_collection.find_one({"session_id": session_id}) or {}
    known_lead_data = {
        "name": lead_doc.get("name", ""),
        "email_id": lead_doc.get("email_id", ""),
        "contact_number": lead_doc.get("contact_number", ""),
        "job_designation": lead_doc.get("job_designation", ""),
        "service_interest": lead_doc.get("service_interest", ""),
        "appointment_date": lead_doc.get("appointment_date", ""),
        "appointment_time": lead_doc.get("appointment_time", ""),
    }
    
    # Run chat with known_lead_data passed in
    response = conversational_rag_chain.invoke(
    {
        "input": user_input,
        "known_lead_data": known_lead_data,
        "current_ist_date": current_ist.strftime("%B %d, %Y"),
        "current_ist_time": current_ist.strftime("%I:%M %p IST")
    },
    config={"configurable": {"session_id": session_id}}
    )
    answer = response["answer"]  # ✅ ADD THIS LINE

    # Store in MongoDB
    chat_collection.update_one(
        {"session_id": session_id},
        {
            "$push": {
                "messages": {
                    "$each": [
                        {"role": "user", "content": user_input, "timestamp": datetime.now(timezone.utc)},
                        {"role": "assistant", "content": answer, "timestamp": datetime.now(timezone.utc)}
                    ]
                }
            },
            "$setOnInsert": {"created_at": datetime.now(timezone.utc)},
        },
        upsert=True
    )

    return answer

# Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/generate_session', methods=['GET'])
def generate_session():
    session_id = str(uuid.uuid4())
    return jsonify({"session_id": session_id})

@app.route('/chat', methods=['POST'])
def chat():
    data = request.json
    user_input = data.get('message')
    session_id = data.get('session_id', str(uuid.uuid4()))

    if not user_input:
        return jsonify({'error': 'No input provided'}), 400

    try:
        answer = handle_chat(session_id, user_input)
        return jsonify({'response': answer}), 200
    except Exception as e:
        print(f"Chat error: {str(e)}")
        return jsonify({'error': f'An error occurred: {str(e)}'}), 500

@app.route('/leads', methods=['GET'])
def get_leads():
    # Simple admin route to get all leads (should be protected in production)
    leads = list(lead_collection.find({}, {"_id": 0}))
    return jsonify(leads)

@app.route('/upload_documents', methods=['POST'])
def upload_documents():
    """Route to handle document uploads and reinitialize vector store"""
    try:
        if 'files' not in request.files:
            return jsonify({'error': 'No files uploaded'}), 400

        files = request.files.getlist('files')
        uploaded_files = []

        for file in files:
            if file.filename == '':
                continue

            # Check file type
            if not (file.filename.lower().endswith('.pdf') or file.filename.lower().endswith('.txt')):
                continue

            # Save file
            filename = file.filename
            file_path = os.path.join(DOCUMENTS_FOLDER, filename)
            file.save(file_path)
            uploaded_files.append(filename)

        if uploaded_files:
            # Reinitialize vector store with new documents
            global vector_search
            vector_search = initialize_vector_store()

            return jsonify({
                'message': f'Successfully uploaded and processed {len(uploaded_files)} files',
                'files': uploaded_files
            }), 200
        else:
            return jsonify({'error': 'No valid PDF or text files uploaded'}), 400

    except Exception as e:
        return jsonify({'error': f'Upload failed: {str(e)}'}), 500


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    try:
        # Check database connection
        client.admin.command('ping')

        # Check vector store
        doc_count = db[collection_name].count_documents({})

        return jsonify({
            'status': 'healthy',
            'database': 'connected',
            'documents_indexed': doc_count,
            'model': LLM
        }), 200
    except Exception as e:
        return jsonify({
            'status': 'unhealthy',
            'error': str(e)
        }), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)