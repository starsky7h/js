# JIRA Metrics Web Application

A standalone web application for analyzing JIRA workflow metrics, including lead time and predictability charts. Originally developed as a Chrome extension, now converted to a full web application that can be deployed locally or in Docker containers.

## Features

- **Cumulative Flow Diagrams (CFD)** - Visualize workflow stages and work in progress
- **Lead Time Analysis** - Track how long work items take to complete  
- **Predictability Charts** - Analyze team performance consistency
- **Multi-board Support** - Switch between different JIRA boards
- **JIRA Cloud & Server Support** - Works with both JIRA Cloud and self-hosted instances
- **Responsive Design** - Works on desktop and mobile devices
- **Data Export** - Export metrics data as CSV

## Prerequisites

- Node.js 16+ 
- npm or yarn
- JIRA instance (Cloud or Server) with API access

## Installation

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd jira-metrics-plugin-main
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your JIRA credentials:
   ```env
   # For JIRA Cloud
   REACT_APP_JIRA_BASE_URL=https://your-domain.atlassian.net
   REACT_APP_JIRA_USERNAME=your-email@example.com
   REACT_APP_JIRA_API_TOKEN=your-api-token
   REACT_APP_JIRA_TYPE=cloud

   # For JIRA Server
   # REACT_APP_JIRA_BASE_URL=http://your-jira-server.com:8080
   # REACT_APP_JIRA_USERNAME=your-username
   # REACT_APP_JIRA_PASSWORD=your-password
   # REACT_APP_JIRA_TYPE=server
   ```

4. **Start the development server**
   ```bash
   npm start
   ```

   The application will be available at `http://localhost:3000`

### Docker Deployment

1. **Build and run with Docker Compose**
   ```bash
   docker-compose up --build
   ```

   The application will be available at `http://localhost:3000`

2. **Build and run with Docker**
   ```bash
   # Build the image
   docker build -t jira-metrics-app .
   
   # Run the container
   docker run -p 3000:80 jira-metrics-app
   ```

## Configuration

### JIRA Cloud Setup

1. **Generate API Token**
   - Go to [Atlassian Account Settings](https://id.atlassian.com/manage-profile/security/api-tokens)
   - Create API token
   - Copy the token to your `.env` file

2. **Required Permissions**
   - Browse projects
   - View board
   - View development tools

### JIRA Server Setup

1. **Enable REST API**
   - Ensure REST API is enabled in JIRA administration
   - Configure CORS if accessing from different domains

2. **User Permissions**
   - User needs browse permissions for target projects
   - API access must be enabled

## Usage

1. **Initial Setup**
   - Open the application in your browser
   - Configure your JIRA connection
   - Select a board to analyze

2. **Analyzing Metrics**
   - View Cumulative Flow Diagrams
   - Analyze lead times
   - Check predictability metrics
   - Apply filters and swimlanes

3. **Data Export**
   - Export metrics data as CSV
   - Save charts as images

## Project Structure

```
src/
├── components/          # React components
│   ├── JiraConnectionForm.jsx
│   └── BoardSelector.jsx
├── config/             # Configuration files
│   ├── jiraConfig.js
│   └── constants.js
├── contexts/           # React contexts
│   ├── JiraDataContext.jsx
│   └── GlobalSettingsContext.jsx
├── pages/              # Page components
│   ├── SetupPage.jsx
│   └── MainPage.jsx
├── services/           # API services
│   └── jiraAPI.js
└── utils/              # Utility functions
```

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `REACT_APP_JIRA_BASE_URL` | JIRA instance URL | `https://company.atlassian.net` |
| `REACT_APP_JIRA_USERNAME` | JIRA username/email | `user@company.com` |
| `REACT_APP_JIRA_API_TOKEN` | API token (Cloud) | `1234567890abcdef` |
| `REACT_APP_JIRA_PASSWORD` | Password (Server) | `your-password` |
| `REACT_APP_JIRA_TYPE` | JIRA type (`cloud` or `server`) | `cloud` |

## Development

### Available Scripts

- `npm start` - Start development server
- `npm run build` - Build for production
- `npm test` - Run tests
- `npm run lint` - Run ESLint

### Adding New Features

1. Create components in `src/components/`
2. Add API endpoints in `src/services/jiraAPI.js`
3. Update contexts for state management
4. Add routes in `src/App.jsx`

## Production Deployment

### Docker Production

1. **Build production image**
   ```bash
   docker build -t jira-metrics-prod .
   ```

2. **Run with environment variables**
   ```bash
   docker run -p 80:80 \
     -e REACT_APP_JIRA_BASE_URL=https://company.atlassian.net \
     -e REACT_APP_JIRA_USERNAME=user@company.com \
     -e REACT_APP_JIRA_API_TOKEN=your-token \
     jira-metrics-prod
   ```

### Manual Deployment

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Deploy the `build` folder** to your web server
3. **Configure reverse proxy** (nginx/Apache) for SPA routing

## Troubleshooting

### Common Issues

1. **CORS Errors**
   - Configure CORS in JIRA Server
   - Use reverse proxy for same-origin requests

2. **Authentication Failures**
   - Verify API token is valid (Cloud)
   - Check username/password (Server)
   - Ensure user has required permissions

3. **Board Not Found**
   - Verify board ID is correct
   - Check user has board access
   - Ensure board type is supported (Scrum/Kanban)

### Debug Mode

Enable debug logging by opening browser developer console and checking for error messages.

## Privacy Policy

Please refer to our [Privacy Policy](PRIVACY_POLICY.md) for information on data handling and protection.

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Add tests
5. Submit pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues and questions:
- Create GitHub issue
- Contact: argood42@gmail.com
- Website: https://anvarkhakimov.com
