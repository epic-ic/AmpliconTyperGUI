<script lang="ts">
  import { onMount } from "svelte";
  import githubLogo from "../assets/github-logo.svg";
  import type { AmpliconTyperVersions } from "../../../shared/types";
  import { ampliconTyperAPI } from "$lib/ampliconTyperAPI.svelte";

  let versions: AmpliconTyperVersions | null = $state(null);

  onMount(async () => {
    versions = await ampliconTyperAPI.ampliconTyperVersions();
  });

  const githubRepos = [
    { name: "AmpliconTyper", url: "https://github.com/AntonS-bio/AmpliconTyper" },
    { name: "AmpliconTyperGUI", url: "https://github.com/epic-ic/AmpliconTyperGUI" }
  ];
</script>

<!-- TODO:
 AT version
-->

<div class="container mx-auto">
  <div id="scrolling-container" class="max-h-[calc(100vh-10rem)] overflow-y-auto p-4 space-y-4">
    <h1 class="mb-4" data-testid="about-header">About AmpliconTyper</h1>
    <div data-testid="versions" class="text-xl">
      <p>AmpliconTyperGUI v{versions?.ampliconTyperGUI}</p>
    </div>
    <p>
      AmpliconTyperGUI is the graphical user interface for the AmpliconTyper tool for genotyping
      Oxford Nanopore amplicon sequencing data. AmpliconTyperGUI supports read classification only -
      model training must be done using the AmpliconTyper command-line tool.
    </p>
    <p>
      If you used this tool and found it useful, please cite "AmpliconTyper - tool for analysing ONT
      multiplex PCR data from environmental and other complex sources" with DOI <a
        target="_blank"
        class="text-blue-600"
        href="https://doi.org/10.1099/mgen.0.001421">10.1101/2025.01.30.635642</a
      >
    </p>
    <p>
      This is open-source software.
      {#each githubRepos as repo (repo.name)}
        <div class="flex space-x-2 mt-1">
          <img class="w-[24px]" src={githubLogo} alt="GitHub logo" />
          <!-- eslint-disable svelte/no-navigation-without-resolve -->
          <a target="_blank" class="text-blue-600" href={repo.url}
            >GitHub repository for {repo.name}</a
          >
        </div>
      {/each}
    </p>
    <p>
      AmpliconTyper is developed by Anton Spadar of London School of Hygiene & Tropical Medicine.
    </p>
    <p>
      AmpliconTyperGUI is developed by the RESIDE team at the Department of Infectious Disease
      Epidemiology at Imperial College London.
    </p>
  </div>
</div>
