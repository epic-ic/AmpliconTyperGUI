<script>
  import * as Tooltip from "$lib/shadcn/ui/tooltip";
  import FileSelect from "../../../../../src/renderer/src/components/forms/FileSelect.svelte";

  let {
    title,
    id,
    save,
    selectFolder,
    filters,
    allowClear,
    onchange,
    value = $bindable()
  } = $props();
</script>

<Tooltip.Provider>
  <FileSelect
    {title}
    {id}
    {save}
    {selectFolder}
    {filters}
    {allowClear}
    {onchange}
    {value}
  ></FileSelect>
</Tooltip.Provider>
