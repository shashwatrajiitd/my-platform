import { archive, bio, education, email, honors, interests, projects, roles } from './content'

type Topic = {
  title: string
  section: string
  text: string
  examples: string[]
  more?: string
  stack?: string
}

export const topics: Topic[] = [
  {
    title: 'About Shashwat',
    section: 'about',
    text: bio,
    more: education,
    examples: [
      'who is Shashwat Raj',
      'tell me about yourself',
      'hi hello hey',
      'background bio introduction',
      'what does he do',
      'where is he based',
      'location city live India New Delhi',
      'AI engineer',
      'summary',
    ],
  },
  {
    title: 'Experience',
    section: 'experience',
    text: 'Shashwat joined Turgon AI in July 2026 after building the creative platform at Purplle. He previously interned at Samsung R&D and researched ranking models at the Max Planck Institute.',
    examples: [
      'work experience',
      'career history',
      'past roles',
      'companies worked',
      'previous jobs',
      'professional journey',
      'internships',
      'how many years of experience',
    ],
  },
  {
    title: 'Selected work',
    section: 'work',
    text: 'Shashwat built an agent that makes narrated math videos and a service that streams grounded answers and code output. He’s now turning data migration patterns into reusable MCP tools.',
    more: archive.map((row) => row[0]).join(' · '),
    examples: [
      'projects',
      'show projects',
      'personal projects',
      'featured work',
      'what has he built',
      'side projects',
      'open source portfolio',
      'favorite project',
      'best project',
    ],
  },
  {
    title: 'Skills',
    section: 'lab',
    text: 'Shashwat works with Claude Agent SDK, MCP, RAG, LangGraph and model evaluations. He builds services in Python, TypeScript and SQL using FastAPI, PostgreSQL, Redis, Kafka and gRPC.',
    more: 'For deployment he uses AWS, Azure, GCP, Kubernetes, Docker, Terraform and GitHub Actions. He also works with Qdrant, ChromaDB, Prometheus and Grafana.',
    examples: [
      'tech stack',
      'languages',
      'programming skills',
      'tools frameworks',
      'expertise',
      'strengths',
      'technologies',
      'python typescript sql',
      'cloud infrastructure aws azure gcp docker kubernetes',
      'backend data',
      'databases',
      'what can he do',
    ],
  },
  {
    title: 'Education',
    section: 'about',
    text: education,
    more: honors,
    examples: [
      'where did he study',
      'education academic background',
      'university college',
      'IIT Delhi degree',
      'BTech mathematics computing math graduation graduate',
      'school',
    ],
  },
  {
    title: 'Distinctions',
    section: 'about',
    text: honors,
    more: education,
    examples: ['awards achievements', 'jee percentile rank', 'honors', 'NTSE KVPY scholarships'],
  },
  {
    title: 'Contact',
    section: 'contact',
    text:
      'Email Shashwat at ' +
      email +
      ' or connect on LinkedIn at linkedin.com/in/shashwatrajiitd. For availability, please ask him directly.',
    examples: [
      'how to contact',
      'email address',
      'linkedin',
      'get in touch',
      'hire hiring availability opportunities',
      'reach out',
      'schedule a meeting interview call',
      'job offer',
      'collaborate',
    ],
  },
  {
    title: 'Beyond work',
    section: 'about',
    text: interests,
    examples: [
      'hobbies interests',
      'outside of work',
      'fun fact',
      'movies poker travel space',
      'personal life',
    ],
  },
  {
    title: 'Client delivery',
    section: 'experience',
    text: 'At Turgon AI, Shashwat owns a Salesforce migration workstream for Penguin Solutions covering 1.04 million records across 56 objects. He also deployed an on-premises licensing proof of concept for Cisco.',
    more: 'The migration pipeline uses idempotent upserts, reconciliation and browser spot checks. The Cisco acceptance tests became a reusable 30-scenario check.',
    examples: [
      'enterprise clients',
      'Penguin solutions Salesforce migration',
      'Cisco licensing Oracle',
      'forward deployed delivery',
      'on premise customers',
      'DynPro consulting',
    ],
  },
  {
    title: 'Agent testing',
    section: 'experience',
    text: roles[0].detail.replace('I built', 'Shashwat built'),
    more: 'A Claude Agent SDK agent drives Playwright through MCP. A separate LLM judge checks the evidence. The tests run alongside browser and API regression suites.',
    examples: [
      'how does he test agents',
      'agentic QA',
      'test infrastructure',
      'LLM judge',
      'evals evaluation Playwright',
      'quality assurance testing',
    ],
  },
  ...roles.map((r, i) => ({
    title: r.name,
    section: 'experience',
    stack: r.stack,
    text: r.position + ' at ' + r.name + ' · ' + r.date + '\n\n“' + r.summary + '”',
    more: r.detail + '\n\n' + r.metric + ' ' + r.unit,
    examples: [
      [
        'Turgon',
        'Glamdring',
        'current employer job role',
        'where does he work now',
        'current work',
        'what does he do at Turgon AI',
        'agent runtime infrastructure',
        'cost controls spend',
        'multi agent systems',
      ],
      [
        'Purplle',
        'Helix Content Bank',
        'creative generation GenAI',
        'marketing ads',
        'business impact savings',
        'brands PSD',
        'cost reduction',
      ],
      ['Samsung', 'R&D internship', 'forecasting revenue', 'anomaly detection', 'TFT LSTM stream'],
      [
        'Max Planck Institute',
        'ML research internship',
        'Bayesian ranking models',
        'world cup football FIFA',
        'Gibbs sampling',
      ],
    ][i],
  })),
  ...projects.map((p, i) => ({
    title: p.name,
    section: 'work',
    text: p.name + ' · ' + p.summary,
    stack: p.stack,
    more: p.steps.map((step) => step[1]).join(' '),
    examples: [
      [
        'science communicator agent',
        'video animation',
        'Manim math videos',
        'how does it render',
        'narrated scenes',
      ],
      [
        'RAG',
        'grounded retrieval augmented generation',
        'code execution runner',
        'portfolio website assistant chatbot',
        'ChromaDB embeddings',
        'Python sandbox',
      ],
      ['migration toolkit', 'data migration tools', 'MCP server', 'mapping reconciliation', 'in progress'],
    ][i],
  })),
  ...archive.map(([title, text]) => ({
    title,
    text: title + ' — ' + text,
    section: 'work',
    examples: [title, text],
  })),
]

// A small multinomial logistic regression classifier trained once per tab on
// portfolio questions. Only vetted passages are returned, never predicted facts.
const stop = new Set(
  'a an the to me about his her does he you is it and or what did can how in of for at are with on tell show from please shashwat raj'.split(
    ' ',
  ),
)
function terms(text: string) {
  return [...new Set((text.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => !stop.has(w)))]
}
function train() {
  const weights = new Map<string, Float32Array>()
  const samples = topics.flatMap((topic, label) =>
    topic.examples.map((example) => {
      const words = terms(example)
      for (const word of words) weights.set(word, new Float32Array(topics.length))
      return { label, words }
    }),
  )
  function logits(words: string[]) {
    const scores = new Float32Array(topics.length)
    for (const word of words) {
      const row = weights.get(word)
      if (row) for (let i = 0; i < scores.length; i++) scores[i] += row[i]
    }
    return scores
  }
  for (let pass = 0; pass < 55; pass++)
    for (const { label, words } of samples) {
      const probs = logits(words).map((x) => Math.exp(x))
      const total = probs.reduce((a, b) => a + b, 0)
      for (const word of words) {
        const row = weights.get(word)!
        for (let i = 0; i < row.length; i++) row[i] += 0.26 * (Number(label === i) - probs[i] / total)
      }
    }
  return logits
}
let classify: ReturnType<typeof train>
export function answer(query: string, previous?: Topic) {
  classify ??= train()
  const words = terms(query)
  const scores = classify(words)
  const confidence = Math.max(...scores)
  const best = topics[scores.indexOf(confidence)]
  const followup = /\b(more|details?|elaborate|impact|results?|how so|deeper|explain that)\b/i.test(query)
  const stack = /\b(stack|tools|tech|technologies|languages)\b/i.test(query)
  if (previous && (confidence < 1 || previous === best || best.title === 'Skills')) {
    if (stack && previous.stack) return { topic: previous, text: previous.stack }
    if (followup && previous.more) return { topic: previous, text: previous.more }
  }
  if (!words.length && /shashwat|yourself|who/i.test(query)) return { topic: topics[0], text: bio }
  if (confidence < 0.95)
    return {
      topic: undefined,
      text: 'I couldn’t find that in Shashwat’s portfolio. Try asking about a company, project or skill, or reach out to him directly.',
    }
  const text = stack && best.stack ? best.stack : followup && best.more ? best.more : best.text
  return { topic: best, text }
}
