# Uthsorgo Healthcare Management System

A comprehensive, modern healthcare management platform built with microservices architecture, featuring patient management, provider services, AI-powered medical assistance, and real-time consultation capabilities.

## Project Overview

Uthsorgo is a full-stack healthcare management system that enables:

- **Patient Management**: Complete patient profiles, medical history, and health tracking
- **Provider Services**: Healthcare provider management with specializations and scheduling
- **AI Medical Assistant**: Intelligent drug identification, medical recommendations, and health insights
- **Telemedicine**: Real-time video consultations with Agora RTC integration
- **Mobile Application**: Cross-platform mobile app for patients and providers
- **BMDC Integration**: Bangladesh Medical & Dental Council verification system

## Architecture

The system follows a microservices architecture with the following components:

```
Uthsorgo/
├── Backend/              # Spring Boot REST API server
├── Frontend/             # Next.js web application
├── AI/                   # Python FastAPI AI microservice
├── App/                  # Flutter mobile application
├── BMDC/                 # BMDC verification service
└── Edge/                 # Edge computing services
```

## Technology Stack

### Backend
- **Spring Boot 3.2** with Java 21
- **PostgreSQL** database with Supabase hosting
- **Spring Security** with JWT authentication
- **MapStruct** for object mapping
- **Maven** build system

### Frontend
- **Next.js 15** with React 19
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **Radix UI** component library
- **PNPM** package manager

### AI Microservice
- **FastAPI** Python framework
- **LangGraph** for AI workflows
- **Multiple LLM providers** (OpenAI, Anthropic, Google Gemini)
- **Medical knowledge** integration

### Mobile Application
- **Flutter** framework
- **Cross-platform** support (iOS, Android)
- **Real-time** synchronization

### DevOps & Infrastructure
- **Docker** containerization
- **GitHub Actions** CI/CD
- **Supabase** cloud backend
- **Agora RTC** for video calls

## Quick Start

### Prerequisites

- Java 21+
- Node.js 20+
- Python 3.11+
- Flutter SDK
- Docker & Docker Compose
- PostgreSQL 13+

### 1. Clone Repository

```bash
git clone https://github.com/your-org/Uthsorgo.git
cd Uthsorgo
```

### 2. Environment Setup

Create environment files for each service:

```bash
# Backend configuration
cp Backend/.env.example Backend/.env

# Frontend configuration
cp Frontend/.env.example Frontend/.env

# AI service configuration
cp AI/.env.example AI/.env
```

### 3. Database Setup

```bash
# Start PostgreSQL with Docker
docker-compose up -d postgres

# Run database migrations
cd Backend
mvn flyway:migrate
```

### 4. Start Services

#### Option A: Docker Compose (Recommended)
```bash
docker-compose up -d
```

#### Option B: Manual Startup

**Backend:**
```bash
cd Backend
mvn spring-boot:run
```

**Frontend:**
```bash
cd Frontend
pnpm install
pnpm dev
```

**AI Service:**
```bash
cd AI
pip install -r requirements.txt
python main.py
```

**Mobile App:**
```bash
cd App
flutter pub get
flutter run
```

### 5. Access Applications

- **Web App**: http://localhost:3000
- **Backend API**: http://localhost:8080
- **AI Service**: http://localhost:8000
- **API Documentation**: http://localhost:8080/swagger-ui.html

## Features

### Core Healthcare Features

**Patient Management**
- Complete patient profiles with medical history
- Allergy and medication tracking
- Health metrics monitoring
- Diagnostic test results management

**Provider Services**
- Healthcare provider registration and verification
- Specialty and department management
- Availability scheduling
- Patient consultation management

**Appointment System**
- Real-time appointment scheduling
- Automated reminder notifications
- Video consultation integration
- Appointment history tracking

### Advanced Features

**AI Medical Assistant**
- Drug identification from images
- Medical recommendation engine
- Symptom analysis and triage
- Health risk assessment
- Medical research integration

**Telemedicine Platform**
- High-quality video consultations
- Screen sharing capabilities
- Real-time chat during consultations
- Prescription management during calls

**Analytics & Reporting**
- Patient health dashboards
- Provider performance metrics
- System usage analytics
- Medical outcome tracking

## API Documentation

### Authentication
All API endpoints require JWT authentication except public registration/login endpoints.

**Base URL**: `http://localhost:8080/api/v1`

**Authentication Header**:
```
Authorization: Bearer <jwt_token>
```

### Key Endpoints

**Authentication**
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/refresh` - Token refresh

**Patient Management**
- `GET /patients` - List patients
- `POST /patients` - Create patient
- `GET /patients/{id}` - Get patient details
- `PUT /patients/{id}` - Update patient

**Appointments**
- `GET /appointments` - List appointments
- `POST /appointments` - Create appointment
- `PUT /appointments/{id}/confirm` - Confirm appointment
- `DELETE /appointments/{id}` - Cancel appointment

**AI Services**
- `POST /ai/drug-identification` - Identify drugs from images
- `POST /ai/medical-query` - Medical Q&A
- `POST /ai/health-assessment` - Health risk assessment

For complete API documentation, visit the Swagger UI at `/swagger-ui.html`

## Development

### Project Structure

```
Uthsorgo/
├── Backend/
│   ├── src/main/java/com/uthsorgo/
│   │   ├── config/           # Configuration classes
│   │   ├── controller/       # REST controllers
│   │   ├── entity/          # JPA entities
│   │   ├── repository/      # Data access layer
│   │   ├── service/         # Business logic
│   │   └── security/        # Security configuration
│   └── src/test/            # Test files
├── Frontend/
│   ├── app/                 # Next.js app router
│   ├── components/          # React components
│   ├── lib/                 # Utility functions
│   └── styles/              # CSS files
├── AI/
│   ├── routes/              # FastAPI routes
│   ├── models/              # AI models
│   ├── tools/               # AI tools and utilities
│   └── workflow/            # LangGraph workflows
└── App/
    ├── lib/                 # Flutter app logic
    ├── screens/             # UI screens
    └── widgets/             # Custom widgets
```

### Running Tests

**Backend Tests**
```bash
cd Backend
mvn test
mvn verify  # Integration tests
```

**Frontend Tests**
```bash
cd Frontend
pnpm test
pnpm test:e2e
```

**AI Service Tests**
```bash
cd AI
python -m pytest
```

### Building for Production

**Backend**
```bash
cd Backend
mvn clean package -Pprod
```

**Frontend**
```bash
cd Frontend
pnpm build
```

**AI Service**
```bash
cd AI
docker build -t uthsorgo-ai .
```

**Mobile App**
```bash
cd App
flutter build apk  # Android
flutter build ios  # iOS
```

## Deployment

### Docker Deployment

```bash
# Build all services
docker-compose build

# Deploy to production
docker-compose -f docker-compose.prod.yml up -d
```

### Cloud Deployment

The application is designed for cloud deployment with:

- **Backend**: Deployable to AWS ECS, Google Cloud Run, or Azure Container Instances
- **Frontend**: Optimized for Vercel, Netlify, or AWS CloudFront
- **Database**: Supabase PostgreSQL or AWS RDS
- **AI Service**: Docker container deployment on any cloud provider

### Environment Variables

**Backend**
```env
DATABASE_URL=postgresql://localhost:5432/uthsorgo
JWT_SECRET=your-secret-key
SUPABASE_URL=your-supabase-url
AGORA_APP_ID=your-agora-app-id
```

**Frontend**
```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_AGORA_APP_ID=your-agora-app-id
```

**AI Service**
```env
OPENAI_API_KEY=your-openai-key
ANTHROPIC_API_KEY=your-anthropic-key
GOOGLE_API_KEY=your-google-key
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/new-feature`)
3. Commit your changes (`git commit -am 'Add new feature'`)
4. Push to the branch (`git push origin feature/new-feature`)
5. Create a Pull Request

### Code Standards

- **Java**: Follow Google Java Style Guide
- **TypeScript**: Use ESLint and Prettier configurations
- **Python**: Follow PEP 8 guidelines
- **Dart/Flutter**: Use dart format

### Testing Requirements

- Minimum 70% code coverage for new features
- All API endpoints must have integration tests
- UI components must have unit tests
- AI workflows must have validation tests

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support and questions:

- **Email**: asifsadek509@gmail.com
- **Documentation**: [Wiki](../../wiki)
- **Issues**: [GitHub Issues](../../issues)
- **Discussions**: [GitHub Discussions](../../discussions)

## Team

**Development Team**
- Lead Developer: Asif Sadek
- Backend Development: Spring Boot Team
- Frontend Development: React Team
- AI Development: Python Team
- Mobile Development: Flutter Team

## Acknowledgments

- Therap Javafest 2024 Competition
- Bangladesh Medical & Dental Council (BMDC)
- Open source communities and contributors
- Healthcare professionals who provided domain expertise

---

**Built with care for better healthcare management**