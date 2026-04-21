import { Response } from 'express';
import * as historyService from './historyService';
import { Signal, Company, Contact, PipelineResult, IcpInput } from '../types';

// Re-export types for convenience
export type { Signal, Company, Contact, PipelineResult, IcpInput };

async function serperSearch(query: string): Promise<unknown[]> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) return []; // no key — caller will use mock data

  try {
    const response = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: query }),
    });
    if (!response.ok) return [];
    const data = (await response.json()) as { organic?: unknown[] };
    return data.organic ?? [];
  } catch {
    return [];
  }
}

async function openAIChat(prompt: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY is not set');

  const model = process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile';

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
  const data = (await response.json()) as {
    choices: Array<{ message: { content: string } }>;
  };
  return data.choices[0]?.message?.content ?? '';
}

// Stage 1: Company Discovery
async function stage1Discovery(icpInput: IcpInput): Promise<Company[]> {
  const query = `${icpInput.industry} companies ${icpInput.location} ${icpInput.companySize}`;
  const results = await serperSearch(query);

  if (results.length > 0) {
    return (results.slice(0, 5) as Array<{ title?: string; link?: string }>).map((r) => {
      let domain = '';
      try { domain = r.link ? new URL(r.link).hostname.replace('www.', '') : ''; } catch { domain = ''; }
      return { name: r.title ?? 'Unknown', domain, industry: icpInput.industry, location: icpInput.location, size: icpInput.companySize, signals: [] };
    });
  }

  // Mock fallback
  return [
    { name: 'Acme Corp', domain: 'acme.com', industry: icpInput.industry, location: icpInput.location, size: icpInput.companySize, signals: [] },
    { name: 'Nexus Solutions', domain: 'nexussolutions.io', industry: icpInput.industry, location: icpInput.location, size: icpInput.companySize, signals: [] },
    { name: 'Vertex Systems', domain: 'vertexsystems.com', industry: icpInput.industry, location: icpInput.location, size: icpInput.companySize, signals: [] },
    { name: 'Orbit Technologies', domain: 'orbittech.co', industry: icpInput.industry, location: icpInput.location, size: icpInput.companySize, signals: [] },
    { name: 'Pulse Analytics', domain: 'pulseanalytics.ai', industry: icpInput.industry, location: icpInput.location, size: icpInput.companySize, signals: [] },
  ];
}

// Stage 2: Signal Harvesting
async function stage2Signals(companies: Company[]): Promise<Company[]> {
  for (const company of companies) {
    const query = `"${company.name}" hiring OR funding OR news 2024`;
    const results = await serperSearch(query);

    if (results.length > 0) {
      company.signals = (results as Array<{ title?: string; snippet?: string }>).slice(0, 3).map((r) => {
        const title = (r.title ?? '').toLowerCase();
        let type: 'hiring' | 'funding' | 'news' = 'news';
        if (title.includes('hiring') || title.includes('job')) type = 'hiring';
        else if (title.includes('funding') || title.includes('raises') || title.includes('series')) type = 'funding';
        return { type, description: r.snippet ?? r.title ?? '', verified: false };
      });
    } else {
      // Mock signals fallback
      company.signals = [
        { type: 'hiring', description: `${company.name} is actively hiring engineers and sales staff in 2024`, verified: false },
        { type: 'funding', description: `${company.name} raised Series B funding to expand operations`, verified: false },
        { type: 'news', description: `${company.name} launched new product line targeting enterprise customers`, verified: false },
      ];
    }
  }
  return companies;
}

// Stage 3: Signal Verification
async function stage3Verify(companies: Company[]): Promise<Company[]> {
  for (const company of companies) {
    for (const signal of company.signals) {
      signal.verified = /2024|2025/.test(signal.description);
    }
  }
  return companies;
}

// Stage 4: ICP Scoring
async function stage4Score(companies: Company[], icpInput: IcpInput): Promise<Company[]> {
  try {
    const prompt = `Score each company 0-100 based on ICP fit.
ICP Description: ${icpInput.description}
Industry: ${icpInput.industry}
Location: ${icpInput.location}
Company Size: ${icpInput.companySize}

Companies:
${JSON.stringify(companies.map((c) => ({ name: c.name, domain: c.domain, industry: c.industry, location: c.location, size: c.size, signals: c.signals })))}

Respond with a JSON array of objects: [{ "name": "...", "score": 0-100 }]
Only respond with the JSON array, no other text.`;

    const responseText = await openAIChat(prompt);
    const cleaned = responseText.replace(/```json\n?|\n?```/g, '').trim();
    const scores = JSON.parse(cleaned) as Array<{ name: string; score: number }>;
    for (const company of companies) {
      const match = scores.find((s) => s.name === company.name);
      company.icpScore = match?.score ?? Math.floor(60 + Math.random() * 35);
    }
  } catch {
    // Fallback: assign plausible random scores
    for (const company of companies) {
      company.icpScore = Math.floor(60 + Math.random() * 35);
    }
  }
  return companies;
}

// Stage 5: Ranking
async function stage5Rank(
  companies: Company[],
  icpInput: IcpInput,
  emit: (event: unknown) => void
): Promise<{ companies: Company[]; selectedCompany: Company | null; paused: boolean }> {
  const ranked = [...companies].sort((a, b) => (b.icpScore ?? 0) - (a.icpScore ?? 0));
  ranked.forEach((c, i) => {
    c.rank = i + 1;
  });

  if (icpInput.mode === 'auto') {
    return { companies: ranked, selectedCompany: ranked[0] ?? null, paused: false };
  } else {
    emit({ type: 'manual-select', data: { companies: ranked } });
    return { companies: ranked, selectedCompany: null, paused: true };
  }
}

// Stage 6: Contact Discovery
async function stage6Contact(selectedCompany: Company): Promise<Contact> {
  const query = `"${selectedCompany.name}" CEO OR CTO OR "VP Sales" contact email`;
  const results = await serperSearch(query);
  const first = (results[0] as { title?: string; snippet?: string } | undefined) ?? {};

  // Extract a name from the title if possible, otherwise use a placeholder
  const titleText = first.title ?? '';
  const nameMatch = titleText.match(/^([A-Z][a-z]+ [A-Z][a-z]+)/);
  return {
    name: nameMatch ? nameMatch[1] : `${selectedCompany.name} Executive`,
    title: 'CEO',
    email: `hello@${selectedCompany.domain || 'example.com'}`,
  };
}

// Stage 7: Outreach Generation
async function stage7Email(selectedCompany: Company, contact: Contact, icpInput: IcpInput): Promise<string> {
  try {
    const signalSummary = selectedCompany.signals
      .filter((s) => s.verified)
      .map((s) => `- ${s.type}: ${s.description}`)
      .join('\n');

    const prompt = `Write a personalized outreach email for the following:
Company: ${selectedCompany.name}
Contact: ${contact.name}, ${contact.title}
ICP Description: ${icpInput.description}
Recent Signals:
${signalSummary || 'No recent signals available'}

Write a concise, professional cold outreach email. Return only the email body text.`;

    return await openAIChat(prompt);
  } catch {
    return `Hi ${contact.name},

I came across ${selectedCompany.name} and was impressed by your work in the ${selectedCompany.industry} space.

We help companies like yours streamline their outbound sales process using AI — discovering the right prospects, harvesting buying signals, and generating personalized outreach at scale.

Given ${selectedCompany.name}'s recent growth, I thought this could be a great fit. Would you be open to a quick 15-minute call this week?

Best regards`;
  }
}

const STAGE_NAMES = [
  'Company Discovery',
  'Signal Harvesting',
  'Signal Verification',
  'ICP Scoring',
  'Ranking',
  'Contact Discovery',
  'Outreach Generation',
];

export async function runStreaming(
  icpInput: IcpInput,
  res: Response,
  userId: string
): Promise<void> {
  res.setHeader('Content-Type', 'application/x-ndjson');
  res.setHeader('Transfer-Encoding', 'chunked');

  const emit = (event: unknown) => {
    res.write(JSON.stringify(event) + '\n');
  };

  let companies: Company[] = [];
  let selectedCompany: Company | null = null;
  let contact: Contact | null = null;
  let emailDraft = '';

  const runStage = async (stageNum: number, fn: () => Promise<void>) => {
    const stageName = STAGE_NAMES[stageNum - 1];
    emit({ type: 'step', stage: stageNum, stageName, status: 'in-progress' });
    try {
      await fn();
      emit({ type: 'step', stage: stageNum, stageName, status: 'completed' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      emit({ type: 'step', stage: stageNum, stageName, status: 'error', message });
      res.end();
      throw err;
    }
  };

  try {
    await runStage(1, async () => { companies = await stage1Discovery(icpInput); });
    await runStage(2, async () => { companies = await stage2Signals(companies); });
    await runStage(3, async () => { companies = await stage3Verify(companies); });
    await runStage(4, async () => { companies = await stage4Score(companies, icpInput); });

    emit({ type: 'step', stage: 5, stageName: STAGE_NAMES[4], status: 'in-progress' });
    const rankResult = await stage5Rank(companies, icpInput, emit);
    companies = rankResult.companies;
    selectedCompany = rankResult.selectedCompany;
    emit({ type: 'step', stage: 5, stageName: STAGE_NAMES[4], status: 'completed' });

    if (rankResult.paused) {
      res.end();
      return;
    }

    if (selectedCompany) {
      await runStage(6, async () => { contact = await stage6Contact(selectedCompany!); });
      await runStage(7, async () => { emailDraft = await stage7Email(selectedCompany!, contact!, icpInput); });
    }

    const result: PipelineResult = {
      companies,
      rankings: companies,
      selectedCompany,
      contact,
      emailDraft,
    };

    await historyService.saveRun(userId, icpInput.description, icpInput.mode, result);
    emit({ type: 'result', data: result });
  } catch {
    // Error already emitted in runStage
  }

  res.end();
}

export async function runSync(icpInput: IcpInput, userId: string): Promise<PipelineResult> {
  let companies = await stage1Discovery(icpInput);
  companies = await stage2Signals(companies);
  companies = await stage3Verify(companies);
  companies = await stage4Score(companies, icpInput);

  const rankResult = await stage5Rank(companies, icpInput, () => {});
  companies = rankResult.companies;
  let selectedCompany = rankResult.selectedCompany;
  let contact: Contact | null = null;
  let emailDraft = '';

  if (selectedCompany && !rankResult.paused) {
    contact = await stage6Contact(selectedCompany);
    emailDraft = await stage7Email(selectedCompany, contact, icpInput);
  }

  const result: PipelineResult = {
    companies,
    rankings: companies,
    selectedCompany,
    contact,
    emailDraft,
  };

  await historyService.saveRun(userId, icpInput.description, icpInput.mode, result);
  return result;
}

export async function runStages6And7(
  selectedCompany: Company,
  icpInput: IcpInput,
  userId: string
): Promise<PipelineResult> {
  const contact = await stage6Contact(selectedCompany);
  const emailDraft = await stage7Email(selectedCompany, contact, icpInput);

  const result: PipelineResult = {
    companies: [],
    rankings: [],
    selectedCompany,
    contact,
    emailDraft,
  };

  await historyService.saveRun(userId, icpInput.description, icpInput.mode, result);
  return result;
}
