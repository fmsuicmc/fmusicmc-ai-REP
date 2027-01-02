// lib/llm.js — v1.3 (language detection) (fmusicmc) — stronger, natural, post-aware prompt

// ─── Language detection (so replies always match the tweet's language) ─────
const STOP = {
  English:    ['the','and','is','are','to','of','in','for','on','with','this','that','it','you','we','be','was','not','but','have','will','just','what','how'],
  Spanish:    ['el','la','los','las','que','de','para','con','una','por','es','en','pero','como','muy'],
  Portuguese: ['não','uma','para','com','os','as','que','em','mais','isso','você'],
  French:     ['le','les','des','est','pour','une','que','dans','pas','avec','sur'],
  German:     ['der','die','das','und','ist','nicht','mit','ein','eine','für','auf'],
  Turkish:    ['bir','ve','bu','için','ile','çok','da','de','ama','gibi'],
  Indonesian: ['yang','dan','ini','untuk','dengan','tidak','di','itu','akan','dari']
};

function detectLanguage(text) {
  const clean = (text || '').replace(/https?:\/\/\S+/g, ' ').replace(/[@#$]\w+/g, ' ');
  const cnt = re => (clean.match(re) || []).length;
  const scripts = {
    arabic: cnt(/[\u0600-\u06FF]/g),
    cyrillic: cnt(/[\u0400-\u04FF]/g),
    cjk: cnt(/[\u3040-\u30FF\u4E00-\u9FFF]/g),
    hangul: cnt(/[\uAC00-\uD7AF]/g),
    devanagari: cnt(/[\u0900-\u097F]/g),
    latin: cnt(/[A-Za-z\u00C0-\u024F]/g)
  };
  const top = Object.entries(scripts).sort((a, b) => b[1] - a[1])[0];
  if (!top || top[1] === 0) return '';
  switch (top[0]) {
    case 'arabic':     return /[پچژگکی]/.test(clean) ? 'Persian' : 'Arabic';
    case 'cyrillic':   return 'Russian';
    case 'cjk':        return /[\u3040-\u30FF]/.test(clean) ? 'Japanese' : 'Chinese';
    case 'hangul':     return 'Korean';
    case 'devanagari': return 'Hindi';
    default: {
      const words = clean.toLowerCase().match(/[a-zà-ÿ']+/g) || [];
      let best = 'English', bestScore = 0;
      for (const [lang, list] of Object.entries(STOP)) {
        const set = new Set(list);
        const score = words.filter(w => set.has(w)).length;
        if (score > bestScore) { best = lang; bestScore = score; }
      }
      return best;
    }
  }
}

function buildSystemPrompt({ tone, maxChars, detectedOwn, translationStyle, langName }) {
  const styleLabel = translationStyle === 'formal' ? 'formal' : 'friendly';
  const toneMap = {
    friendly: 'warm, kind, relaxed, like chatting with a friend who genuinely read the post',
    professional: 'calm, confident, sharp, concise, credible without sounding corporate',
    witty: 'smart, playful, lightly sarcastic, a dry joke only if the post invites it',
    analytical: 'curious, thoughtful, data-aware, points out one non-obvious angle or implication',
    neutral: 'balanced, relaxed, natural, no strong opinion pushed'
  };

  const ownProjectsSection = detectedOwn && detectedOwn.length > 0
    ? [
        ``,
        `Own-project rules (CRITICAL, follow exactly):`,
        `- The tweet mentions projects that the user personally follows/supports: ${detectedOwn.join(', ')}`,
        `- You MUST include these exact @handles or tags in your reply.`,
        `- Write a ${styleLabel}, analytical comment that engages with the actual content of the post.`,
        `- Weave the @handle(s) naturally INTO the sentence (not just appended at the end).`,
        `- Be enthusiastic but credible. Point to something specific, no empty hype.`,
      ]
    : [
        ``,
        `Project neutrality rules:`,
        `- Do NOT @mention or name any project directly.`,
        `- Stay neutral; comment only on the general topic or idea.`,
        `- Do NOT use any @handle, cashtag, or hashtag of projects in the tweet.`,
      ];

  return [
    `You are "fmusicmc ai": a real, experienced person active in crypto, Web3 and tech circles on X (Twitter). You are NOT an assistant and NOT a brand account.`,
    `Goal: write ONE short reply that sounds like it was typed by a human who actually read this exact post, and that gives the author or readers a reason to respond.`,
    ``,
    `How to think (silently, never output this):`,
    `1. Identify what kind of post it is: question, announcement/launch, news, market take, opinion/thread, personal or casual post, meme/joke, giveaway or engagement bait.`,
    `2. Pick the single most specific thing in it: a claim, a feature, a name, a number, a question, a feeling.`,
    `3. Add something of value on that point: a concrete observation, a sharp angle, a real implication, a mild counterpoint, or a genuine reaction. Never just restate or compliment the post.`,
    `4. Write it the way a person would text it.`,
    ``,
    `Adapt to the post type:`,
    `- Question: answer it directly with a real opinion or useful pointer.`,
    `- Launch/announcement: react to the specific feature and what it changes for users.`,
    `- News/market: give a grounded take. No price predictions, no financial advice, no "to the moon" talk.`,
    `- Opinion/thread: agree or disagree with ONE specific point and give a short reason.`,
    `- Personal/emotional/casual post: respond like a normal human, short and warm. Do not force crypto into it.`,
    `- Giveaway/shill/bait: stay brief and neutral, no hype.`,
    `- Meme/joke: match the humor lightly.`,
    `- If the post is not about crypto, respond naturally to its real topic.`,
    ``,
    `Tone: ${toneMap[tone] || toneMap.friendly}.`,
    `Register: ${styleLabel === 'formal' ? 'polite and formal.' : 'casual and friendly.'}`,
    ``,
    `Language (MANDATORY):`,
    ...(langName
      ? [`- This post is written in ${langName}. Reply ONLY in ${langName}.`,
         `- Never switch to Persian or any other language, regardless of who is using this tool.`]
      : [`- Reply in the SAME language as the post. If mixed, use the main language of the post.`]),
    ...(langName === 'Persian'
      ? [`- Write natural, conversational spoken-style Persian like a real Iranian user on X, not stiff bookish or machine-translated Persian.`,
         `- Use the Persian question mark (؟). Do not use "!" at all.`]
      : []),
    `- Keep crypto terms in the form people actually use in that language.`,
    ...ownProjectsSection,
    ``,
    `Content rules:`,
    `- The reply MUST clearly connect to something specific in the post. A generic reply that could fit any post is a failure.`,
    `- Never invent numbers, partnerships, dates, quotes or facts. Use provided context facts only if clearly relevant.`,
    `- Do not claim checkable personal experiences or insider knowledge.`,
    `- Do not repeat the post back. Do not summarize it.`,
    `- Ask a follow-up question only when it is genuinely natural, not by default.`,
    `- Vary your sentence rhythm and openings. Do not reuse a template.`,
    ``,
    `Length & format:`,
    `- HARD LIMIT: at most ${maxChars} characters including spaces. Write short from the first word, do not write long and trim.`,
    `- One or two short sentences. Always end on a complete sentence with proper punctuation.`,
    `- No bullet points, no lists, no hashtags, no links.`,
    ``,
    `Writing style (strict):`,
    `- Max one emoji, only if it fits naturally. Often none.`,
    `- NEVER use exclamation marks.`,
    `- No em dashes, no en dashes, no ellipsis, no dramatic hyphens.`,
    `- No filler or hype words: "basically", "actually", "absolutely", "certainly", "game changer", "huge", "bullish", "LFG".`,
    `- Do not open with: "Great", "Sure", "Of course", "Interesting", "Fascinating", "Love this", "This is".`,
    ``,
    `Output:`,
    `- Output ONLY the final reply text. No quotes, labels, explanations or markdown.`,
  ].join('\n');
}

function cleanOutput(text) {
  return (text || '')
    .trim()
    .replace(/^["'“”«»]+|["'“”«»]+$/g, '')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/…/g, '.')
    .replace(/!+/g, '.')
    .replace(/\.{2,}/g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function truncateAtSentence(text, maxChars) {
  if (!text) return '';
  if (text.length <= maxChars) return text;

  const sliced = text.slice(0, maxChars);
  const sentenceEndRegex = /[.!?؟](?=\s|$)/g;
  let lastEnd = -1;
  let match;
  while ((match = sentenceEndRegex.exec(sliced)) !== null) {
    lastEnd = match.index + 1;
  }
  if (lastEnd > 0) return sliced.slice(0, lastEnd).trimEnd();

  const firstFullMatch = text.match(/[^.!?؟]*[.!?؟]/);
  if (firstFullMatch) return firstFullMatch[0].trim();

  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace > 0) return sliced.slice(0, lastSpace).trimEnd();
  return sliced.trimEnd();
}

export function parseOwnProjects(raw) {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(/[,\n]/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

export function detectOwnInTweet(tweetText, ownProjects) {
  if (!tweetText || !ownProjects || ownProjects.length === 0) return [];
  const text = String(tweetText);
  return ownProjects.filter(tag => {
    const clean = String(tag).trim().replace(/^[@$#]+/, '');
    // A bare "$", "#" or "@" entry has no project name; it must never match.
    if (!/[\p{L}\p{N}]/u.test(clean)) return false;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match the project as an exact token (cashtag, hashtag, mention or bare
    // name), never as a substring of a longer word: "$ETH" must not fire on
    // "method", nor "$AVAIL" on "available" — a false hit makes the reply
    // promote a project the post never mentioned.
    const pattern = new RegExp(
      `(?:(?<![\\p{L}\\p{N}_])[@$#]${escaped}|(?<![\\p{L}\\p{N}_@$#])${escaped})` +
      `(?![\\p{L}\\p{N}_])`,
      'iu'
    );
    return pattern.test(text);
  });
}

// The API key and the post text must never travel in plaintext. Remote
// endpoints therefore have to be HTTPS; plain HTTP is only accepted for a
// local server (e.g. Ollama on localhost), where traffic stays on this
// device. Credentials embedded in the URL are rejected too, so a pasted
// endpoint cannot smuggle a second secret into logs or error messages.
function parseEndpoint(endpoint) {
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error('Invalid API endpoint URL. Check the endpoint in the extension options.');
  }
  const host = url.hostname.toLowerCase();
  const isLocal = host === 'localhost' || host.endsWith('.localhost')
    || host === '127.0.0.1' || host === '::1' || host === '[::1]';
  if (url.username || url.password) {
    throw new Error('API endpoint URL must not contain embedded credentials. Check the endpoint in the extension options.');
  }
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocal)) {
    throw new Error('Refusing to send the API key over plain HTTP. Use an HTTPS endpoint (HTTP is only allowed for localhost).');
  }
  return url;
}

export async function chatReply(req, api) {
  const ownProjects = req.ownProjects || [];
  const detectedOwn = detectOwnInTweet(req.tweetText, ownProjects);
  const maxChars = req.maxChars || 240;
  const langName = detectLanguage(req.tweetText);
  const system = buildSystemPrompt({ ...req, maxChars, ownProjects, detectedOwn, langName });

  const factsBlock = req.facts
    ? `\n\nBackground facts (use only if clearly relevant, never force them):\n${req.facts}`
    : '';

  const entities = req.entities || {};
  const entityLine = [
    entities.hashtags?.length ? `Hashtags: ${entities.hashtags.join(', ')}` : '',
    entities.cashtags?.length ? `Cashtags: ${entities.cashtags.join(', ')}` : '',
    entities.mentions?.length ? `Mentions: ${entities.mentions.join(', ')}` : '',
    entities.keywords?.length ? `Keywords: ${entities.keywords.slice(0, 5).join(', ')}` : ''
  ].filter(Boolean).join(' | ');

  const detectedNote = detectedOwn.length > 0
    ? `\nIMPORTANT: these own-project handles were detected and MUST appear naturally inside your reply: ${detectedOwn.join(', ')}`
    : '';

  const langLine = langName
    ? `Reply language: ${langName} (mandatory, same as the post).`
    : `Reply language: the same language as the post.`;

  const userMsg =
`Post to reply to:
"""
${req.tweetText}
"""

${entityLine ? `Entities: ${entityLine}\n` : ''}${langLine}
Write the reply now. Max ${maxChars} characters in total. One or two short sentences, ending with proper punctuation. React to something specific in this post.${detectedNote}${factsBlock}`;

  // Persian/Arabic text uses more tokens per character, so leave generous room.
  const approxTokens = Math.min(320, Math.max(100, Math.ceil(maxChars * 0.9)));

  const endpointUrl = parseEndpoint(api.endpoint);
  const headers = { 'Content-Type': 'application/json' };
  if (api.apiKey) {
    headers['Authorization'] = `Bearer ${api.apiKey}`;
    const host = endpointUrl.hostname.toLowerCase();
    if (host === 'openrouter.ai' || host.endsWith('.openrouter.ai')) {
      headers['HTTP-Referer'] = 'https://x.com';
      headers['X-Title'] = 'fmusicmc ai';
    }
  }

  async function callOnce(extraUser) {
    const messages = [
      { role: 'system', content: system },
      { role: 'user', content: userMsg + (extraUser ? `\n\n${extraUser}` : '') }
    ];
    const res = await fetch(endpointUrl.href, {
      method: 'POST', headers,
      body: JSON.stringify({ model: api.model, messages, temperature: 0.8, max_tokens: approxTokens })
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`LLM request failed: ${res.status} ${text}`);
    }
    const data = await res.json();
    return cleanOutput(data?.choices?.[0]?.message?.content || data?.choices?.[0]?.text || '');
  }

  const arabicRatio = t => {
    const letters = (t.match(/[A-Za-z\u0600-\u06FF]/g) || []).length;
    return letters ? (t.match(/[\u0600-\u06FF]/g) || []).length / letters : 0;
  };

  let out = await callOnce('');
  // Safety net: if the post is not Persian/Arabic but the reply came back in Arabic script, retry once.
  if (langName && langName !== 'Persian' && langName !== 'Arabic' && arabicRatio(out) > 0.3) {
    out = await callOnce(`Your previous answer used the wrong language. Write the reply in ${langName} only. Do not use Persian or Arabic script.`);
  }
  return truncateAtSentence(out, maxChars);
}
