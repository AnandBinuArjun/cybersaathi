# Contributing to CyberSaathi

[CyberSaathi](README.md) / [Documentation](docs/README.md) / Project records

Choose a focused task from the [work queue](TASKS.md). Read the [engineering rules](AGENTS.md) and [local setup](README.md#run-locally) before changing code.

## Match the change to its evidence

| Change | Include in the pull request |
| --- | --- |
| A detection rule | A fictional positive, a plausible legitimate control and a language or context edge case |
| A user interface | English and Malayalam labels, keyboard behaviour and a narrow-screen capture |
| Vault or API persistence | Migration, deletion, interruption and cross-account tests |
| An Android feature | Permission behaviour, offline behaviour and the exact device or emulator tested |
| Documentation | Working relative links, a diagram where a flow needs explanation and an accurate status |

## Submit a reviewable change

1. Branch from current `main`. Keep refactors separate from behaviour changes.
2. Add a test that captures the expected behaviour. Use fictional examples and disposable identities.
3. Follow the [test guide](docs/TESTING.md). Report failed and unrun checks alongside successes.
4. Describe the user impact, data leaving the device, rollback plan and limitations. Link the workflow run for the tested commit.

Avoid posting account exports, identifiers, raw incident evidence or recovery keys. For a sensitive concern, arrange a private reporting channel with the maintainer before sharing details.
