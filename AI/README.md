# Uthsorgo AI Microservice

An intelligent medical assistant microservice built with FastAPI and LangGraph, providing AI-powered healthcare services including drug identification, medical Q&A, health assessment, and deep medical research capabilities.

## Technology Stack

- **FastAPI** - Modern, fast web framework for Python APIs
- **LangGraph** - Advanced AI workflow orchestration
- **LangChain** - LLM application framework
- **Multiple LLM Providers**:
  - OpenAI (GPT-4o)
  - Anthropic (Claude Sonnet)
  - Google (Gemini 2.5 Pro)
- **Python 3.11** - Latest Python with performance improvements
- **Pydantic** - Data validation and settings management
- **Uvicorn** - ASGI web server
- **Docker** - Containerization for deployment

## Features

### Core AI Services

**Drug Identification**
- Image-based medication identification
- Brand name and generic name matching
- Dosage and administration information
- Safety warnings and contraindications

**Medical Q&A**
- Natural language medical query processing
- Evidence-based medical responses
- Symptom analysis and triage
- Treatment recommendations

**Health Assessment**
- Risk factor analysis
- Personalized health insights
- Preventive care recommendations
- Health goal tracking

**Deep Medical Research**
- Literature review and analysis
- Clinical trial information
- Medical guideline consultation
- Drug interaction checking

### Advanced Features

**Multi-Modal Processing**
- Text and image analysis
- Medical document processing
- Diagnostic image interpretation
- Lab result analysis

**Local Medical Database**
- Offline drug catalog (medicine.csv)
- Generic medication database (generic.csv)
- Local search capabilities
- Performance optimization

**Workflow Management**
- LangGraph-powered medical workflows
- Multi-step reasoning processes
- Context-aware decision making
- Automated follow-up questions

## Project Structure

```
AI/
├── application.py          # FastAPI application factory
├── main.py                 # Application entry point
├── config.py              # Configuration management
├── ai_clients.py          # LLM client management
├── models.py              # Pydantic models
├── routes/                # API route modules
│   ├── core.py           # Core medical AI endpoints
│   ├── multimodal.py     # Image and document processing
│   ├── local_meds.py     # Local medication database
│   └── deep_research.py  # Research and analysis
├── workflow/             # LangGraph workflows
│   └── medical_workflow.py
├── tools/                # AI tools and utilities
│   ├── local_db.py       # Local database management
│   └── validators.py     # Input validation
├── open_deep_research/   # Deep research modules
├── requirements.txt      # Python dependencies
├── Dockerfile           # Container configuration
├── medicine.csv         # Medication database
├── generic.csv          # Generic drug database
└── .env                 # Environment variables
```

## Installation & Setup

### Prerequisites

- Python 3.11 or higher
- Docker (optional, for containerized deployment)
- API keys for LLM providers

### 1. Clone and Navigate

```bash
cd AI
```

### 2. Virtual Environment Setup

```bash
# Create virtual environment
python -m venv .venv

# Activate virtual environment
# On Windows
.venv\Scripts\activate
# On macOS/Linux
source .venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Environment Configuration

Create a `.env` file in the AI directory:

```env
# LLM API Keys
OPENAI_API_KEY=your-openai-api-key
ANTHROPIC_API_KEY=your-anthropic-api-key
GOOGLE_API_KEY=your-google-api-key

# Research API Keys
TAVILY_API_KEY=your-tavily-api-key

# Application Configuration
HOST=0.0.0.0
PORT=8000
RELOAD=true
LOG_LEVEL=info
USE_GRANIAN=false

# Database Configuration
MEDICINE_CSV_PATH=medicine.csv
GENERIC_CSV_PATH=generic.csv

# Security
API_KEY=your-optional-api-key
```

### 5. Run the Service

#### Development Mode
```bash
python main.py
```

#### Production Mode
```bash
# Set production environment
export RELOAD=false
export LOG_LEVEL=warning
export USE_GRANIAN=true

python main.py
```

#### Docker Mode
```bash
# Build Docker image
docker build -t uthsorgo-ai .

# Run container
docker run -p 8000:8000 --env-file .env uthsorgo-ai
```

### 6. Access the Service

- **API Documentation**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/health
- **Alternative Docs**: http://localhost:8000/redoc

## API Endpoints

### Core Medical AI

**Medical Query**
```http
POST /medical-query
Content-Type: application/json

{
  "query": "What are the symptoms of diabetes?",
  "patient_context": {
    "age": 45,
    "medical_history": ["hypertension"],
    "current_medications": ["lisinopril"]
  }
}
```

**Drug Identification**
```http
POST /drug-identification
Content-Type: multipart/form-data

image: <uploaded_image_file>
additional_info: "Found in patient's medication bag"
```

**Health Assessment**
```http
POST /health-assessment
Content-Type: application/json

{
  "symptoms": ["headache", "fatigue", "dizziness"],
  "duration": "3 days",
  "severity": "moderate",
  "patient_info": {
    "age": 30,
    "gender": "female",
    "medical_history": []
  }
}
```

### Multimodal Processing

**Image Analysis**
```http
POST /analyze-image
Content-Type: multipart/form-data

image: <medical_image_file>
analysis_type: "general_medical"
```

**Document Processing**
```http
POST /process-document
Content-Type: multipart/form-data

document: <medical_document_file>
document_type: "lab_report"
```

### Local Medication Database

**Search Medications**
```http
GET /medications/search?q=aspirin&limit=10
```

**Get Medication Details**
```http
GET /medications/{medication_id}
```

**Generic Drug Lookup**
```http
GET /medications/generic?brand_name=tylenol
```

### Deep Research

**Literature Search**
```http
POST /research/literature
Content-Type: application/json

{
  "topic": "diabetes management guidelines",
  "research_depth": "comprehensive",
  "include_recent": true
}
```

**Drug Interaction Check**
```http
POST /research/interactions
Content-Type: application/json

{
  "medications": ["warfarin", "aspirin", "ibuprofen"],
  "patient_conditions": ["atrial fibrillation"]
}
```

## LangGraph Workflows

### Medical Workflow

The medical workflow handles complex multi-step reasoning:

```python
from workflow.medical_workflow import MedicalWorkflow

workflow = MedicalWorkflow(llm_client)

# Process medical query with workflow
result = await workflow.process_medical_query(
    query="Patient presents with chest pain",
    context=patient_context
)
```

### Workflow Components

**Triage Node**
- Initial symptom assessment
- Urgency determination
- Routing to appropriate specialists

**Analysis Node**
- Detailed medical analysis
- Differential diagnosis
- Risk stratification

**Recommendation Node**
- Treatment recommendations
- Follow-up care plans
- Monitoring requirements

**Research Node**
- Evidence-based research
- Guideline consultation
- Literature review

## Configuration

### LLM Provider Selection

The service automatically selects the best available LLM:

```python
# Priority order: OpenAI > Anthropic > Google
ai_clients = AIClients(
    openai_api_key=settings.openai_api_key,
    anthropic_api_key=settings.anthropic_api_key,
    google_api_key=settings.google_api_key
)
```

### Model Configuration

```python
# OpenAI Configuration
ChatOpenAI(
    model="gpt-4o",
    temperature=0.1,
    max_tokens=1200
)

# Anthropic Configuration
ChatAnthropic(
    model="claude-4-sonnet",
    temperature=0.1,
    max_tokens=1200
)

# Google Configuration
GenerativeModel("gemini-2.5-pro")
```

### Local Database Configuration

```python
from tools.local_db import LocalCatalog

local_db = LocalCatalog(
    medicine_csv_path="medicine.csv",
    generic_csv_path="generic.csv"
)
```

## Testing

### Unit Tests

```bash
# Run all tests
python -m pytest

# Run with coverage
python -m pytest --cov=. --cov-report=html

# Run specific test file
python -m pytest tests/test_medical_workflow.py
```

### API Testing

```bash
# Test basic functionality
bash test_api.sh

# Test all endpoints
python -m pytest tests/test_api.py
```

### Load Testing

```bash
# Simple load test
bash test.sh

# Advanced load testing with locust
pip install locust
locust -f tests/locust_test.py
```

## Performance Optimization

### Async Processing

All API endpoints use async/await for optimal performance:

```python
@router.post("/medical-query")
async def medical_query(request: MedicalQueryRequest):
    result = await workflow.process_query_async(request.query)
    return result
```

### Caching

Implement caching for frequently accessed data:

```python
from functools import lru_cache

@lru_cache(maxsize=1000)
def get_medication_info(med_name: str):
    return database.lookup_medication(med_name)
```

### Connection Pooling

LLM clients use connection pooling for efficiency:

```python
# HTTP client with connection pooling
import httpx

client = httpx.AsyncClient(
    limits=httpx.Limits(max_connections=100, max_keepalive_connections=20)
)
```

## Security

### API Key Management

```python
from functools import wraps
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer

security = HTTPBearer()

def require_api_key(token: str = Depends(security)):
    if token.credentials != settings.api_key:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return token
```

### Input Validation

All inputs are validated using Pydantic models:

```python
from pydantic import BaseModel, validator

class MedicalQueryRequest(BaseModel):
    query: str
    patient_context: Optional[PatientContext] = None

    @validator('query')
    def query_must_not_be_empty(cls, v):
        if not v or not v.strip():
            raise ValueError('Query cannot be empty')
        return v
```

### Rate Limiting

```python
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter

@app.post("/medical-query")
@limiter.limit("10/minute")
async def medical_query(request: Request, query: MedicalQueryRequest):
    # Implementation
    pass
```

## Monitoring & Observability

### Health Checks

```python
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow(),
        "version": "1.0.0",
        "llm_status": await check_llm_health()
    }
```

### Logging

```python
import logging
import structlog

logger = structlog.get_logger(__name__)

@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    start_time = time.time()

    response = await call_next(request)

    process_time = time.time() - start_time
    logger.info(
        "request_processed",
        method=request.method,
        path=request.url.path,
        status_code=response.status_code,
        process_time=process_time
    )

    return response
```

### Metrics

```python
from prometheus_client import Counter, Histogram, generate_latest

REQUEST_COUNT = Counter('requests_total', 'Total requests', ['method', 'endpoint'])
REQUEST_DURATION = Histogram('request_duration_seconds', 'Request duration')

@app.middleware("http")
async def metrics_middleware(request: Request, call_next):
    start_time = time.time()

    response = await call_next(request)

    REQUEST_COUNT.labels(
        method=request.method,
        endpoint=request.url.path
    ).inc()

    REQUEST_DURATION.observe(time.time() - start_time)

    return response
```

## Deployment

### Docker Deployment

```bash
# Build production image
docker build -t uthsorgo-ai:latest .

# Run with health checks
docker run -d \
  --name uthsorgo-ai \
  -p 8000:8000 \
  --health-cmd="curl -f http://localhost:8000/health || exit 1" \
  --health-interval=30s \
  --health-timeout=10s \
  --health-retries=3 \
  --env-file .env \
  uthsorgo-ai:latest
```

### Cloud Deployment

**AWS ECS**
```bash
# Push to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account>.dkr.ecr.us-east-1.amazonaws.com
docker tag uthsorgo-ai:latest <account>.dkr.ecr.us-east-1.amazonaws.com/uthsorgo-ai:latest
docker push <account>.dkr.ecr.us-east-1.amazonaws.com/uthsorgo-ai:latest
```

**Google Cloud Run**
```bash
# Deploy to Cloud Run
gcloud run deploy uthsorgo-ai \
  --image gcr.io/project-id/uthsorgo-ai \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Environment Variables for Production

```env
# Production settings
RELOAD=false
LOG_LEVEL=warning
USE_GRANIAN=true
HOST=0.0.0.0
PORT=8000

# LLM API Keys (use secrets management)
OPENAI_API_KEY=${SECRET:openai-api-key}
ANTHROPIC_API_KEY=${SECRET:anthropic-api-key}
GOOGLE_API_KEY=${SECRET:google-api-key}

# Security
API_KEY=${SECRET:api-key}

# Monitoring
ENABLE_METRICS=true
PROMETHEUS_PORT=9090
```

## Troubleshooting

### Common Issues

**LLM API Errors**
```python
# Check API key validity
async def check_llm_health():
    try:
        response = await llm_client.simple_query("Hello")
        return {"status": "healthy", "provider": llm_client.provider}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}
```

**Memory Issues**
```bash
# Monitor memory usage
docker stats uthsorgo-ai

# Optimize model loading
export TORCH_NUM_THREADS=4
export OMP_NUM_THREADS=4
```

**Performance Issues**
```python
# Profile API endpoints
import cProfile
import pstats

@app.middleware("http")
async def profiling_middleware(request: Request, call_next):
    if request.query_params.get("profile"):
        profiler = cProfile.Profile()
        profiler.enable()

        response = await call_next(request)

        profiler.disable()
        stats = pstats.Stats(profiler)
        stats.sort_stats('cumulative')
        # Log or return profiling data

        return response
    else:
        return await call_next(request)
```

### Debug Mode

Enable detailed debugging:

```python
import logging

if settings.debug:
    logging.basicConfig(level=logging.DEBUG)
    logger = logging.getLogger("uthsorgo.ai")
    logger.debug("Debug mode enabled")
```

## Contributing

### Development Setup

1. Install development dependencies:
```bash
pip install -r requirements-dev.txt
```

2. Install pre-commit hooks:
```bash
pre-commit install
```

3. Run code formatting:
```bash
black .
isort .
flake8 .
```

### Testing Guidelines

- Write tests for all new endpoints
- Maintain test coverage above 80%
- Use pytest fixtures for common test data
- Mock external API calls in tests

### Code Style

- Follow PEP 8 guidelines
- Use type hints for all functions
- Document all public functions with docstrings
- Use meaningful variable and function names

## License

This AI microservice is part of the Uthsorgo healthcare management system and is licensed under the MIT License.

## Support

For technical support and questions:

- **Documentation**: FastAPI auto-generated docs at `/docs`
- **Health Status**: Monitor at `/health` endpoint
- **Logs**: Check application logs for detailed error information
- **Issues**: Report bugs in the project repository

---

**AI Team - Powering intelligent healthcare with advanced AI**