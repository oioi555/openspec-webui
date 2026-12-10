<script lang="ts">
  import { onMount } from 'svelte';
  import { ArrowUp } from '@lucide/svelte';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { openLocalFile, openLocalFileLabel } from '$lib/localFileActions';
  import { gitStatusStore } from '$lib/state/gitStatus.svelte.ts';
  import { gitFilePath, splitGitPath } from '$lib/state/gitStatusCore';
  import type { GitChangeKind, GitFileChange, GitStatusResponse } from '$lib/types/api';
  import { cn, formatDate } from '$lib/utils';

  interface Props {
    git: GitStatusResponse;
    /** Called after a file was chosen, e.g. to close the narrow overlay. */
    onNavigate?: () => void;
  }

  let { git, onNavigate }: Props = $props();

  // Polls for as long as the section is on screen.
  onMount(() => gitStatusStore.watch());

  const repository = $derived(git.kind === 'repository' ? git : null);

  const KINDS: Record<GitChangeKind, { letter: string; tone: string; label: typeof m.git_kind_added }> = {
    added: { letter: 'A', tone: 'text-success', label: m.git_kind_added },
    modified: { letter: 'M', tone: 'text-warning', label: m.git_kind_modified },
    deleted: { letter: 'D', tone: 'text-danger', label: m.git_kind_deleted },
    renamed: { letter: 'R', tone: 'text-info', label: m.git_kind_renamed },
    conflicted: { letter: '!', tone: 'text-danger', label: m.git_kind_conflicted },
    untracked: { letter: 'U', tone: 'text-success', label: m.git_kind_untracked },
  };

  function openFile(root: string, path: string) {
    onNavigate?.();
    openLocalFile(gitFilePath(root, path));
  }

  const groupLabelClass =
    'flex shrink-0 items-center justify-between gap-2 border-b border-border/50 bg-secondary/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground';
  const noteClass = 'shrink-0 px-3 py-2 text-xs text-muted-foreground';
  const fileClass = 'flex w-full min-w-0 items-center gap-2 px-3 py-1 text-left text-xs text-muted-foreground';
</script>

{#snippet fileRow(file: GitFileChange)}
  {@const kind = KINDS[file.kind]}
  {@const parts = splitGitPath(file.path)}
  <span class={cn('w-3 shrink-0 text-center font-mono font-semibold', kind.tone)} role="img" aria-label={t(kind.label)}>{kind.letter}</span>
  <span class={cn('max-w-full shrink-0 truncate text-foreground', file.kind === 'deleted' && 'line-through')}>{parts.name}</span>
  <span class="min-w-0 flex-1 truncate text-[11px]">{parts.directory}</span>
{/snippet}

{#if !repository}
  <p class={noteClass}>{t(m.git_unavailable)}</p>
{:else}
  {#if repository.commits.length > 0}
    <div class={groupLabelClass}>{t(m.git_commits)}</div>
    <ul class="shrink-0 border-b border-border/50 py-1" data-testid="git-commits">
      {#each repository.commits as commit (commit.hash)}
        <li class="flex min-w-0 items-center gap-2 px-3 py-1 text-xs text-muted-foreground" title={`${commit.hash} ${commit.subject}`}>
          <span class="min-w-0 flex-1 truncate text-foreground">{commit.subject}</span>
          {#if commit.unpushed}
            <span class="inline-flex shrink-0 text-warning" role="img" title={t(m.git_unpushed)} aria-label={t(m.git_unpushed)}>
              <ArrowUp class="h-3 w-3" />
            </span>
          {/if}
          <span class="shrink-0 tabular-nums">{formatDate(commit.date).slice(5, 10)}</span>
        </li>
      {/each}
    </ul>
  {/if}

  <div class={groupLabelClass}>
    <span>{t(m.git_uncommitted)}</span>
    <span class="tabular-nums">{repository.fileCount}</span>
  </div>
  {#if repository.files.length === 0}
    <p class={noteClass}>{t(m.git_clean)}</p>
  {:else}
    <!-- Takes the height the panel has left and scrolls within it. -->
    <ul class="min-h-0 overflow-y-auto py-1" data-testid="git-files">
      {#each repository.files as file (file.path)}
        {@const title = `${t(KINDS[file.kind].label)}: ${file.path}`}
        <li>
          {#if file.kind === 'deleted'}
            <div class={fileClass} {title}>{@render fileRow(file)}</div>
          {:else}
            <button
              type="button"
              class={cn(fileClass, 'transition-colors hover:bg-secondary/70 hover:text-foreground')}
              title={`${title}\n${openLocalFileLabel()}`}
              onclick={() => openFile(repository.root, file.path)}
            >
              {@render fileRow(file)}
            </button>
          {/if}
        </li>
      {/each}
    </ul>
    {#if repository.files.length < repository.fileCount}
      <p class={noteClass}>{t(m.git_files_shown, { shown: repository.files.length, total: repository.fileCount })}</p>
    {/if}
  {/if}
{/if}
