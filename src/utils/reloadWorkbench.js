'use strict';

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.reloadWorkbenchWindow = reloadWorkbenchWindow;
const vscode = require("vscode");
async function reloadWorkbenchWindow() {
  const tmp0 = await vscode.commands.getCommands();
  if (!tmp0.includes("workbench.action.reloadWindow")) {
    await vscode.window.showWarningMessage("The current IDE does not provide workbench.action.reloadWindow. Please press Ctrl+Shift+P to search for 'Reload Window'; if it still doesn't work, please completely exit Devin Desktop and then reopen it.");
    return;
  }
  await vscode.commands.executeCommand("workbench.action.reloadWindow");
}
