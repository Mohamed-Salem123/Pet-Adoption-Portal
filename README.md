# Pet Portal

A virtual pet management system where users can adopt and take care of pets.

## Features

- User authentication (login/logout)
- Pet adoption and management
- Pet feeding and playing
- Virtual shop for pet supplies
- Admin dashboard with activity logs
- Custom pet type management

## Setup Instructions

1. Install dependencies:
```bash
npm install
```

2. Run development server:
```bash
npm run dev
```

3. Access the application:
- Open http://localhost:5173 in your browser
- Admin login:
  - Username: admin
- Test user login:
  - Username: user
- Demo credentials are seeded locally for development and are not listed here.

## WebStorm Setup

1. Open WebStorm
2. Go to File > Open
3. Select the project folder
4. WebStorm will detect it as a Node.js project
5. Open the Terminal in WebStorm (View > Tool Windows > Terminal)
6. Run `npm install` to install dependencies
7. Run `npm run dev` to start the development server
8. Click the URL in the terminal to open the app

## Project Structure

- `/src/routes/` - SvelteKit routes and API endpoints
- `/src/lib/` - Shared utilities and types
- `/static/data/` - JSON data files
- `/static/images/` - Image assets

## Technologies Used

- SvelteKit - Web framework
- TypeScript - Programming language
- TailwindCSS - Styling
- Node.js - Runtime environment
