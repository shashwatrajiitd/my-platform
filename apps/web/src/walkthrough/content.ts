// Public presentation settings. Keep attribution off until each entry is confirmed.
export const settings = {
  platform: 'the agent platform',
  credit: 'Built with the Turgon team',
  showOwnership: false,
  ownedChapters: [] as number[],
}
export const chapters = [
  [
    'The signature',
    'Sign the SOW.',
    'Atlas needs one revenue figure by Friday. Three systems disagree.',
    'Capillary action',
  ],
  [
    'The back office',
    'Gather the facts.',
    'Four agents read the contract, calls, messages and order history.',
    'Vaporisation',
  ],
  [
    'The Context Layer',
    'Ask before guessing.',
    'The business requirements become a product plan. One definition is missing.',
    'Gravity',
  ],
  [
    'The template',
    'Configure the fleet.',
    'The Configurator matches each part of the plan to a promise in the contract.',
    'Crystallisation',
  ],
  [
    'Agent Fleet',
    'Start the fleet.',
    'The orchestrator assigns five tasks. Select an agent to follow its work or drag it away to reroute.',
    'Flocking',
  ],
  [
    'The pipeline',
    'Refine the orders.',
    'Follow an order from the raw export to the final revenue figure.',
    'Density',
  ],
  [
    'Validation',
    'Check every batch.',
    'An independent agent compares the dates and order counts against the source. A mismatch sends the batch back.',
    'Resonance',
  ],
  ['The handoff', 'Your call.', 'The fleet must wait for you before the next handoff.', 'Surface tension'],
  [
    'The delivery',
    'One number.',
    'Publish the report to Atlas, then trace the total back to the signed clause.',
    'Solidification',
  ],
  [
    'The dreaming fleet',
    'Learn overnight.',
    'The fleet reviews the day and proposes three changes. You decide which ones stick.',
    'Annealing',
  ],
  [
    'The second run',
    'Race the first run.',
    'Atlas returns with another month of orders and the same hidden gap.',
    'Erosion',
  ],
  [
    'The whole project',
    'See it all.',
    'Explore every handoff, decision and check from the signature to delivery.',
    'Powers of ten',
  ],
] as const
export const layers = ['Raw', 'Bronze', 'Silver', 'Gold']
export const changes = [
  'Twenty years of order files arrive with duplicates and broken dates.',
  'Two copies of order 1042 merge into one record.',
  'A date written as 31/04 goes back to the source for correction.',
  'The agreed revenue rule turns matched orders into a monthly total.',
]
export const actors = ['Orchestrator', 'Reader', 'Builder', 'Validator', 'Reserve']
export const amounts = ['$2,418,600', '$2,361,900', '$2,347,200']
export const money = (n: number) => '$' + n.toLocaleString('en-US')
