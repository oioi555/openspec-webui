<script lang="ts">
  import { Copy } from '@lucide/svelte';
  import { Button } from '$lib/components/ui/button';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { copyToClipboard } from '$lib/utils';

  // A copy-only command: copying never runs it. Command tokens stay in English.
  interface Props {
    caption: string | null;
    command: string;
    /** Shown on hover, e.g. the full project path of a truncated command. */
    title?: string | null;
  }

  let { caption, command, title = null }: Props = $props();
</script>

<div>
  {#if caption}
    <div class="text-xs text-muted-foreground">{caption}</div>
  {/if}
  <div class="mt-1 flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-2">
    <code class="min-w-0 flex-1 overflow-x-auto text-xs text-primary" title={title ?? undefined}>{command}</code>
    <Button
      variant="ghost"
      size="icon"
      class="size-8 shrink-0 text-muted-foreground hover:text-foreground"
      aria-label={t(m.settings_tools_command_copy_aria, { command })}
      onclick={() => copyToClipboard(command, command)}
    >
      <Copy class="h-4 w-4" />
    </Button>
  </div>
</div>
