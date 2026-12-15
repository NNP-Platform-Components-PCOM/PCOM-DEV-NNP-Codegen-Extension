# Change Log

## 0.1.1

- Fix "vscode is not defined" when the RAG request failed; RAG is now skipped unless `NNP_RAG_URL` is set.

## 0.1.0

- Set the API key from the editor (NNP Codegen: Set API Key / Clear API Key); stored in secret storage, never shown.
- New `provider` setting: `anthropic` or `openai` (OpenAI-compatible, e.g. Open WebUI).
- No API key or endpoint is shipped; endpoints come from `NNP_MCP_BASE_URL` and `NNP_RAG_URL`.

## 0.0.1

- Initial release.
