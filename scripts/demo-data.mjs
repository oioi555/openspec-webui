/** What the demo build does with the answers it records. See `build-demo.mjs`. */

const DEMO_PATH = /(^|\/)(demo|dist-demo|demo-data)(\/|$)/;

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** `/home/al` must not match in `/home/alice`. */
function wholePath(path) {
  return new RegExp(`${escapeRegExp(path)}(?![\\w.-])`, 'g');
}

/** Replace paths and ids in every string of a JSON value. `replacements` run in order. */
export function neutralize(value, replacements) {
  if (typeof value === 'string') {
    return replacements.reduce((text, [from, to]) => text.replace(wholePath(from), () => to), value);
  }
  if (Array.isArray(value)) {
    return value.map((entry) => neutralize(entry, replacements));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [neutralize(key, replacements), neutralize(entry, replacements)]),
    );
  }
  return value;
}

/** Details of the recording machine that `text` still carries. */
export function findLeftovers(text, { paths, user }) {
  const found = paths.filter((path) => wholePath(path).test(text));
  const userHome = new RegExp(`(?:home|Users)[/\\\\]+${escapeRegExp(user)}(?![\\w.-])`).exec(text);
  return userHome && !found.some((path) => path.includes(userHome[0])) ? [...found, userHome[0]] : found;
}

/** The part of the recorded answers that `searchOpenSpec` reads. */
export function toSearchData({ project, specs, changes }) {
  const searchable = (change) => ({
    name: change.name,
    path: change.path,
    isArchived: change.isArchived,
    fileGroups: change.fileGroups.map((group) => ({
      name: group.name,
      files: group.files.map(({ name, path, content }) => ({ name, path, content })),
    })),
    otherFiles: change.otherFiles.map(({ name, path, content }) => ({ name, path, content })),
    specDeltas: change.specDeltas.map(({ capability, content }) => ({ capability, content })),
  });

  return {
    project: { name: project.name, path: project.path, content: project.content },
    specs: specs.map(({ name, path, specContent }) => ({ name, path, specContent })),
    changes: {
      active: changes.filter((change) => !change.isArchived).map(searchable),
      archived: changes.filter((change) => change.isArchived).map(searchable),
    },
  };
}

/** Paths of demo parts in an installable package; `files` are `{ path, text }`. */
export function findDemoParts(files) {
  return files.filter(({ path, text }) => DEMO_PATH.test(path) || text.includes('demo-data')).map(({ path }) => path);
}
