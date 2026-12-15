const vscode = require("vscode");

const SPINNER_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

class InlineSpinner {
  constructor(editor) {
    this.editor = editor;
    this.frameIndex = 0;
    this.timer = null;

    this.decoration = vscode.window.createTextEditorDecorationType({
      after: {
        margin: "0 0 0 6px",
        color: new vscode.ThemeColor("descriptionForeground")
      }
    });
  }

  start() {
    if (this.timer) return;

    this.timer = setInterval(() => {
      const position = this.editor.selection.active;

      this.editor.setDecorations(this.decoration, [
        {
          range: new vscode.Range(position, position),
          renderOptions: {
            after: {
              contentText: SPINNER_FRAMES[this.frameIndex]
            }
          }
        }
      ]);

      this.frameIndex =
        (this.frameIndex + 1) % SPINNER_FRAMES.length;
    }, 80);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }

    this.editor.setDecorations(this.decoration, []);
    this.decoration.dispose();
  }
}

module.exports = { InlineSpinner };
