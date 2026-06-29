/**
 * Template Loader
 * Responsible for loading HTML template files and replacing placeholders
 */

const fs = require('fs');
const path = require('path');

/**
 * Template Cache (for performance)
 */
const templateCache = new Map();

/**
 * Load template file
 * @param {string} templatePath - Path relative to the templates/ directory
 * @returns {string} Template content
 */
function loadTemplate(templatePath) {
  // Disable cache in development mode for easier debugging
  const useCache = process.env.NODE_ENV === 'production';

  if (useCache && templateCache.has(templatePath)) {
    return templateCache.get(templatePath);
  }

  const fullPath = path.join(__dirname, templatePath);

  try {
    const content = fs.readFileSync(fullPath, 'utf-8');

    if (useCache) {
      templateCache.set(templatePath, content);
    }

    return content;
  } catch (error) {
    throw new Error(`Failed to load template: ${templatePath}\n${error.message}`, { cause: error });
  }
}

/**
 * Replace placeholders in the template
 * @param {string} template - Template content
 * @param {Object} data - Data object
 * @returns {string} Replaced content
 */
function interpolate(template, data) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (key in data) {
      return data[key];
    }
    // Keep unmatched placeholders (for debugging)
    return match;
  });
}

/**
 * Render template
 * @param {string} templatePath - Template path
 * @param {Object} data - Data object
 * @returns {string} Rendered HTML
 */
function render(templatePath, data = {}) {
  const template = loadTemplate(templatePath);
  return interpolate(template, data);
}

/**
 * Render main template (including partials)
 * @param {Object} data - Data object
 * @returns {string} Complete HTML
 */
function renderSidebar(data) {
  // Render all partials first
  const tutorial = render('partials/tutorial.html', data);
  const configTab = render('partials/config-tab.html', data);
  const systemTab = render('partials/system-tab.html', data);
  const controlTab = render('partials/control-tab.html', data);

  // Inject partials into the main template
  const sidebarData = {
    ...data,
    tutorial,
    configTab,
    systemTab,
    controlTab,
  };

  return render('sidebar.html', sidebarData);
}

/**
 * Clear template cache (for development hot reloading)
 */
function clearCache() {
  templateCache.clear();
}

module.exports = {
  loadTemplate,
  interpolate,
  render,
  renderSidebar,
  clearCache,
};
