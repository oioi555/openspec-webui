<script lang="ts">
  import { demoTexts } from './texts';

  const INSTALL_URL = 'https://github.com/oioi555/openspec-webui#install';

  let texts = $derived(demoTexts());
</script>

<div class="flex shrink-0 items-center gap-3 border-b border-border bg-primary/10 px-3 py-1.5 text-sm">
  <span class="shrink-0 rounded-full border border-primary/30 bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
    {texts.label}
  </span>
  <p class="min-w-0 flex-1 text-foreground">{texts.hint}</p>
  <a
    class="shrink-0 font-medium text-primary underline underline-offset-4 transition-opacity hover:opacity-85"
    href={INSTALL_URL}
    target="_blank"
    rel="noreferrer"
  >
    {texts.install}
  </a>
</div>
