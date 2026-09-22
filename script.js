// ---------------------------------------------------------------------------
// Draft & Dispatch — Cover Letter Generator
// Phase 1: hardcoded template simulation
// Phase 2: real Gemini API call, key handled via config.js (gitignored)
// Phase 3: PDF resume upload + text extraction, appended to the AI prompt
// ---------------------------------------------------------------------------

// pdf.js worker setup (needed for the library to parse PDFs off the main thread)
if (window["pdfjsLib"]) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

const form = document.getElementById("letterForm");
const generateBtn = document.getElementById("generateBtn");
const statusMessage = document.getElementById("statusMessage");
const emptyState = document.getElementById("emptyState");
const letterOutput = document.getElementById("letterOutput");
const letterBody = document.getElementById("letterBody");
const letterDate = document.getElementById("letterDate");
const copyBtn = document.getElementById("copyBtn");

const resumeUpload = document.getElementById("resumeUpload");
const resumeStatus = document.getElementById("resumeStatus");

const apiKeyField = document.getElementById("apiKeyField");
const apiKeyInput = document.getElementById("apiKey");

const modeButtons = document.querySelectorAll(".mode-btn");
let currentMode = "simulate"; // "simulate" | "ai"
let extractedResumeText = "";

// ---------------------------------------------------------------------------
// Mode toggle
// ---------------------------------------------------------------------------
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentMode = btn.dataset.mode;
    apiKeyField.hidden = currentMode !== "ai";
  });
});

// Restore a previously saved key from this browser only (never from a file you'd commit)
const savedKey = localStorage.getItem("dd_gemini_key");
if (savedKey) apiKeyInput.value = savedKey;
apiKeyInput.addEventListener("input", () => {
  localStorage.setItem("dd_gemini_key", apiKeyInput.value);
});

// ---------------------------------------------------------------------------
// Phase 3: résumé upload -> extract text with pdf.js
// ---------------------------------------------------------------------------
resumeUpload.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  resumeStatus.textContent = "Reading résumé…";
  try {
    extractedResumeText = await extractPdfText(file);
    resumeStatus.textContent = `Loaded "${file.name}" (${extractedResumeText.length} characters extracted).`;
  } catch (err) {
    console.error(err);
    extractedResumeText = "";
    resumeStatus.textContent = "Couldn't read that PDF. Try a different file.";
  }
});

async function extractPdfText(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = "";
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(" ");
    fullText += pageText + "\n";
  }
  return fullText.trim();
}

// ---------------------------------------------------------------------------
// Form submit
// ---------------------------------------------------------------------------
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    name: document.getElementById("candidateName").value.trim(),
    role: document.getElementById("jobRole").value.trim(),
    company: document.getElementById("targetCompany").value.trim(),
    skills: document.getElementById("keySkills").value.trim(),
    jobDescription: document.getElementById("jobDescription").value.trim(),
    resumeText: extractedResumeText,
  };

  if (!payload.name || !payload.role || !payload.company || !payload.skills) {
    showStatus("error", "Please fill in name, role, company, and skills.");
    return;
  }

  setLoading(true);

  try {
    let letterText;
    if (currentMode === "simulate") {
      letterText = buildSimulatedLetter(payload);
      showStatus("success", "Generated from the local template (Phase 1).");
    } else {
      showStatus("info", "Generating…");
      letterText = await generateWithGemini(payload);
      showStatus("success", "Generated with Gemini (Phase 2/3).");
    }
    renderLetter(letterText);
  } catch (err) {
    console.error(err);
    showStatus("error", err.message || "Something went wrong while generating the letter.");
  } finally {
    setLoading(false);
  }
});

// ---------------------------------------------------------------------------
// Phase 1: data simulation — hardcoded template, no API call
// ---------------------------------------------------------------------------
function buildSimulatedLetter({ name, role, company, skills }) {
  const skillList = skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ");

  return [
    `Dear Hiring Manager at ${company},`,
    `My name is ${name}, and I am writing to express my interest in the ${role} position at ${company}. I believe my background makes me a strong fit for this role.`,
    `Throughout my experience, I have developed skills in ${skillList}. I am confident these abilities would allow me to contribute effectively to your team from day one.`,
    `I would welcome the opportunity to discuss how my background aligns with your team's needs. Thank you for considering my application.`,
    `Sincerely,\n${name}`,
  ].join("\n\n");
}

// ---------------------------------------------------------------------------
// Phase 2 + 3: real LLM call via Gemini, with résumé context if available
// ---------------------------------------------------------------------------
async function generateWithGemini({ name, role, company, skills, jobDescription, resumeText }) {
  const apiKey =
    apiKeyInput.value.trim() ||
    (window.CONFIG && window.CONFIG.GEMINI_API_KEY) ||
    "";

  if (!apiKey) {
    throw new Error("Add a Gemini API key (field above, or config.js) to use AI mode.");
  }

  const promptParts = [
    `Write a professional, concise cover letter (3-4 short paragraphs) for the following candidate.`,
    `Candidate name: ${name}`,
    `Job role: ${role}`,
    `Target company: ${company}`,
    `Key skills: ${skills}`,
  ];
  if (jobDescription) {
    promptParts.push(`Job description to tailor the letter to:\n${jobDescription}`);
  }
  if (resumeText) {
    promptParts.push(`Relevant résumé content to personalize the letter with:\n${resumeText.slice(0, 4000)}`);
  }
  promptParts.push(
    `Return only the letter body in plain paragraphs (no markdown headers, no bullet points, no signature boilerplate beyond "Sincerely, ${name}").`
  );

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptParts.join("\n\n") }] }],
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errBody.slice(0, 200)}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned an empty response.");
  return text.trim();
}

// ---------------------------------------------------------------------------
// Rendering helpers
// ---------------------------------------------------------------------------
function renderLetter(rawText) {
  // Turn returned markdown-ish text into clean <p> paragraphs (Phase 3 requirement)
  const paragraphs = rawText
    .split(/\n{2,}/)
    .map((p) => p.replace(/[*_#>-]/g, "").trim())
    .filter(Boolean);

  letterBody.innerHTML = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
  letterDate.textContent = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  emptyState.hidden = true;
  letterOutput.hidden = false;
  copyBtn.hidden = false;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function showStatus(type, message) {
  statusMessage.hidden = false;
  statusMessage.className = `status ${type}`;
  statusMessage.textContent = message;
}

function setLoading(isLoading) {
  generateBtn.disabled = isLoading;
  generateBtn.textContent = isLoading ? "Generating…" : "Generate cover letter";
}

copyBtn.addEventListener("click", async () => {
  const text = Array.from(letterBody.querySelectorAll("p"))
    .map((p) => p.textContent)
    .join("\n\n");
  await navigator.clipboard.writeText(text);
  copyBtn.textContent = "Copied!";
  copyBtn.classList.add("copied");
  setTimeout(() => {
    copyBtn.textContent = "Copy to clipboard";
    copyBtn.classList.remove("copied");
  }, 1800);
});