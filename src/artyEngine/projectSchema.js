const TYPES = new Set(['scene','building','road','prop','vehicle','character','light','terrain','audio','texture','material','animation','map']);

export function createArtyEngineProject({ name = 'Untitled World', version = 1, gameId = 'arty-world-crime' } = {}) {
  return { format: 'arty-engine-project', schemaVersion: 1, gameId, name, version, createdAt: new Date().toISOString(), scenes: [], assets: [], settings: { renderer: 'three-webgl', units: 'meters', upAxis: 'Y' } };
}

export function createArtyEngineAssetRecord({ id, name, type, uri, license, attribution = '', metadata = {} } = {}) {
  if (!id || !name || !uri || !TYPES.has(type)) throw new TypeError('Asset requires id, name, supported type and uri');
  if (!license || !String(license).trim()) throw new TypeError('Asset license/provenance is required');
  return { id: String(id), name: String(name), type, uri: String(uri), license: String(license), attribution: String(attribution), metadata: { ...metadata } };
}

export function validateArtyEngineProject(project) {
  const errors = [];
  if (!project || project.format !== 'arty-engine-project') errors.push('format must be arty-engine-project');
  if (!Number.isInteger(project?.schemaVersion) || project.schemaVersion < 1) errors.push('schemaVersion must be a positive integer');
  if (!Array.isArray(project?.scenes)) errors.push('scenes must be an array');
  if (!Array.isArray(project?.assets)) errors.push('assets must be an array');
  const ids = new Set();
  for (const asset of project?.assets || []) {
    if (!asset?.id || ids.has(asset.id)) errors.push('asset ids must be present and unique');
    ids.add(asset?.id);
    if (!TYPES.has(asset?.type)) errors.push('asset type is unsupported: ' + asset?.type);
    if (!asset?.license) errors.push('asset license/provenance is required: ' + asset?.id);
  }
  return { valid: errors.length === 0, errors };
}
