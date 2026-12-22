import { expect, it } from 'vitest'
import { answer } from './knowledge'
import { dataset, Network } from './network'

it.each([
  ['What does he do at Turgon AI?', 'Turgon AI'],
  ['Where is he based?', 'About Shashwat'],
  ['who is Shashwat?', 'About Shashwat'],
  ['Where did Shashwat study?', 'Education'],
  ['Tell me about his experience', 'Experience'],
  ['Show me his projects', 'Selected work'],
  ['How does he test agents?', 'Agent testing'],
  ['What did he build at Purplle?', 'Purplle'],
  ['Tell me about research at Max Planck', 'Max Planck Institute'],
  ['science communicator', 'Science Communicator'],
  ['how can I contact him?', 'Contact'],
  ['what are his skills?', 'Skills'],
  ['how is the weather?', undefined],
])('grounds %s', (query, expected) => expect(answer(query!).topic?.title).toBe(expected))

it('preserves context for stack and result questions', () => {
  const { topic } = answer('Samsung')
  expect(answer('What stack did he use?', topic).text).toContain('Kafka')
  expect(answer('Tell me more', topic).text).toContain('15%')
})

it.each([0, 1, 2])('learns dataset %i through gradient descent', (kind) => {
  const points = dataset(kind)
  const net = new Network()
  for (let i = 0; i < 250; i++) net.train(points)
  expect(points.filter((p) => Number(net.predict(p.x, p.y) > 0.5) === p.label).length).toBeGreaterThan(75)
})
