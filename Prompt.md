# AI Cover Letter Generator — Prompts

## Phase 1: Template Prompt

The application collects Candidate Name, Job Role, Target Company, and Key Skills.

```text
Dear Hiring Manager at ${company},

I am ${name}, and I am excited to apply for the ${role} position at ${company}. My key skills include ${skills}. I believe my skills and enthusiasm would allow me to contribute effectively to your team.

Sincerely,
${name}
```

## Phase 2: Gemini AI Prompt

```text
Create a professional and personalized cover letter using the following information:

Candidate Name: ${name}
Job Role: ${role}
Company: ${company}
Key Skills: ${skills}
Job Description: ${jobDescription}

Write a concise, professional cover letter. Highlight relevant skills and align the content with the job description. Do not invent qualifications or experience. Return only the final cover letter.
```

## Phase 3: Resume Prompt

Resume text extracted from the uploaded PDF is added to the AI prompt to improve personalization.

```text
Use the candidate information, job description, and resume text to create a professional cover letter. Highlight relevant skills, projects, education, and experience. Do not invent information. Return only the final cover letter.
```

## Security

The Gemini API key is stored in `.env` and excluded from GitHub using `.gitignore`.
