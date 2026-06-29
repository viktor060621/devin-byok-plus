'use strict';

const vscode = require('vscode');
const { SidebarProvider } = require('./providers/sidebarProvider');
const { ProxyManager } = require('./managers/proxyManager');
const { PatchManager } = require('./managers/patchManager');
const { reloadWorkbenchWindow } = require('./utils/reloadWorkbench');
const { getDeviceId, getClientVersion } = require('./utils/integrity');

let proxyManager;
const KEY_AUTO_START_PROXY = 'devin-byok-plus.autoStartProxy';
const LEGACY_KEY_AUTO_START_PROXY = 'windsurf-byok-plus.autoStartProxy';
const LEGACY_KEY_AUTO_START_PROXY_2 = 'devin-byok-plus.autoStartProxy';

function activate(context) {
  const extensionPath = context.extensionPath;
  const deviceId = getDeviceId(context);
  const clientVersion = getClientVersion(extensionPath);
  proxyManager = new ProxyManager(context, deviceId, clientVersion);
  const sidebar = new SidebarProvider(context, proxyManager);

  if (context.globalState.get(KEY_AUTO_START_PROXY) === undefined && context.globalState.get(LEGACY_KEY_AUTO_START_PROXY) === true) {
    context.globalState.update(KEY_AUTO_START_PROXY, true);
  }
  if (context.globalState.get(KEY_AUTO_START_PROXY) === undefined && context.globalState.get(LEGACY_KEY_AUTO_START_PROXY_2) === true) {
    context.globalState.update(KEY_AUTO_START_PROXY, true);
  }

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('devin-byok-plus.sidebar', sidebar),
    vscode.commands.registerCommand('devin-byok-plus.startProxy', async () => {
      const ok = await proxyManager.start('both', sidebar.getRuntimeConfigForCurrentMode());
      if (ok) {
        await sidebar.ensurePatchAppliedAfterProxyStart(true);
        vscode.window.showInformationMessage('Devin BYOK Plus has started');
        sidebar.refresh();
      }
    }),
    vscode.commands.registerCommand('devin-byok-plus.stopProxy', () => {
      proxyManager.stop();
      vscode.window.showInformationMessage('Devin BYOK Plus has stopped');
      sidebar.refresh();
    }),
    vscode.commands.registerCommand('devin-byok-plus.applyPatch', async () => {
      const status = proxyManager.getStatus();
      const result = PatchManager.applyWithCustomUrls(
        PatchManager.loopbackApiUrl(status.hybridPort),
        PatchManager.loopbackApiUrl(status.inferencePort)
      );
      if (result.applied > 0) {
        vscode.window.showInformationMessage('Applied ' + result.applied + ' patches, Devin Desktop needs to be restarted', 'Restart Devin').then(choice => {
          if (choice === 'Restart Devin') reloadWorkbenchWindow();
        });
      } else if (result.skipped > 0) {
        vscode.window.showInformationMessage('All patches are already up to date');
      } else {
        vscode.window.showWarningMessage('No applicable patches found, Devin Desktop version might be incompatible');
      }
      sidebar.refresh();
    }),
    vscode.commands.registerCommand('devin-byok-plus.revertPatch', async () => {
      if (PatchManager.revert()) {
        vscode.window.showInformationMessage('Patches reverted, Devin Desktop needs to be restarted');
      } else {
        vscode.window.showWarningMessage('Backup file not found');
      }
      sidebar.refresh();
    }),
    vscode.commands.registerCommand('devin-byok-plus.reloadWorkbench', () => reloadWorkbenchWindow())
  );

  if (context.globalState.get(KEY_AUTO_START_PROXY) === true) {
    setTimeout(() => {
      proxyManager.start('both', sidebar.getRuntimeConfigForCurrentMode()).then(ok => {
        if (ok) sidebar.refresh();
      });
    }, 2000);
  }
  console.log('[Devin BYOK Plus] Extension is ready');
}

function deactivate() {
  proxyManager?.dispose();
}

exports.activate = activate;
exports.deactivate = deactivate;
