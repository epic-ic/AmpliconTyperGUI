<script lang="ts">
  import { z } from "zod";
  import { Button, buttonVariants } from "$lib/shadcn/ui/button";
  import * as Dialog from "$lib/shadcn/ui/dialog";
  import type { AmpliconTyperSettings } from "../../../../shared/types";
  import {settings} from "../../lib/store.svelte";
  import FormField from "../forms/FormField.svelte";
  import {Input} from "$lib/shadcn/ui/input";

  const cpusError = "Value must be between 1 and 4"
  const positiveValueError = "Value must be at least 1";
  const typeError = "Value must be an integer";
  const settingsSchema = z.object({
      cpus: z.int(typeError).gte(1, cpusError).lte(4, cpusError),
      maxSoftClip: z.int(typeError).gte(1, positiveValueError),
      maxReadLengthDifference: z.int(typeError).gte(1, positiveValueError),
  });

  let open = $state(false);
  let draftSettings = $state<AmpliconTyperSettings | null>(null);
  let errors = $state({});

  const onOpenChange = (open: boolean): void => {
    if (open) {
      // Make a copy of the store's settings to edit in the dialog
      // and only save back to store on submit
      draftSettings = { ...settings };
      errors = {};
    }
  };

  const onOpenAutoFocus = (e: Event): void => {
    // On open, prevent focus going to the first
    // help icon and opening the tooltip unnecessarily
    e.preventDefault();
  };

  const validate = (): boolean => {
    const result = settingsSchema.safeParse(draftSettings);
    if (result.success) {
      errors = {};
    }
    else {
      errors = z.treeifyError(result.error).properties || {};
    }
    return result.success;
  };

  const onChange = (): void => {
      validate();
  };

  const onSubmit = (): void => {
    if (validate()) {
        // Form is valid so write settings back to the store
        Object.entries(draftSettings!).forEach(([key, value]) => {
          settings[key] = value;
        });
        open = false;
    }
  };

  const labels = {
    cpus: {
      label: "CPUs",
      help: "Number of CPU cores to use during the run"
    },
    maxSoftClip: {
      label: "Max soft clip",
      help: "Maximum permitted soft-clip (length of read before first and last mapped bases) of mapped read"
    },
    maxReadLengthDifference: {
      label: "Max read length difference",
      help: "Maximum nucleotide difference between mapped portion of read and target amplicon"
    }
  };
</script>

<Dialog.Root bind:open {onOpenChange}>
  <Dialog.Trigger type="button" class={`${buttonVariants({ variant: "outline" })} mt-2`}>
    More settings...
  </Dialog.Trigger>
  <Dialog.Content class="sm:max-w-sm" interactOutsideBehavior="ignore" onOpenAutoFocus={onOpenAutoFocus}>
    <Dialog.Header>
      <Dialog.Title class="font-bold">More settings</Dialog.Title>
      <Dialog.Description>
        These settings are persisted between runs.
      </Dialog.Description>
    </Dialog.Header>
      <FormField
              label={labels.cpus.label}
              help={labels.cpus.help}
              error={errors.cpus?.errors}
              labelFor="cpus-field"
      >
        <Input
                id="cpus-field"
                type="number"
                min="1"
                max="4"
                onchange={onChange}
                bind:value={draftSettings.cpus}
        ></Input>
      </FormField>
      <FormField
              label={labels.maxSoftClip.label}
              help={labels.maxSoftClip.help}
              error={errors.maxSoftClip?.errors}
              labelFor="max-soft-clip-field"
      >
        <Input
                id="max-soft-clip-field"
                type="number"
                min="1"
                onchange={onChange}
                bind:value={draftSettings.maxSoftClip}
        ></Input>
      </FormField>
      <FormField
              label={labels.maxReadLengthDifference.label}
              help={labels.maxReadLengthDifference.help}
              error={errors.maxReadLengthDifference?.errors}
              labelFor="max-read-length-diff-field"
      >
        <Input
                id="max-read-length-diff-field"
                type="number"
                min="1"
                onchange={onChange}
                bind:value={draftSettings.maxReadLengthDifference}
        ></Input>
      </FormField>
      <Dialog.Footer>
        <Button onclick={onSubmit}>OK</Button>
        <Dialog.Close type="button" class={buttonVariants({ variant: "outline" })}>
          Cancel
        </Dialog.Close>
      </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
