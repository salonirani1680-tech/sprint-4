# AI Cover Letter Generator

An AI-powered web application that generates professional and personalized cover letters based on candidate details and job requirements.

## Features

* Candidate Name, Job Role, Company and Skills input
* Job Description support
* AI-generated personalized cover letters
* Google Gemini API integration
* `Generating...` loading state
* Copy to Clipboard functionality
* PDF Resume upload and text extraction
* Resume-based AI personalization

## Technologies

* HTML5
* CSS3
* JavaScript
* Google Gemini API
* PDF.js
* Git & GitHub

## How It Works

User details are collected through a form and dynamically added to an AI prompt. Gemini processes the prompt and generates a professional cover letter. An uploaded resume can also be parsed and its text used for additional personalization.

## Security

The Gemini API key is stored in an environment variable:

```env
VITE_API_KEY=your_api_key_here
```

`.env` is added to `.gitignore` to prevent exposing the API key on GitHub.

## Setup

```bash
npm install
npm run dev
```

This project was developed as part of Sprint 4: AI Cover Letter Generator.
