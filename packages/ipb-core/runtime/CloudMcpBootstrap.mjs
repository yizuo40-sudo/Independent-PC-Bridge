import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const settingsFile = process.env.IPB_EDITION_SETTINGS;
if (!settingsFile) throw new Error('IPB_EDITION_SETTINGS is required');
const settings = JSON.parse(await fs.readFile(settingsFile, 'utf8'));
for (const [name, value] of Object.entries({
  BRIDGE_HOME: settings.coreDirectory,
  BRIDGE_ROOT: settings.workspaceDirectory,
  BRIDGE_DATA_DIR: settings.dataDirectory,
  BRIDGE_ACCESS_POLICY: path.join(settings.dataDirectory, 'access-policy.json'),
  BRIDGE_EXECUTION_PROFILES_PATH: path.join(settings.dataDirectory, 'execution-profiles.json'),
  BRIDGE_ENABLED_TOOLS_PATH: path.join(settings.dataDirectory, 'enabled-tools.json'),
  IPB_EDITION: 'Cloud',
  IPB_VERSION: settings.productVersion,
})) process.env[name] = value;

await import(pathToFileURL(path.join(settings.coreDirectory, 'server.mjs')).href);
