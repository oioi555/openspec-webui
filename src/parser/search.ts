/**
 * Full-text search over parsed OpenSpec data. Free of file access and Node
 * imports: the browser demo runs it too, with recorded data.
 */

import type {
  Change,
  ChangeFile,
  FileGroup,
  OtherFile,
  Project,
  SearchMatchLocation,
  SearchMatchSource,
  SearchResult,
  Spec,
  SpecDelta,
} from '../shared/types.js';

interface SearchableFileGroup extends Pick<FileGroup, 'name'> {
  files: Pick<ChangeFile, 'name' | 'path' | 'content'>[];
}

export interface SearchableChange extends Pick<Change, 'name' | 'path' | 'isArchived'> {
  fileGroups: SearchableFileGroup[];
  otherFiles: Pick<OtherFile, 'name' | 'path' | 'content'>[];
  specDeltas: Pick<SpecDelta, 'capability' | 'content'>[];
}

/** The part of the parsed data the search reads. */
export interface SearchableData {
  project: Pick<Project, 'name' | 'path' | 'content'>;
  specs: Pick<Spec, 'name' | 'path' | 'specContent'>[];
  changes: { active: SearchableChange[]; archived: SearchableChange[] };
}

interface SearchableDocument {
  type: SearchResult['type'];
  name: string;
  path: string;
  content: string | null;
  matchLocation?: SearchMatchLocation;
  metadata: Array<{
    source: Exclude<SearchMatchSource, 'content'>;
    searchValue: string;
    previewValue: string;
  }>;
}

const CHANGE_GROUP_ORDER = ['proposal', 'design', 'tasks', 'specs'];

/**
 * Search across all OpenSpec content
 */
export function searchOpenSpec(data: SearchableData, query: string): SearchResult[] {
  const results: SearchResult[] = [];
  const normalizedQuery = normalizeSearchText(query);

  const projectResult = searchDocument(
    {
      type: 'project',
      name: data.project.name,
      path: data.project.path,
      content: data.project.content,
      metadata: [
        {
          source: 'path',
          searchValue: [data.project.path, 'openspec/config.yaml'].join('\n'),
          previewValue: 'openspec/config.yaml',
        },
      ],
    },
    normalizedQuery
  );

  if (projectResult) {
    results.push(projectResult);
  }

  for (const spec of data.specs) {
    const specResult = searchDocument(
      {
        type: 'spec',
        name: spec.name,
        path: spec.path,
        content: spec.specContent,
        metadata: [
          {
            source: 'path',
            searchValue: [spec.path, `openspec/specs/${spec.name}/spec.md`].join('\n'),
            previewValue: `openspec/specs/${spec.name}/spec.md`,
          },
        ],
      },
      normalizedQuery
    );

    if (specResult) {
      results.push(specResult);
    }
  }

  const allChanges = [...data.changes.active, ...data.changes.archived];
  for (const change of allChanges) {
    const changeResult = searchChange(change, normalizedQuery);

    if (changeResult) {
      results.push(changeResult);
    }
  }

  return results;
}

function searchDocument(document: SearchableDocument, normalizedQuery: string): SearchResult | null {
  const content = document.content ?? '';

  if (content.length > 0 && normalizeSearchText(content).includes(normalizedQuery)) {
    return {
      type: document.type,
      name: document.name,
      path: document.path,
      excerpt: getExcerpt(content, normalizedQuery),
      matchLine: findMatchLine(content, normalizedQuery),
      matchSource: 'content',
      matchLocation: document.matchLocation,
    };
  }

  if (normalizeSearchText(document.name).includes(normalizedQuery)) {
    return {
      type: document.type,
      name: document.name,
      path: document.path,
      excerpt: document.name,
      matchLine: 0,
      matchSource: 'name',
    };
  }

  const metadataMatch = document.metadata.find((candidate) =>
    normalizeSearchText(candidate.searchValue).includes(normalizedQuery)
  );

  if (!metadataMatch) {
    return null;
  }

  return {
    type: document.type,
    name: document.name,
    path: document.path,
    excerpt: metadataMatch.previewValue,
    matchLine: 0,
    matchSource: metadataMatch.source,
  };
}

function searchChange(change: SearchableChange, normalizedQuery: string): SearchResult | null {
  const relativeChangePath = change.isArchived
    ? `openspec/changes/archive/${change.name}`
    : `openspec/changes/${change.name}`;

  const sortedFileGroups = [...change.fileGroups].sort((a, b) => compareChangeGroupOrder(a, b));
  const metadataCandidates: SearchableDocument['metadata'] = [
    {
      source: 'path',
      searchValue: [change.path, relativeChangePath].join('\n'),
      previewValue: relativeChangePath,
    },
  ];

  for (const group of sortedFileGroups) {
    for (const file of group.files) {
      const contentResult = searchDocument(
        {
          type: 'change',
          name: change.name,
          path: change.path,
          content: file.content ?? null,
          matchLocation: group.files.length > 1
            ? { fileGroupName: group.name, fileName: file.name }
            : { fileGroupName: group.name },
          metadata: [],
        },
        normalizedQuery,
      );

      if (contentResult) {
        return contentResult;
      }

      metadataCandidates.push(
        {
          source: 'name',
          searchValue: file.name,
          previewValue: file.name,
        },
        {
          source: 'path',
          searchValue: [file.path, `${relativeChangePath}/${file.path}`].join('\n'),
          previewValue: `${relativeChangePath}/${file.path}`,
        },
      );
    }
  }

  for (const otherFile of change.otherFiles) {
    const contentResult = searchDocument(
      {
        type: 'change',
        name: change.name,
        path: change.path,
        content: otherFile.content,
        matchLocation: {
          otherFilePath: otherFile.path,
        },
        metadata: [],
      },
      normalizedQuery,
    );

    if (contentResult) {
      return contentResult;
    }

    metadataCandidates.push(
      {
        source: 'name',
        searchValue: otherFile.name,
        previewValue: otherFile.name,
      },
      {
        source: 'path',
        searchValue: [otherFile.path, `${relativeChangePath}/${otherFile.path}`].join('\n'),
        previewValue: `${relativeChangePath}/${otherFile.path}`,
      },
    );
  }

  for (const delta of change.specDeltas) {
    const relativeSpecDeltaPath = `${relativeChangePath}/specs/${delta.capability}/spec.md`;
    const contentResult = searchDocument(
      {
        type: 'change',
        name: change.name,
        path: change.path,
        content: delta.content,
        matchLocation: {
          specDeltaCapability: delta.capability,
        },
        metadata: [],
      },
      normalizedQuery,
    );

    if (contentResult) {
      return contentResult;
    }

    metadataCandidates.push(
      {
        source: 'name',
        searchValue: delta.capability,
        previewValue: delta.capability,
      },
      {
        source: 'path',
        searchValue: relativeSpecDeltaPath,
        previewValue: relativeSpecDeltaPath,
      },
    );
  }

  if (normalizeSearchText(change.name).includes(normalizedQuery)) {
    return {
      type: 'change',
      name: change.name,
      path: change.path,
      excerpt: change.name,
      matchLine: 0,
      matchSource: 'name',
    };
  }

  const metadataMatch = metadataCandidates.find((candidate) =>
    normalizeSearchText(candidate.searchValue).includes(normalizedQuery),
  );

  if (!metadataMatch) {
    return null;
  }

  return {
    type: 'change',
    name: change.name,
    path: change.path,
    excerpt: metadataMatch.previewValue,
    matchLine: 0,
    matchSource: metadataMatch.source,
  };
}

function compareChangeGroupOrder(a: SearchableFileGroup, b: SearchableFileGroup): number {
  const orderDiff = changeGroupSortIndex(a.name) - changeGroupSortIndex(b.name);
  if (orderDiff !== 0) {
    return orderDiff;
  }

  return a.name.localeCompare(b.name);
}

function changeGroupSortIndex(name: string): number {
  const lower = name.toLowerCase();

  for (let index = 0; index < CHANGE_GROUP_ORDER.length; index += 1) {
    if (lower.includes(CHANGE_GROUP_ORDER[index])) {
      return index;
    }
  }

  return CHANGE_GROUP_ORDER.length;
}

function normalizeSearchText(value: string): string {
  return value.toLowerCase().replaceAll('\\', '/');
}

/**
 * Find the line number of first match
 */
function findMatchLine(content: string, query: string): number {
  const lowerContent = content.toLowerCase();
  const index = lowerContent.indexOf(query);
  if (index === -1) return 0;

  const beforeMatch = content.substring(0, index);
  return beforeMatch.split('\n').length;
}

/**
 * Get an excerpt around the match
 */
function getExcerpt(content: string, query: string): string {
  const lowerContent = content.toLowerCase();
  const index = lowerContent.indexOf(query);
  if (index === -1) return content.substring(0, 100) + '...';

  const start = Math.max(0, index - 50);
  const end = Math.min(content.length, index + query.length + 50);

  let excerpt = content.substring(start, end);
  if (start > 0) excerpt = '...' + excerpt;
  if (end < content.length) excerpt = excerpt + '...';

  return excerpt.replace(/\n/g, ' ');
}
