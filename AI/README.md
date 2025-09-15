# Uthsorgo Healthcare Backend

A state-of-the-art Spring Boot backend for healthcare management system with comprehensive user management, authentication, and modern architectural patterns.

## 🚀 Technologies Used

- **Spring Boot 3.2.1** - Latest Spring Boot with Java 21
- **Spring Security 6** - Modern security with JWT authentication
- **Spring Data JPA** - Data persistence with Hibernate
- **PostgreSQL** - Primary database
- **Supabase** - Database hosting and authentication integration
- **JWT (JJWT 0.12.3)** - Stateless authentication
- **MapStruct** - DTO mapping
- **OpenAPI 3 / Swagger** - API documentation
- **Maven** - Dependency management
- **Lombok** - Reduced boilerplate code
- **HikariCP** - Connection pooling
- **Testcontainers** - Integration testing

## 📋 Features

### User Management

- ✅ Complete CRUD operations for users
- ✅ Role-based access control (Patient, Provider, Admin)
- ✅ User search and filtering
- ✅ Batch operations
- ✅ User statistics and analytics

### Authentication & Security

- ✅ JWT-based authentication
- ✅ Refresh token support
- ✅ Role-based authorization
- ✅ Secure password handling
- ✅ CORS configuration

### Data Management

- ✅ JPA entities with inheritance
- ✅ Custom repository queries
- ✅ Database migrations with Flyway
- ✅ Audit trails
- ✅ Caching support

### API Documentation

- ✅ OpenAPI 3.0 specification
- ✅ Swagger UI integration
- ✅ Comprehensive endpoint documentation

## 🏗️ Architecture

```
src/main/java/com/uthsorgo/
├── config/              # Configuration classes
│   ├── SecurityConfig.java
│   ├── DatabaseConfig.java
│   ├── OpenApiConfig.java
│   └── CacheConfig.java
├── security/            # Security components
│   ├── JwtUtils.java
│   ├── JwtAuthenticationFilter.java
│   ├── JwtAuthenticationEntryPoint.java
│   └── UserPrincipal.java
├── user/                # User domain
│   ├── User.java
│   ├── PatientUser.java
│   ├── ProviderUser.java
│   ├── AdminUser.java
│   ├── dto/             # Data Transfer Objects
│   ├── repository/      # Data access layer
│   ├── service/         # Business logic
│   ├── controller/      # REST endpoints
│   └── mapper/          # Entity-DTO mapping
├── auth/                # Authentication
│   ├── controller/
│   ├── service/
│   └── dto/
├── exception/           # Global error handling
└── UthsorgoApplication.java
```

## 🛠️ Setup & Installation

### Prerequisites

- Java 21 or higher
- Maven 3.6+
- PostgreSQL 13+
- Supabase account (for cloud deployment)

### Local Development Setup

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd Uthsorgo
   ```

2. **Database Setup**

   - Create a PostgreSQL database
   - Run the SQL script from `/Users/asif/Downloads/Telegram Desktop/db.sql`
   - Update database credentials in `application.yml`

3. **Environment Variables**

   ```bash
   export DATABASE_URL="postgresql://localhost:5432/uthsorgo"
   export DB_PASSWORD="your-password"
   export JWT_SECRET="your-jwt-secret-key-minimum-32-characters"
   ```

4. **Build and Run**
   ```bash
   mvn clean compile
   mvn spring-boot:run
   ```

### Supabase Configuration

Update `application.yml` with your Supabase credentials:

```yaml
spring:
  datasource:
    url: postgresql://postgres.hfebwznqmyktkpzmufnn:b27zCFTOkjNQoPPK@aws-1-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true
    username: postgres.hfebwznqmyktkpzmufnn
    password: b27zCFTOkjNQoPPK

uthsorgo:
  supabase:
    url: https://hfebwznqmyktkpzmufnn.supabase.co
    anon-key: your-anon-key
    service-role-key: your-service-role-key
```

## 📚 API Documentation

Once the application is running, access the API documentation at:

- **Swagger UI**: http://localhost:8080/api/v1/swagger-ui.html
- **OpenAPI JSON**: http://localhost:8080/api/v1/v3/api-docs

## 🔐 Authentication

### Registration

```bash
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "name": "John Doe",
  "password": "securePassword123!",
  "confirmPassword": "securePassword123!",
  "role": "PATIENT",
  "phone": "+1234567890"
}
```

### Login

```bash
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123!"
}
```

### Using JWT Token

```bash
Authorization: Bearer <your-jwt-token>
```

## 📡 Key API Endpoints

### User Management

- `GET /api/v1/users` - Get all users (Admin only)
- `POST /api/v1/users` - Create user (Admin only)
- `GET /api/v1/users/{id}` - Get user by ID
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user (Admin only)
- `GET /api/v1/users/search` - Search users
- `GET /api/v1/users/statistics` - User statistics (Admin only)

### Authentication

- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh token
- `POST /api/v1/auth/logout` - User logout
- `GET /api/v1/auth/me` - Get current user profile

## 🏥 User Roles

### Patient (`PATIENT`)

- Access to own profile and health data
- Book appointments
- View health plans and diagnostics

### Provider (`PROVIDER`)

- Access to patient data (with permissions)
- Manage appointments
- Create diagnostic assessments
- View assigned patients

### Admin (`ADMIN`)

- Full system access
- User management
- System configuration
- Analytics and reporting

## 🧪 Testing

### Run Tests

```bash
mvn test
```

### Integration Tests with Testcontainers

```bash
mvn verify
```

## 📊 Monitoring & Health Checks

- **Health Check**: http://localhost:8080/api/v1/actuator/health
- **Metrics**: http://localhost:8080/api/v1/actuator/metrics
- **Info**: http://localhost:8080/api/v1/actuator/info

## 🚀 Deployment

### Docker Build

```bash
mvn spring-boot:build-image
```

### Production Profile

```bash
java -jar target/uthsorgo-backend-1.0.0.jar --spring.profiles.active=production
```

## 🔧 Configuration

### Database Tuning

- HikariCP connection pooling configured
- Optimized Hibernate settings
- Proper indexing strategy

### Security Hardening

- JWT with secure secret rotation
- CORS properly configured
- Rate limiting ready
- SQL injection protection

### Performance

- Caching enabled for frequently accessed data
- Lazy loading optimized
- Query optimization with custom repositories

## 📝 Database Schema

The application uses a comprehensive healthcare database schema with:

- **Users** - Base user table with role inheritance
- **Patient Users** - Patient-specific data (medical history, allergies)
- **Provider Users** - Provider credentials and specializations
- **Admin Users** - Administrative access and permissions
- **Health Plans** - Personalized patient health plans
- **Diagnostic Assessments** - Medical evaluations and results
- **Appointments** - Scheduling and management
- **Medications** - Drug database and prescriptions

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:

- Email: support@uthsorgo.com
- Documentation: [API Docs](http://localhost:8080/api/v1/swagger-ui.html)
- Issues: Create an issue in the repository

---

**Built with ❤️ by the Uthsorgo Team**
