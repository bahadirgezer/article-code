# Test an app for an empty screen, not only for wrong answers

Two code reviews made my app stricter until it named almost nothing, and every test passed: a wrong name broke a test, an empty window didn't. [`replay.ts`](replay.ts) counts both ways to fail over a recorded flight.

```ts
const { wrong, empty } = replay(flight, rule);   // the share of wrong names, and of seconds without any name
```

It also has the three rules in the order the reviews left them, and Chow's rule from 1957: say what a wrong answer costs and what silence costs, and take the smaller risk.

The whole story, with figures to play with: <https://bgezer.com/writing/agents-hide/>
