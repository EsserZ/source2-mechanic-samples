# Source 2 mechanism samples

Standalone JavaScript logic extracted from a local Source 2 prototyping project.
The examples show checkpoint rollback, a state machine for an occupied streaming
area, and a time-based lighting sequence.

Run the original standalone tests with Node.js:

```sh
node --test tests/core.test.mjs
```

`CheckpointBook` stores two named checkpoints and restores their state.
`StreamGate` accepts requests and observations from an engine adapter. It
returns load or unload decisions and exposes whether the passage should be open.
`lightFrame` calculates the state of a short lighting sequence from elapsed time.

An engine adapter must supply real entity presence and occupancy. This source
excerpt depends only on JavaScript and ships no game maps, assets, VPKs, or
Valve code. It verifies the state logic in Node.js.

## License

Project-authored material is released under the [MIT License](LICENSE).
