const vscode = require("vscode");
//const fetch = require("node-fetch");

const { callRAG } = require("./app/service/ragservice")
const { callClaude, streamClaude, callLLM } = require("./app/service/llmservice")
const { parseNnpLine, stripMarkdownCodeFences } = require("./app/util/nnptagservice")
const {InlineSpinner} = require("./app/util/inlineSpinner")
const{ callMCP } = require("./app/service/mcpservice")

const SECRET_KEY = "llmcodegen.apiKey";

// The key lives only in the editor secret storage (or the NNP_CODEGEN_API_KEY env var).
// It is typed into a masked box and is never shown, logged or written to settings.
async function setApiKey(context) {
  const value = await vscode.window.showInputBox({
    title: "NNP Codegen: API key",
    prompt: "Paste the LLM API key. It is stored securely and cannot be viewed again.",
    password: true,
    ignoreFocusOut: true
  });
  if (!value || !value.trim()) return false;
  await context.secrets.store(SECRET_KEY, value.trim());
  vscode.window.showInformationMessage("NNP Codegen: API key saved.");
  return true;
}

async function getLLMConfig(context) {
  const settings = vscode.workspace.getConfiguration('nnp-codegen-extn.llmcodegen');
  const llmUrl = settings.get('llmUrl');
  const modelName = settings.get('modelName');
  const provider = settings.get('provider') || 'anthropic';
  const apiKey = (await context.secrets.get(SECRET_KEY)) || process.env.NNP_CODEGEN_API_KEY;

  if (!llmUrl || !modelName || !apiKey) {
    const choice = await vscode.window.showErrorMessage(
      'LLM configuration is incomplete. Please configure LLM URL, Model Name and API Key.',
      'Open Settings',
      'Set API Key'
    );
    if (choice === 'Open Settings') {
      vscode.commands.executeCommand(
        'workbench.action.openSettings',
        '@ext:nnp-codegen-extn.llmcodegen'
      );
    }
    if (choice === 'Set API Key') {
      await setApiKey(context);
    }
    return null;
  }
  return { llmUrl, modelName, provider, apiKey };
}


function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand("nnp-codegen-extn.setApiKey", () => setApiKey(context)),
    vscode.commands.registerCommand("nnp-codegen-extn.clearApiKey", async () => {
      await context.secrets.delete(SECRET_KEY);
      vscode.window.showInformationMessage("NNP Codegen: stored API key removed.");
    })
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("nnp-codegen-extn.llmcodegen", async () => {
      const spinner = new InlineSpinner(vscode.window.activeTextEditor);
      spinner.start();
      try {
        const config = await getLLMConfig(context);
        if (!config) {
          return;
        }
        vscode.window.showInformationMessage(
          `LLM Config Loaded:
          URL: ${config.llmUrl}
          Model: ${config.modelName} (${config.provider})`
        );
        //const apiKey = await getClaudeApiKey(context);
        const editor = vscode.window.activeTextEditor;

        if (!editor) return;
        

		    const document = editor.document;
		   // const languageId = document.languageId;
        

        const line = editor.document.lineAt(editor.selection.active.line);
        const result = parseNnpLine(line.text.trim());
        const context_block = await callRAG(result.prompt);
        let context_mcp ="";
        if(result.envId && result.componentId){
          result_mcp = await callMCP("getComponentSpecification",result.envId,result.componentId);
          if(result_mcp.content.length > 0){
            context_mcp = result_mcp.content[0].text
          }else{
            context_mcp = ""
          }
          
        }


        //enhance the prompt
        const prompt = `
        You are an expert ${result.languageId} developer.
        Language: ${result.languageId}
        CONTEXT:
        ${context_block}
        ${context_mcp}
        Task:
        ${result.prompt}

        Rules:
        - Output ONLY valid ${result.languageId} code
        - No markdown
        - No explanation
        - Code must be ready to paste
        `;

        const raw_code = await callLLM(config.provider, prompt, config.llmUrl, config.modelName, config.apiKey);
        const code = stripMarkdownCodeFences(raw_code);

            await editor.edit(editBuilder => {
              editBuilder.insert(
                new vscode.Position(editor.selection.active.line + 1, 0),
                "\n"+ code + "\n"
              );
            });
       //Some code is missing so not using below method 
       //streamClaude(prompt,config.llmUrl,config.modelName, config.apiKey)

      } catch (e) {
        vscode.window.showErrorMessage(e.message);
      } finally{
        spinner.stop();
      }
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
