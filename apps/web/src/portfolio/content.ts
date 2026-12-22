export const email = 'shashwatrajiitd@gmail.com'
export const github = 'https://github.com/shashwatrajiitd'
export const linkedin = 'https://www.linkedin.com/in/shashwatrajiitd/'
export const resume = '/assets/resume/shashwat_resume.pdf'
export const detailed = '/assets/resume/shashwat_detailed.pdf'

export const roles = [
  {
    name: 'Turgon AI',
    position: 'AI Engineer',
    date: 'Jul 2026 — Present',
    location: 'San Francisco · Remote',
    summary:
      'I build the infrastructure behind Glamdring, a platform where specialized AI agents work together. My work spans live output, spend controls, checkpoints and deployments on client infrastructure.',
    detail:
      'I built a testing system that turns plain-English scenarios into browser actions. A second model checks the screenshots, video and timelines. It found six bugs on its first run.',
    metric: '289',
    unit: 'runs used to calibrate cost estimates to within 7%',
    stack: 'Claude Agent SDK · MCP · Playwright · gRPC · PostgreSQL · Kubernetes',
  },
  {
    name: 'Purplle',
    position: 'SDE-1, Applied AI',
    date: 'Apr 2025 — Jul 2026',
    location: 'Mumbai, India',
    summary:
      'I owned Helix and Content Bank, the creative platform for seven brands. We classified each layer of a Photoshop file so the model could change the creative while the renderer preserved the layout.',
    detail:
      'One design produced over 1,000 variants. Kafka, caching and batched prompts cut model costs by 60%. The platform shortened turnaround by 10–15× and saved over ₹80 lakh a year.',
    metric: '4.5k+',
    unit: 'creative jobs per month',
    stack: 'Gemini · Qdrant · Kafka · Redis · Skia',
  },
  {
    name: 'Samsung R&D',
    position: 'Software Engineer Intern',
    date: 'May — Jul 2024',
    location: 'Bangalore, India',
    summary:
      'I built a streaming pipeline to forecast revenue and flag anomalies on Samsung’s ad platform. The system processed over 10 Gbps with 80 ms detection latency.',
    detail:
      'I tested a Temporal Fusion Transformer ensemble against LSTM and GRU baselines using walk-forward validation, so each prediction used only earlier observations.',
    metric: '+15%',
    unit: 'forecast accuracy',
    stack: 'Python · Kafka · TFT · LSTM · GRU',
  },
  {
    name: 'Max Planck Institute',
    position: 'ML Research Intern',
    date: 'May — Jul 2023',
    location: 'Germany',
    summary:
      'I studied how well match outcomes can explain international football rankings. My dataset covered 384 FIFA World Cup matches from 2002 to 2022.',
    detail:
      'I compared Bradley–Terry, graph and Bayesian ranking models using maximum likelihood, least squares and Gibbs sampling. The Bayesian model came closest to the official rankings.',
    metric: '0.96',
    unit: 'Spearman rank correlation',
    stack: 'Bayesian inference · Gibbs sampling · Ranking models',
  },
]

export const projects = [
  {
    name: 'Science Communicator',
    category: 'Multi-agent video',
    year: '2026',
    repo: 'science-communicator-agent',
    summary:
      'A team of agents turns a one-line topic into a narrated math animation. Each scene goes through a render, inspection and repair loop.',
    question: 'How does an agent know its animation works?',
    story:
      'A script can run perfectly and still put an equation off screen. I gave scene workers tools to inspect their own output, then added a second model to review the finished video.',
    steps: [
      [
        'Plan',
        'Gemini 2.5 Pro breaks the topic into scenes. In review mode, a person can approve the plan before any rendering begins.',
      ],
      [
        'Render',
        'Each worker writes Manim code, renders a clip, extracts frames and checks the narration. It passes context to the next scene.',
      ],
      [
        'Review',
        'A multimodal reviewer flags specific timestamps. The worker resumes with those notes and patches the scene, with a limit of 12 tool calls per scene and two review rounds.',
      ],
    ],
    stack: 'Gemini 2.5 Pro · Manim · Python · Function calling',
  },
  {
    name: 'Grounded RAG',
    category: 'Retrieval & code execution',
    year: '2026',
    repo: 'my-platform',
    summary:
      'The services behind this portfolio stream source-backed answers and Python output to the browser.',
    question: 'What should a portfolio be able to prove?',
    story:
      'I wanted visitors to ask a question, see where the answer came from and run code. The two services share a streaming interface, but have different boundaries for evidence and execution.',
    steps: [
      [
        'Retrieve',
        'Gemini embeds the question. ChromaDB finds relevant passages in the corresponding profile collection. A relevance threshold filters weak matches.',
      ],
      [
        'Answer',
        'FastAPI builds a prompt from the selected passages within a fixed budget. Server-sent events deliver tokens and source references.',
      ],
      [
        'Execute',
        'The Python service checks the syntax tree before execution. It streams stdout and stderr separately and supports a Docker executor with resource limits and networking disabled.',
      ],
    ],
    stack: 'FastAPI · ChromaDB · Gemini · Docker · Cloud Run',
  },
  {
    name: 'Migration Toolkit',
    category: 'MCP tools',
    year: 'In progress',
    repo: '',
    summary:
      'An open-source MCP server in development that turns repeatable data migration tasks into tools for AI agents.',
    question: 'Can an agent explain a migration before it writes?',
    story:
      'Taking patterns from enterprise migration work, I’m separating field mapping from execution. An operator should be able to inspect a proposed mapping and its confidence before committing any data.',
    steps: [
      [
        'Profile',
        'Profile the source and destination datasets to establish which fields need mapping and what shapes their values take.',
      ],
      [
        'Map',
        'Propose field mappings with confidence scores and compare them with a reference set of known mappings.',
      ],
      [
        'Reconcile',
        'Validate the proposed transformation in a dry run. Reconcile the results with the source to surface gaps for review.',
      ],
    ],
    stack: 'Model Context Protocol · LLMs · Mapping evaluations',
  },
]

export const archive = [
  ['Population Simulator', 'Age-structured equations for 195 countries on an OpenGL globe.', 'PopulationSim'],
  [
    'Pigeon’s Eye',
    'One geospatial view of flights, ships, satellites and weather from 15+ feeds.',
    'god-eye',
  ],
  [
    'Insta-Agent',
    'An autonomous pipeline for research, generation and content review.',
    'content-creator-agent',
  ],
  ['Be Healthy', 'A conversational food tracker with WhatsApp and Apple HealthKit.', 'AI-Health-Assistant'],
  [
    'Transformers for Forecasting',
    'Attention models for time-series prediction.',
    'Transformers-for-Forecasting',
  ],
  ['OS Scheduling', 'Six CPU scheduling policies benchmarked in C.', 'OS-Scheduling-Algorithms'],
  ['TLB Simulator', 'Four cache replacement policies for virtual memory.', 'Memory-Scheduling-Algorithms'],
  [
    'Memory Allocator',
    'Block splitting, merging and aligned allocations in C.',
    'Dynamic-Memory-Allocation-in-C',
  ],
]

export const bio =
  'Shashwat Raj is an AI engineer at Turgon AI, based in New Delhi, India. He builds agent runtimes, evaluation tools and infrastructure for cloud and on-premises deployments.'
export const education =
  'Shashwat studied Mathematics and Computing at IIT Delhi (B.Tech., 2021–2025). He studied machine learning, natural language processing, probability and stochastic processes.'
export const honors =
  'He scored in the 99.89th percentile in the 2021 JEE, earned a KVPY fellowship and was an NTSE scholar.'
export const interests =
  'Outside work, Shashwat enjoys space technology, travel, poker nights and movies. He wrote his first Python program in 2018.'
