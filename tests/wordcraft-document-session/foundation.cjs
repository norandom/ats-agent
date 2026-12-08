// Test fixture validation. The desktop MCP client is the shipped skill script, re-exported for test drivers.
const { McpClient, desktopArgs, requireTool } = require('../../skills/targeted-cv/scripts/wordcraft-bridge.cjs');
function validateFixtures(value) {
  if (value.fictional !== true || value.documents?.length !== 2) throw new Error('Explicit fictional fixtures required');
  for (const kind of ['cv', 'letter']) {
    const doc = value.documents.find(item => item.kind === kind);
    if (!doc || !doc.text || !doc.edit?.target || !doc.edit.replacement) throw new Error('CV and letter fixtures required');
    if (doc.text.split(doc.edit.target).length !== 2) throw new Error('Edit target must be unique');
  }
  return value;
}
module.exports = {McpClient, desktopArgs, requireTool, validateFixtures};
