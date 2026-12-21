<script>
  import * as Tooltip from "$lib/shadcn/ui/tooltip";
  import FormField from "../../../../../src/renderer/src/components/forms/FormField.svelte";

  let { error, help, class: className, labelFor } = $props();
</script>

<Tooltip.Provider>
  <FormField label="Test Label" {labelFor} {error} {help} class={className}>
    <input id="test-input" type="text" name="test-input" />
  </FormField>
</Tooltip.Provider>
