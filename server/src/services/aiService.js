import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';
import {
  CATEGORY_DEPARTMENT_MAP,
  COMPLAINT_CATEGORIES,
  PRIORITIES,
} from '../constants/domain.js';

let genAI = null;

function getClient() {
  if (!env.geminiApiKey) return null;
  if (!genAI) {
    genAI = new GoogleGenerativeAI(env.geminiApiKey);
  }
  return genAI;
}

async function callGeminiText(promptText) {
  const client = getClient();
  if (!client) return null;

  try {
    const model = client.getGenerativeModel({ model: env.geminiModel });
    const result = await model.generateContent(promptText);
    return result.response.text();
  } catch (sdkErr) {
    // Fallback to direct v1beta REST call (supports newer AQ.* keys and custom headers)
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.geminiApiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
        }),
      }
    );
    if (!res.ok) {
      throw new Error(`Gemini REST ${res.status}: ${sdkErr.message}`);
    }
    const json = await res.json();
    return json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }
}

/**
 * Strips common PII patterns (emails, phone numbers, roll numbers) before sending text to external AI.
 */
export function redactPII(text = '') {
  return String(text)
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]')
    .replace(/(\+?\d[\d\s-]{7,}\d)/g, '[REDACTED_PHONE]');
}

function heuristicCategorize(text = '') {
  const lower = text.toLowerCase();
  const rules = [
    { keywords: ['wifi', 'wi-fi', 'internet', 'network', 'lan', 'slow net', 'router'], category: 'Internet / Wi-Fi', priority: 'High' },
    { keywords: ['water', 'cooler', 'drinking', 'tap', 'paani', 'pani'], category: 'Drinking Water', priority: 'High' },
    { keywords: ['washroom', 'toilet', 'bathroom', 'sanitation', 'dirty', 'smell', 'safai'], category: 'Washroom / Sanitation', priority: 'High' },
    { keywords: ['electricity', 'power', 'light', 'fan', 'ac', 'bijli', 'switch', 'socket', 'short circuit'], category: 'Electricity Problems', priority: 'High' },
    { keywords: ['ragging', 'harass', 'bully', 'threat', 'abuse', 'molest'], category: 'Ragging / Harassment', priority: 'Critical' },
    { keywords: ['security', 'guard', 'cctv', 'theft', 'stolen', 'gate', 'intruder'], category: 'Security Issues', priority: 'High' },
    { keywords: ['hostel', 'roommate', 'warden', 'dorm', 'bed', 'almirah'], category: 'Hostel Problems', priority: 'Medium' },
    { keywords: ['mess', 'food', 'khana', 'canteen', 'hygiene', 'breakfast', 'lunch', 'dinner'], category: 'Mess / Food Quality', priority: 'Medium' },
    { keywords: ['bus', 'transport', 'route', 'driver', 'shuttle', 'timing'], category: 'Transport / Bus Problems', priority: 'Medium' },
    { keywords: ['library', 'book', 'journal', 'reading room', 'issue book'], category: 'Library Problems', priority: 'Low' },
    { keywords: ['lab', 'computer', 'projector', 'equipment', 'microscope', 'pc'], category: 'Laboratory Problems', priority: 'Medium' },
    { keywords: ['classroom', 'bench', 'board', 'desk', 'chair', 'chalk', 'smartboard'], category: 'Classroom Problems', priority: 'Medium' },
    { keywords: ['faculty', 'professor', 'teacher', 'lecture', 'attendance'], category: 'Faculty-Related Issues', priority: 'Medium' },
    { keywords: ['exam', 'marks', 'grade', 'syllabus', 'timetable', 'result', 'academic'], category: 'Academic Issues', priority: 'Medium' },
    { keywords: ['wall', 'roof', 'leak', 'crack', 'stair', 'building', 'road'], category: 'Infrastructure Problems', priority: 'High' },
    { keywords: ['repair', 'broken', 'maintenance', 'fix'], category: 'Maintenance Requests', priority: 'Medium' },
  ];

  for (const rule of rules) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return {
        category: rule.category,
        departmentName: CATEGORY_DEPARTMENT_MAP[rule.category] || 'Student Welfare Office',
        priority: rule.priority,
      };
    }
  }

  return {
    category: 'Other Issues',
    departmentName: CATEGORY_DEPARTMENT_MAP['Other Issues'],
    priority: 'Medium',
  };
}

function heuristicRewrite(text = '', language = 'en') {
  const clean = redactPII(text).trim().replace(/\s+/g, ' ');
  if (!clean) return { title: '', description: '' };
  const firstSentence = clean.split(/[.!?।\n]/)[0].trim();
  const title = firstSentence.length > 72 ? `${firstSentence.slice(0, 69)}...` : firstSentence;
  const description =
    language === 'hi'
      ? `समस्या का विवरण: ${clean}\n\nअनुरोध: कृपया संबंधित विभाग से शीघ्र जांच कर उचित समाधान करने की कृपा करें।`
      : `Issue Summary: ${clean}\n\nImpact & Request: This issue is affecting daily campus activities at the reported location. Kindly inspect and resolve it at the earliest.`;
  return { title, description };
}

export async function runComplaintAssistant({ prompt, language = 'en', consent = false }) {
  if (!consent) {
    const err = new Error('User consent is required before using the AI Complaint Assistant.');
    err.statusCode = 400;
    throw err;
  }

  const sanitizedPrompt = redactPII(prompt);
  const client = getClient();

  if (!client) {
    const guess = heuristicCategorize(sanitizedPrompt);
    const draft = heuristicRewrite(sanitizedPrompt, language);
    return {
      isLiveAI: false,
      mode: 'fallback',
      notice:
        'GEMINI_API_KEY is not configured. Using local smart categorization & drafting fallback.',
      suggestedTitle: draft.title,
      improvedDescription: draft.description,
      suggestedCategory: guess.category,
      suggestedDepartment: guess.departmentName,
      suggestedPriority: guess.priority,
      guidance:
        language === 'hi'
          ? 'कृपया बिल्डिंग, फ्लोर/रूम नंबर और फोटो संलग्न करें ताकि स्टाफ समस्या को तेजी से हल कर सके। यदि यह रैगिंग या सुरक्षा से जुड़ा है तो गोपनीय (Anonymous) विकल्प चुनें।'
          : 'Include exact Building, Floor/Room number, and a clear photo if possible. If this involves harassment or safety, enable the Anonymous toggle and review CampusCare Emergency Contacts if urgent.',
    };
  }

  try {
    const systemInstruction = `You are CampusCare AI Complaint Assistant for a college campus system.
Categories allowed (pick exact string): ${COMPLAINT_CATEGORIES.join(', ')}.
Priorities allowed: ${PRIORITIES.join(', ')}.
Rules:
1. Never invent facts or auto-reject a complaint.
2. Preserve the student's original meaning when improving the description.
3. Reply in JSON only with keys: suggestedTitle, improvedDescription, suggestedCategory, suggestedDepartment, suggestedPriority, guidance.
4. Respond in ${language === 'hi' ? 'Hindi (Devanagari or clear bilingual Hindi)' : 'English'}.`;

    const raw = await callGeminiText(
      `${systemInstruction}\n\nStudent input (PII redacted):\n${sanitizedPrompt}`
    );
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      const validCat = COMPLAINT_CATEGORIES.includes(parsed.suggestedCategory)
        ? parsed.suggestedCategory
        : heuristicCategorize(sanitizedPrompt).category;
      const validPriority = PRIORITIES.includes(parsed.suggestedPriority)
        ? parsed.suggestedPriority
        : 'Medium';
      return {
        isLiveAI: true,
        mode: 'gemini',
        suggestedTitle: parsed.suggestedTitle || heuristicRewrite(sanitizedPrompt, language).title,
        improvedDescription:
          parsed.improvedDescription || heuristicRewrite(sanitizedPrompt, language).description,
        suggestedCategory: validCat,
        suggestedDepartment:
          parsed.suggestedDepartment || CATEGORY_DEPARTMENT_MAP[validCat] || 'Student Welfare Office',
        suggestedPriority: validPriority,
        guidance: parsed.guidance || '',
      };
    }
  } catch (err) {
    console.warn('[AI] Gemini API call failed, using fallback:', err.message);
  }

  const guess = heuristicCategorize(sanitizedPrompt);
  const draft = heuristicRewrite(sanitizedPrompt, language);
  return {
    isLiveAI: false,
    mode: 'fallback',
    notice: 'Gemini API request failed or returned non-JSON. Returned local assistant fallback.',
    suggestedTitle: draft.title,
    improvedDescription: draft.description,
    suggestedCategory: guess.category,
    suggestedDepartment: guess.departmentName,
    suggestedPriority: guess.priority,
    guidance: 'Please review the suggested category and description before submitting.',
  };
}

export async function categorizeComplaintAI({ text }) {
  const clean = redactPII(text);
  const client = getClient();
  if (!client) {
    return { isLiveAI: false, ...heuristicCategorize(clean) };
  }
  try {
    const rawText = await callGeminiText(
      `Categorize this campus complaint into one of [${COMPLAINT_CATEGORIES.join(', ')}] and priority [${PRIORITIES.join(', ')}]. Return JSON {"category": "...", "priority": "..."}.\n\nText: ${clean}`
    );
    const match = rawText.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      const category = COMPLAINT_CATEGORIES.includes(parsed.category)
        ? parsed.category
        : heuristicCategorize(clean).category;
      const priority = PRIORITIES.includes(parsed.priority) ? parsed.priority : 'Medium';
      return {
        isLiveAI: true,
        category,
        departmentName: CATEGORY_DEPARTMENT_MAP[category] || 'Student Welfare Office',
        priority,
      };
    }
  } catch (err) {
    console.warn('[AI] Categorize fallback:', err.message);
  }
  return { isLiveAI: false, ...heuristicCategorize(clean) };
}

export async function summarizeComplaintAI({ title, description, category, building }) {
  const cleanText = redactPII(`${title}. ${description}. Location: ${building || 'Campus'}.`);
  const client = getClient();
  if (!client) {
    const shortDesc = cleanText.length > 180 ? `${cleanText.slice(0, 177)}...` : cleanText;
    return {
      isLiveAI: false,
      summary: `[${category}] ${shortDesc}`,
    };
  }
  try {
    const summaryText = await callGeminiText(
      `Summarize this campus complaint in 2 concise sentences for department maintenance/admin staff without adding unverified facts:\n\n${cleanText}`
    );
    return {
      isLiveAI: true,
      summary: summaryText.trim(),
    };
  } catch (err) {
    console.warn('[AI] Summarize fallback:', err.message);
    return {
      isLiveAI: false,
      summary: `[${category}] ${cleanText.slice(0, 180)}`,
    };
  }
}
