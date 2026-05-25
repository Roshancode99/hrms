# HRMS - Human Resource Management System

A comprehensive full-stack Human Resource Management System built with TypeScript, React, Node.js, and PostgreSQL.

##  Features

- **Employee Management**: Complete employee lifecycle management
- **Attendance Tracking**: Real-time attendance monitoring and reporting
- **Leave Management**: Leave requests, approvals, and calendar integration
- **Payroll Processing**: Automated salary calculations and payslips
- **Performance Evaluation**: Employee performance tracking and reviews
- **User Authentication**: Secure JWT-based authentication system
- **Role-based Access Control**: Multi-level user permissions
- **Responsive Design**: Mobile-friendly interface
- **Real-time Notifications**: Instant updates and alerts

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **React Router** for navigation
- **Axios** for API communication
- **React Hook Form** for form management
- **Tailwind CSS** for styling

### Backend
- **Node.js** with Express.js
- **TypeScript** for type safety
- **Prisma ORM** for database management
- **PostgreSQL** database
- **JWT** for authentication
- **bcryptjs** for password hashing
- **Multer** for file uploads

### DevOps & Deployment
- **Apache HTTP Server** as reverse proxy
- **PM2** for process management
- **GitHub Actions** for CI/CD
- **Self-hosted runners** for deployment

##  Project Structure

```
hrms/
├── client/                 # React frontend
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
├── server/                 # Node.js backend
│   ├── src/
│   ├── prisma/
│   ├── uploads/
│   └── package.json
├── .github/
│   └── workflows/          # GitHub Actions workflows
├── scripts/                # Deployment scripts
├── apache-config.conf      # Apache configuration
├── pm2.config.js          # PM2 configuration
└── README.md
```

##  Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 12+
- Git

### Local Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/hrms.git
   cd hrms
   ```

2. **Set up the database**
   ```bash
   # Create PostgreSQL database
   createdb hrms
   ```

3. **Configure environment variables**
   ```bash
   # Copy environment template
   cp .env.example .env
   
   # Edit with your database credentials
   nano .env
   ```

4. **Install dependencies and start development**
   ```bash
   # Install server dependencies
   cd server
   npm install
   
   # Generate Prisma client and run migrations
   npx prisma generate
   npx prisma migrate dev
   
   # Start server (runs on port 5011)
   npm run dev
   
   # In another terminal, install client dependencies
   cd ../client
   npm install
   
   # Start client (runs on port 5173)
   npm run dev
   ```

5. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5011

##  Production Deployment

### Apache Deployment with GitHub Actions CI/CD

The HRMS application uses Apache as a reverse proxy with automated deployment via GitHub Actions:

📖 **[Complete Apache Deployment Guide](./APACHE-DEPLOYMENT.md)**

#### Quick Setup:
```bash
# Clone and run setup script
git clone https://github.com/YOUR_USERNAME/hrms.git
cd hrms
chmod +x apache-setup.sh
./apache-setup.sh
```

#### Manual Setup:
1. **Set up Ubuntu server**
   ```bash
   wget https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_REPO/main/scripts/server-setup.sh
   chmod +x server-setup.sh
   ./server-setup.sh
   ```

2. **Set up GitHub Actions runner**
   ```bash
   wget https://raw.githubusercontent.com/YOUR_USERNAME/YOUR_REPO/main/scripts/setup-runner.sh
   chmod +x setup-runner.sh
   ./setup-runner.sh
   ```

3. **Configure environment**
   - Place your `.env` file in `/home/bulls/publish/hrms/.env`
   - Update database credentials and JWT secrets

#### Deployment Features:
-  **Automated CI/CD**: Push to main branch triggers deployment
-  **Zero-downtime deployment**: PM2 manages application lifecycle
-  **Apache reverse proxy**: Serves static files and proxies API calls
-  **Self-hosted runners**: Direct deployment to your Ubuntu server
-  **Environment preservation**: Your `.env` file is preserved during deployments
-  **Health checks**: Automatic verification after deployment

##  Environment Configuration

Create a `.env` file in the server directory or at `/home/bulls/publish/hrms/.env` for production:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/hrms?schema=public"

# Server
PORT=5011
NODE_ENV=production

# Authentication
JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRES_IN="7d"

# File Upload
UPLOAD_PATH="./uploads"
MAX_FILE_SIZE=10485760

# Email (optional)
EMAIL_HOST="smtp.gmail.com"
EMAIL_PORT=587
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"
```

##  API Documentation

### Authentication Endpoints

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile

### Employee Endpoints

- `GET /api/employees` - Get all employees
- `POST /api/employees` - Create employee
- `GET /api/employees/:id` - Get employee by ID
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Delete employee

### Attendance Endpoints

- `GET /api/attendance` - Get attendance records
- `POST /api/attendance/checkin` - Check in
- `POST /api/attendance/checkout` - Check out
- `GET /api/attendance/report` - Attendance report

### Leave Endpoints

- `GET /api/leaves` - Get leave requests
- `POST /api/leaves` - Submit leave request
- `PUT /api/leaves/:id/approve` - Approve leave
- `PUT /api/leaves/:id/reject` - Reject leave

##  Testing

### Backend Tests
```bash
cd server
npm test
```

### Frontend Tests
```bash
cd client
npm test
```

##  Development Commands

### Server Commands
```bash
cd server

# Development with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run database migrations
npx prisma migrate dev

# Reset database
npx prisma migrate reset

# Generate Prisma client
npx prisma generate

# View database in browser
npx prisma studio
```

### Client Commands
```bash
cd client

# Development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint

# Type checking
npm run type-check
```

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcryptjs for secure password storage
- **Input Validation**: Comprehensive input sanitization
- **CORS Protection**: Configured CORS policies
- **Rate Limiting**: API rate limiting to prevent abuse
- **File Upload Security**: Safe file upload handling
- **SQL Injection Protection**: Prisma ORM prevents SQL injection

##  Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

##  Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Test database connection
psql -h localhost -U your_user -d hrms
```

#### Port Already in Use
```bash
# Kill process on port 5011 (server)
lsof -ti:5011 | xargs kill -9

# Kill process on port 5173 (client)
lsof -ti:5173 | xargs kill -9
```

#### Permission Issues
```bash
# Fix file permissions
chmod +x apache-setup.sh
sudo chown -R $USER:$USER .
```

#### Deployment Issues
```bash
# Check PM2 status
pm2 status

# Check application logs
pm2 logs hrms-server

# Restart application
pm2 restart hrms-server

# Check Apache status
sudo systemctl status apache2

# Check Apache logs
sudo tail -f /var/log/apache2/error.log
```

##  Support

For deployment issues:
- Check the [Apache Deployment Guide](./APACHE-DEPLOYMENT.md)
- Review GitHub Actions workflow logs
- Check system logs for errors

For general support:
- Create an issue on GitHub
- Check existing issues for solutions
- Review the troubleshooting sections

##  License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

##Acknowledgments

- React and Node.js communities
- Prisma team for the excellent ORM
- All contributors and testers

---

**Happy coding! 🚀**
