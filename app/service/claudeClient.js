const Anthropic = require("@anthropic-ai/sdk");

function getClient(apiKey) {
  if (!apiKey) {
    throw new Error("Anthropic API key is required");
  }

  let client = new Anthropic({
    apiKey
  });
  if (!client) {
    throw new Error("Anthropic client not initialized. Call setApiKey() first.");
  }
  return client;
}

module.exports = {
  getClient
};
