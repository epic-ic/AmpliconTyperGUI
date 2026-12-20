<!-- $lib/components/FormField.svelte -->
<script lang="ts">
  import { Label } from "$lib/shadcn/ui/label";
  import * as Tooltip from "$lib/shadcn/ui/tooltip";
  import { CircleQuestionMark } from "@lucide/svelte";
  import type { Snippet } from "svelte";

  let {
    label,
    help,
    labelFor,
    error,
    children,
    class: className
  }: {
    label: string;
    help: string;
    labelFor?: string;
    error?: string[];
    children: Snippet;
    class?: string;
  } = $props();
</script>

<div
  data-testid={labelFor ? `${labelFor}-container` : ""}
  class={`space-y-2 py-3 ${className ?? ""}`}
>
  {#if help}
    <Tooltip.Root>
      <Tooltip.Trigger class="float-right ml-2">
        <CircleQuestionMark size="16"></CircleQuestionMark>
      </Tooltip.Trigger>
      <Tooltip.Content>
        <p>{help}</p>
      </Tooltip.Content>
    </Tooltip.Root>
  {/if}
  {#if labelFor}
    <Label
      data-testid={`${labelFor}-label`}
      class={["font-light", error && "text-destructive"]}
      for={labelFor}>{label}</Label
    >
  {:else}
    <div class={["font-light", error && "text-destructive"]}>{label}</div>
  {/if}
  {@render children()}
  {#if error}
    <p
      data-testid={labelFor ? `${labelFor}-error` : ""}
      class="field-error text-sm font-medium text-destructive"
    >
      {error[0]}
    </p>
  {/if}
</div>
