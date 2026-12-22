// A tiny tanh hidden layer and sigmoid output. Coordinates are normalized to [-1, 1].
export type Point = { x: number; y: number; label: number }

export function dataset(kind: number): Point[] {
  return Array.from({ length: 80 }, (_, i) => {
    const a = (i * Math.PI) / 20
    const label = i % 2
    if (kind === 0) {
      const r = (label ? 0.28 : 0.76) + 0.08 * Math.sin(i * 21)
      return { x: r * Math.cos(a), y: r * Math.sin(a), label }
    }
    const x = 0.81 * Math.cos(i * 1.3)
    const y = 0.81 * Math.sin(i * 2.8)
    return { x, y, label: Number(kind === 1 ? x * y > 0 : y > 0.53 * Math.sin(5 * x)) }
  })
}

export class Network {
  private units = Array.from({ length: 12 }, (_, i) => ({
    x: Math.cos(i * 7),
    y: Math.sin(i * 7),
    bias: Math.sin(i * 11),
    output: Math.cos(i * 9),
    activation: 0,
  }))
  private bias = 0
  epoch = 0

  predict(x: number, y: number) {
    let sum = this.bias
    for (const h of this.units) {
      h.activation = Math.tanh(x * h.x + y * h.y + h.bias)
      sum += h.activation * h.output
    }
    return 1 / (1 + Math.exp(-sum))
  }

  train(points: Point[]) {
    // Online gradient descent on binary cross-entropy, cycling the sample order.
    for (let j = 0; j < points.length; j++) {
      const { x, y, label } = points[(j + this.epoch) % points.length]
      const delta = 0.052 * (label - this.predict(x, y))
      this.bias += delta
      for (const h of this.units) {
        const grad = delta * h.output * (1 - h.activation * h.activation)
        h.output += delta * h.activation
        h.x += grad * x
        h.y += grad * y
        h.bias += grad
      }
    }
    this.epoch++
  }
}
