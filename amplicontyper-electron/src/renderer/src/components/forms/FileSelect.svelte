<script lang="ts">
  import { Button } from "$lib/shadcn/ui/button";
  import * as Tooltip from "$lib/shadcn/ui/tooltip";
  import { X } from "@lucide/svelte";
  import type { FileDialogFilters } from "../../../../shared/types";

  let {
    title,
    id,
    save, // set to true if selecting an output file to be created, rather than an existing file or folder
    selectFolder,
    filters,
    allowClear,
    onchange,
    value = $bindable()
  }: {
    title: string;
    id: string;
    selectFolder: boolean;
    save: boolean;
    filters?: FileDialogFilters;
    allowClear?: boolean;
    onchange: () => void;
    value: string;
  } = $props();

  const updateValue = (newValue: string): void => {
    value = newValue;
    if (onchange) {
      onchange();
    }
  };

  const showDialog = async (): Promise<void> => {
    let selected;
    if (save) {
      selected = await window.api.showSaveFileDialog({
        title,
        filters,
        defaultPath: value
      });
    } else {
      selected = await window.api.showOpenFileDialog({
        title,
        selectFolder,
        filters,
        defaultPath: value
      });
    }
    if (selected !== null) {
      updateValue(selected);
    }
  };

  let placeholder = $derived(selectFolder ? "No folder chosen" : "No file chosen");
</script>

<div id={`${id}-container`} class="flex">
  <Button {id} class="rounded-r-none border-0" onclick={showDialog}
    >{selectFolder ? "Choose folder" : save ? "Choose file name" : "Choose file"}</Button
  >
  <div
    data-testid={`${id}-value`}
    class="inline-block border border-input rounded-lg px-2.5 py-1 text-base w-full min-w-0 rounded-l-none border-l-0 text-sm font-light"
  >
    {value || placeholder}
    {#if allowClear && value}
      <Tooltip.Root>
        <Tooltip.Trigger class="float-right ml-2">
          <Button
            variant="ghost"
            size="xs"
            class="float-right"
            onclick={() => {
              updateValue("");
            }}
            aria-label="Clear value"
          >
            <X strokeWidth={3}></X>
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>
          <p>Clear value</p>
        </Tooltip.Content>
      </Tooltip.Root>
    {/if}
  </div>
</div>
