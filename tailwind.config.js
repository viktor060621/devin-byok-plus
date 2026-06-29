/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/views/**/*.{js,html}',
    './resources/webviews/**/*.js'
  ],
  darkMode: 'class',
  corePlugins: {
    preflight: false, // Disable reset to avoid overriding VS Code webview base styles
  },
  theme: {
    extend: {
      colors: {
        // VS Code theme variable mapping (ensure it follows the user theme)
        vsfg: 'var(--vscode-foreground)',
        vsbg: 'var(--vscode-sideBar-background, var(--vscode-editor-background))',
        vsinput: 'var(--vscode-input-background, var(--vscode-editor-background))',
        vsborder: 'var(--vscode-panel-border, var(--vscode-widget-border))',
        vswidget: 'var(--vscode-editorWidget-background, var(--vscode-sideBar-background))',
        vsdesc: 'var(--vscode-descriptionForeground)',
        vsdisabled: 'var(--vscode-disabledForeground)',
        vslink: 'var(--vscode-textLink-foreground)',
        vsinputfg: 'var(--vscode-input-foreground, var(--vscode-foreground))',
        vsbtn: 'var(--vscode-button-background)',
        vsbtnhover: 'var(--vscode-button-hoverBackground)',

        // Semantic status colors (fixed values, consistent with current status)
        primary: {
          DEFAULT: '#0d9488',
          hover: '#0f766e',
        },
        danger: {
          DEFAULT: '#ef4444',
          hover: '#dc2626',
        },
      },
      fontFamily: {
        mono: ['Cascadia Code', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
}
