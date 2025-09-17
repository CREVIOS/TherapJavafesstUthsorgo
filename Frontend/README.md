# Uthsorgo Frontend

A modern, responsive web application for the Uthsorgo healthcare management system, built with Next.js 15, React 19, and TypeScript. Features real-time consultations, patient management, and AI-powered medical assistance.

## Technology Stack

- **Next.js 15** - React framework with App Router
- **React 19** - Latest React with concurrent features
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **Radix UI** - Accessible component primitives
- **React Hook Form** - Form management with validation
- **Zod** - Schema validation
- **Supabase** - Backend as a service
- **Agora RTC** - Real-time video communication
- **PNPM** - Fast, disk space efficient package manager

## Features

### Core Features

**Authentication & Authorization**
- Secure user registration and login
- JWT token management with refresh
- Role-based access control (Patient, Provider, Admin)
- Email verification and password reset

**Patient Dashboard**
- Personal health profile management
- Medical history and records
- Appointment scheduling and management
- Prescription tracking
- Health metrics visualization

**Provider Dashboard**
- Patient management interface
- Appointment calendar and scheduling
- Consultation management
- Prescription writing tools
- Performance analytics

**Admin Panel**
- User management and verification
- System configuration
- Analytics and reporting
- Content management

### Advanced Features

**Real-time Video Consultations**
- High-quality video calls with Agora RTC
- Screen sharing capabilities
- In-call chat messaging
- Recording and playback (where permitted)
- Connection quality monitoring

**AI Integration**
- Medical query assistant
- Drug identification from images
- Health risk assessment
- Symptom checker
- Medical research integration

**Responsive Design**
- Mobile-first approach
- Progressive Web App (PWA) capabilities
- Offline functionality for critical features
- Cross-browser compatibility

## Project Structure

```
Frontend/
├── app/                     # Next.js App Router
│   ├── (auth)/             # Authentication routes
│   │   ├── login/
│   │   ├── register/
│   │   └── verify-email/
│   ├── admin/              # Admin dashboard
│   ├── appointments/       # Appointment management
│   ├── consultation/       # Video consultation
│   ├── diagnostics/        # Medical diagnostics
│   ├── doctor/            # Provider dashboard
│   │   ├── appointments/
│   │   ├── patients/
│   │   ├── settings/
│   │   └── study/
│   ├── patient/           # Patient dashboard
│   ├── patients/          # Patient management
│   └── reports/           # Reports and analytics
├── components/            # Reusable React components
│   ├── ui/               # Base UI components
│   ├── auth/             # Authentication components
│   ├── consultation/     # Video consultation components
│   ├── forms/            # Form components
│   └── charts/           # Data visualization
├── contexts/             # React contexts
│   ├── auth-context.tsx
│   └── medical-context.tsx
├── lib/                  # Utility functions
│   ├── api.ts           # API client
│   ├── auth.ts          # Authentication utilities
│   ├── validation.ts    # Form validation schemas
│   └── utils.ts         # Helper functions
├── styles/              # Global styles
├── public/              # Static assets
└── middleware.ts        # Next.js middleware
```

## Installation & Setup

### Prerequisites

- Node.js 20.11.0 or higher
- PNPM 9.0.0 or higher
- Backend API running (see Backend README)

### 1. Install Dependencies

```bash
cd Frontend
pnpm install
```

### 2. Environment Configuration

Create a `.env.local` file in the Frontend directory:

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_AI_API_URL=http://localhost:8000

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# Agora RTC Configuration
NEXT_PUBLIC_AGORA_APP_ID=your-agora-app-id

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=Uthsorgo
```

### 3. Development Server

```bash
# Start development server
pnpm dev

# Start with Turbo (faster builds)
pnpm dev:turbo
```

Access the application at http://localhost:3000

### 4. Build for Production

```bash
# Create production build
pnpm build

# Start production server
pnpm start
```

## Available Scripts

```bash
# Development
pnpm dev              # Start development server
pnpm dev:turbo        # Start with Turbo mode

# Building
pnpm build            # Create production build
pnpm build:turbo      # Build with Turbo mode

# Code Quality
pnpm lint             # Run ESLint
pnpm type-check       # Run TypeScript compiler

# Analysis
pnpm analyze          # Analyze bundle size
```

## API Integration

### Authentication

The frontend uses JWT tokens for authentication:

```typescript
// Login example
const response = await api.post('/auth/login', {
  email: 'user@example.com',
  password: 'password'
});

const { accessToken, refreshToken } = response.data;
```

### API Client

All API calls use the configured client in `lib/api.ts`:

```typescript
import { api } from '@/lib/api';

// GET request
const patients = await api.get('/patients');

// POST request with authentication
const newAppointment = await api.post('/appointments', appointmentData);

// Error handling is built-in
```

### Real-time Features

Video consultations use Agora RTC SDK:

```typescript
import AgoraRTC from 'agora-rtc-sdk-ng';

const client = AgoraRTC.createClient({
  mode: 'rtc',
  codec: 'vp8'
});

await client.join(appId, channelName, token, uid);
```

## Component Architecture

### UI Components

Built with Radix UI primitives and styled with Tailwind CSS:

```typescript
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

function MyComponent() {
  return (
    <Dialog>
      <Button variant="primary" size="lg">
        Schedule Appointment
      </Button>
    </Dialog>
  );
}
```

### Form Handling

Forms use React Hook Form with Zod validation:

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

function LoginForm() {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema)
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('email')} />
      {errors.email && <span>{errors.email.message}</span>}
    </form>
  );
}
```

### State Management

Uses React Context for global state:

```typescript
// contexts/auth-context.tsx
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
```

## Styling Guidelines

### Tailwind CSS

Use utility classes for consistent styling:

```tsx
<div className="bg-white rounded-lg shadow-md p-6 space-y-4">
  <h2 className="text-2xl font-semibold text-gray-900">
    Patient Profile
  </h2>
  <p className="text-gray-600 leading-relaxed">
    View and manage patient information
  </p>
</div>
```

### Component Variants

Use class-variance-authority for component variants:

```typescript
import { cva } from 'class-variance-authority';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-md font-medium',
  {
    variants: {
      variant: {
        primary: 'bg-blue-600 text-white hover:bg-blue-700',
        secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300'
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        md: 'h-10 px-4',
        lg: 'h-12 px-6 text-lg'
      }
    }
  }
);
```

## Testing

### Unit Tests

```bash
# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Generate coverage report
pnpm test:coverage
```

### End-to-End Tests

```bash
# Run E2E tests
pnpm test:e2e

# Run E2E tests in UI mode
pnpm test:e2e:ui
```

### Example Test

```typescript
import { render, screen } from '@testing-library/react';
import { LoginForm } from '@/components/auth/login-form';

test('renders login form', () => {
  render(<LoginForm />);

  expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
});
```

## Performance Optimization

### Code Splitting

Next.js automatically splits code by routes and components:

```typescript
import dynamic from 'next/dynamic';

// Lazy load heavy components
const VideoConsultation = dynamic(
  () => import('@/components/consultation/video-consultation'),
  { loading: () => <div>Loading consultation...</div> }
);
```

### Image Optimization

Use Next.js Image component:

```typescript
import Image from 'next/image';

<Image
  src="/patient-avatar.jpg"
  alt="Patient Avatar"
  width={64}
  height={64}
  priority
/>
```

### Bundle Analysis

Analyze bundle size:

```bash
pnpm analyze
```

## Security

### Content Security Policy

Configured in `next.config.js`:

```javascript
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; script-src 'self' 'unsafe-eval';"
  }
];
```

### Environment Variables

Sensitive data uses server-side environment variables:

```typescript
// Only expose public variables to client
const publicConfig = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL
};
```

## Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy to Vercel
vercel

# Deploy to production
vercel --prod
```

### Docker

```bash
# Build Docker image
docker build -t uthsorgo-frontend .

# Run container
docker run -p 3000:3000 uthsorgo-frontend
```

### Static Export

```bash
# Generate static export
pnpm build
pnpm export
```

## Development Guidelines

### Code Style

- Use TypeScript for all new code
- Follow ESLint and Prettier configurations
- Use meaningful component and variable names
- Add JSDoc comments for complex functions

### Component Guidelines

- Keep components small and focused
- Use composition over inheritance
- Implement proper error boundaries
- Add loading and error states

### Performance Guidelines

- Use React.memo for expensive components
- Implement proper key props for lists
- Avoid inline objects and functions in JSX
- Use useCallback and useMemo appropriately

## Troubleshooting

### Common Issues

**Build Errors**
```bash
# Clear Next.js cache
rm -rf .next

# Clear node_modules and reinstall
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

**Type Errors**
```bash
# Run type checking
pnpm type-check

# Update TypeScript definitions
pnpm add -D @types/node @types/react @types/react-dom
```

**API Connection Issues**
- Verify backend is running on correct port
- Check CORS configuration in backend
- Verify environment variables are set correctly

### Debug Mode

Enable debug logging:

```typescript
// In development
if (process.env.NODE_ENV === 'development') {
  console.log('Debug info:', debugData);
}
```

## Contributing

1. Follow the existing code style and patterns
2. Add tests for new components and features
3. Update documentation for API changes
4. Ensure TypeScript types are properly defined
5. Test across different browsers and devices

## License

This project is part of the Uthsorgo healthcare management system and is licensed under the MIT License.

## Support

For technical support:

- Check the [troubleshooting section](#troubleshooting)
- Review the [Next.js documentation](https://nextjs.org/docs)
- Open an issue in the project repository
- Contact the development team

---

**Frontend Team - Building intuitive healthcare interfaces**