<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '$lib/utils';
  import { getDropdownMenuContext } from './context';
  import { placeMenu, type MenuAlign, type MenuSide } from './menuPlacement';
  import {
    getMenuItems,
    focusFirst,
    handleMenuKeydown,
  } from './menuNavigation';

  type Side = MenuSide;
  type Align = MenuAlign;

  interface Props {
    side?: Side;
    align?: Align;
    class?: string;
    children?: Snippet;
    [key: string]: unknown;
  }


  let { side = 'bottom', align = 'start', class: className = '', children, ...restProps }: Props = $props();
  const dropdownMenu = getDropdownMenuContext();

  let contentElement = $state<HTMLElement | null>(null);
  // Fixed to the window, so no scrolling ancestor can clip the menu or grow a scrollbar for it.
  let position = $state<{ top: number; left: number } | null>(null);

  function place() {
    const trigger = dropdownMenu.getTriggerElement();
    if (!trigger || !contentElement) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    position = placeMenu(trigger.getBoundingClientRect(), contentElement.getBoundingClientRect(), viewport, side, align);
  }

  $effect(() => {
    if (!dropdownMenu.isOpen() || !contentElement) {
      position = null;
      return;
    }
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  });

  $effect(() => {
    dropdownMenu.setContentElement(contentElement);
  });

  // Focus the first enabled menuitem after the content mounts.
  // Uses a microtask so the DOM is fully rendered before querying.
  $effect(() => {
    if (!dropdownMenu.isOpen() || !contentElement) return;

    const frame = requestAnimationFrame(() => {
      if (!contentElement) return;
      const items = getMenuItems(contentElement);
      if (items.length > 0) {
        focusFirst(items);
      } else {
        // No focusable items — make content itself focusable for keyboard users.
        contentElement.tabIndex = -1;
        contentElement.focus();
      }
    });

    return () => cancelAnimationFrame(frame);
  });

  function closeAndReturnFocus() {
    const trigger = dropdownMenu.getTriggerElement();
    dropdownMenu.setOpen(false);
    // Return focus to trigger after the DOM updates.
    requestAnimationFrame(() => {
      trigger?.focus();
    });
  }

  function handleWindowPointerdown(event: PointerEvent) {
    if (!dropdownMenu.isOpen()) {
      return;
    }

    const target = event.target;

    if (!(target instanceof Node)) {
      return;
    }

    const triggerElement = dropdownMenu.getTriggerElement();

    if (contentElement?.contains(target) || triggerElement?.contains(target)) {
      return;
    }

    closeAndReturnFocus();
  }

  function handleContentKeydown(event: KeyboardEvent) {
    if (!contentElement) return;

    const result = handleMenuKeydown(event, contentElement);

    if (result === 'escape') {
      event.preventDefault();
      closeAndReturnFocus();
    }
  }
</script>

<svelte:window onpointerdown={handleWindowPointerdown} />

{#if dropdownMenu.isOpen()}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    bind:this={contentElement}
    {...restProps}
    role="menu"
    onkeydown={handleContentKeydown}
    class={cn(
      'fixed z-50 min-w-40 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg',
      className,
    )}
    style={position ? `top: ${position.top}px; left: ${position.left}px;` : 'top: 0; left: 0; visibility: hidden;'}
  >
    {@render children?.()}
  </div>
{/if}
