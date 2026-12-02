<script setup lang="ts">
export type Page = "home" | "draw" | "timelapses" | "community" | "references";

defineProps<{ current: Page; username: string; locked?: boolean; references?: boolean }>();
const emit = defineEmits<{ navigate: [page: Page]; help: []; signOut: [] }>();

const pages: { id: Page; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "draw", label: "Draw" },
  { id: "timelapses", label: "My artworks" },
  { id: "community", label: "Community" },
];
const leaveTitle = "Finish saving this artwork before leaving.";
</script>

<template>
  <header class="nav">
    <button class="wordmark" aria-label="Redraw home" :disabled="locked" :title="locked ? leaveTitle : 'Redraw home'" @click="emit('navigate', 'home')">redraw<svg class="pencil" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 15 12-12 5 5L9 20l-7 2Z M13 6l5 5 M4 15l5 5 M3 19l2 2" /></svg></button>
    <nav aria-label="Main">
      <ul>
        <li v-for="page in pages" :key="page.id">
          <button class="tab" :data-label="page.label" :class="{ active: current === page.id }" :aria-current="current === page.id ? 'page' : undefined" :disabled="locked && current !== page.id" :title="locked && current !== page.id ? leaveTitle : undefined" @click="emit('navigate', page.id)">{{ page.label }}</button>
        </li>
      </ul>
    </nav>
    <div class="actions">
      <button v-if="references" class="quiet" data-label="References" :class="{ current: current === 'references' }" :disabled="locked" :title="locked ? leaveTitle : undefined" :aria-current="current === 'references' ? 'page' : undefined" @click="emit('navigate', 'references')">References</button>
      <button class="quiet" @click="emit('help')">Help</button>
      <span class="me" :title="`Signed in as ${username}`">{{ username }}</span>
      <button class="quiet" :disabled="locked" :title="locked ? leaveTitle : undefined" @click="emit('signOut')">Sign out</button>
    </div>
  </header>
</template>

<style scoped>
.nav { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 28px; padding: 12px 28px; border-bottom: 1px solid #dfe2d8; background: #fcfcf8; color: #27372d; font-family: "Avenir Next", Avenir, "Segoe UI", sans-serif; }
button { font: inherit; cursor: pointer; border: 1px solid #d5dcc7; border-radius: 8px; background: white; color: inherit; padding: 8px 14px; min-height: 40px; font-size: 13px; }
button:disabled { cursor: not-allowed; opacity: 0.45; }
button:focus-visible { outline: 2px solid #567b8a; outline-offset: 3px; }
.wordmark { display: inline-flex; align-items: center; gap: 3px; font-family: Georgia, serif; font-size: 25px; font-weight: 400; letter-spacing: 0; background: none; border: 0; padding: 0; }
.pencil { width: 0.82em; height: 0.82em; flex: none; fill: none; stroke: #929a77; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
ul { list-style: none; display: flex; gap: 4px; margin: 0; padding: 0; }
.tab { border: 0; border-bottom: 2px solid transparent; border-radius: 0; background: none; padding: 10px 12px; color: #70776e; font-size: 14px; white-space: nowrap; }
.tab:hover { color: #27372d; }
.tab.active { color: #27372d; border-bottom-color: #465a3d; font-weight: 600; }
/* The bold copy is invisible and keeps each button as wide as its selected label, so neighbors do not shift. */
.tab::after, .quiet[data-label]::after { content: attr(data-label); display: block; font-weight: 600; height: 0; overflow: hidden; visibility: hidden; white-space: nowrap; pointer-events: none; }
.actions { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.quiet { background: none; border-color: transparent; color: #57605a; }
.quiet:hover, .quiet.current { border-color: #d5dcc7; }
.quiet.current { font-weight: 600; color: #27372d; }
.me { font-size: 13px; padding: 0 4px; max-width: 14ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 760px) {
  .nav { padding: 10px 16px; gap: 6px 12px; }
  nav { order: 3; width: 100%; overflow-x: auto; }
  .actions { gap: 4px; }
  .me { display: none; }
}
</style>
