# PCOM - DEV - NNP Codegen Extension

**NNP Codegen** is a VS Code / code-server extension that generates code from a
comment using a configurable LLM. It is preinstalled in the
[`pcom-du-code-server`](https://github.com/NNP-Platform-Components-PCOM/PCOM-DU-Code-Server)
image and requires VS Code 1.108 or newer.

## Usage

On a line of your file write a comment, then run **NNP Codegen** from the Command Palette:

```
//@nnp java write a for loop that increments a number 5 times
//@nnpmcp java <envcode> <component> <prompt>      (also uses the MCP component spec)
```

## Setup

1. Run **NNP Codegen: Set API Key** and paste the key. It is stored in the editor
   secret storage, typed into a masked box, and can't be viewed again. Use
   **NNP Codegen: Clear API Key** to remove it. Alternatively set the
   `NNP_CODEGEN_API_KEY` environment variable.
2. Settings (machine level):

| Setting | Description |
| --- | --- |
| `nnp-codegen-extn.llmcodegen.provider` | `anthropic` (Messages API), `openai` (OpenAI-compatible chat completions) or `ollama` (Ollama native chat API; Open WebUI: `http://<host>/ollama/api/chat`) |
| `nnp-codegen-extn.llmcodegen.llmUrl` | Full endpoint URL |
| `nnp-codegen-extn.llmcodegen.modelName` | Model name |

| Environment variable | Purpose |
| --- | --- |
| `NNP_CODEGEN_API_KEY` | API key when none is stored |
| `NNP_MCP_BASE_URL` | MCP endpoint (default `http://localhost:8000/comp/mcp`) |
| `NNP_RAG_URL` | Optional RAG endpoint; RAG is skipped when unset |

## Install

Download `nnp-codegen-extn-<version>.vsix` from the
[Releases](https://github.com/NNP-Platform-Components-PCOM/PCOM-DEV-NNP-Codegen-Extension/releases)
page (a `.sha256` file is attached) and run
`code-server --install-extension nnp-codegen-extn-<version>.vsix`.

## Build

```bash
npm ci --omit=dev && npx @vscode/vsce package
```

Pushing a tag `v*` builds the package and publishes a GitHub Release.

## License

Apache-2.0.
