<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { parseStroke, type Stroke } from "../../src/drawing/stroke.ts";
import { api } from "../client.ts";
import TimelapsePlayer from "./TimelapsePlayer.vue";
import ShareToggle from "./ShareToggle.vue";

defineProps<{ username: string }>();
const emit = defineEmits<{ practice: [] }>();
const recordings = ref<{ index: number; count: number; createdAt: number; fundamental: string | null }[]>([]);
const pictures = ref<Record<number, string>>({});
const loading = ref(false);
const more = ref(true);
const error = ref("");
const selected = ref<number | null>(null);
const strokes = ref<Stroke[]>([]);
const opening = ref(false);
const playbackError = ref("");
let request = 0;
let disposed = false;

async function loadMore() {
  if (loading.value) return;
  loading.value = true;
  error.value = "";
  try {
    const result = await api.canvas.timelapses({ after: recordings.value.at(-1)?.index ?? 0 });
    if ("error" in result) throw new Error(result.error === "UNAUTHORIZED" ? "Your session ended. Sign in again to see your artworks." : "Could not load your artworks. Try again.");
    if (disposed) return;
    recordings.value.push(...result.page.recordings);
    more.value = result.page.recordings.length === 20;
    void loadPictures(result.page.recordings.map((recording) => recording.index));
  } catch (cause) { error.value = cause instanceof Error ? cause.message : "Could not load your artworks."; }
  finally { loading.value = false; }
}

async function loadPictures(indices: number[]) {
  await Promise.all(indices.map(async (index) => {
    try {
      const result = await api.canvas.picture({ index });
      if (disposed || "error" in result || !result.found || result.image.length === 0) return;
      pictures.value[index] = result.image;
    } catch { /* A missing picture leaves the row without a thumbnail. */ }
  }));
}

async function open(index: number) {
  const current = ++request;
  selected.value = index;
  opening.value = true;
  playbackError.value = "";
  strokes.value = [];
  try {
    let after = 0;
    const collected: Stroke[] = [];
    for (;;) {
      const result = await api.canvas.timelapse({ index, after });
      if (disposed || current !== request) return;
      if ("error" in result) throw new Error("Could not load this artwork. Try again.");
      if (!result.found) throw new Error("This artwork is unavailable.");
      for (const update of result.updates) {
        const stroke = parseStroke(update.change);
        if (!stroke) throw new Error("This artwork uses an unsupported format.");
        collected.push(stroke);
        after = update.sequence;
      }
      if (result.updates.length < 50) break;
    }
    strokes.value = collected;
  } catch (cause) {
    if (current === request) playbackError.value = cause instanceof Error ? cause.message : "Could not load this artwork.";
  } finally { if (current === request) opening.value = false; }
}

const date = (timestamp: number) => new Date(timestamp).toLocaleString();
const practiceTitle = (fundamental: string | null) => {
  const name = fundamental?.trim() ?? "";
  if (!name) return "Misc. practice";
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} practice`;
};
const selectedRecording = computed(() => recordings.value.find((recording) => recording.index === selected.value) ?? null);
const selectedTitle = computed(() => practiceTitle(selectedRecording.value?.fundamental ?? null));
onMounted(loadMore);
onBeforeUnmount(() => { disposed = true; request++; });
</script>

<template>
  <main class="gallery">
    <div class="content">
      <p v-if="error" class="error" role="alert">{{ error }} <button @click="loadMore">Retry</button></p>
      <div v-if="!loading && !error && !recordings.length" class="empty"><h2>Your first artwork starts with a mark.</h2><p>No artworks created yet.</p><button class="practice" @click="emit('practice')">Start Practicing</button></div>
      <div v-else class="archive">
        <nav aria-label="Saved artworks">
          <ol>
            <li v-for="recording in recordings" :key="recording.index"><button class="recording" :class="{ selected: selected === recording.index }" :aria-pressed="selected === recording.index" @click="open(recording.index)"><img v-if="pictures[recording.index]" alt="" :src="`data:image/webp;base64,${pictures[recording.index]}`"><span class="caption"><strong>{{ practiceTitle(recording.fundamental) }}</strong><time :datetime="new Date(recording.createdAt).toISOString()">{{ date(recording.createdAt) }}</time></span></button></li>
          </ol>
          <p v-if="loading" role="status">Loading artworks…</p>
          <button v-else-if="more && !error" @click="loadMore">Load more</button>
        </nav>
        <section class="preview" aria-label="Selected artwork">
          <div class="panel">
            <div class="reserve" aria-hidden="true"><div class="heading"><div class="name"><h2>Perspective practice</h2><time>12/31/2026, 12:00:00 AM</time></div></div><div class="playback"><div class="frame"></div><div class="controls"></div></div></div>
            <div class="face">
              <template v-if="selected && selectedRecording">
                <div class="heading"><div class="name"><h2>{{ selectedTitle }}</h2><time :datetime="new Date(selectedRecording.createdAt).toISOString()">{{ date(selectedRecording.createdAt) }}</time></div><ShareToggle :key="selected" :index="selected" /></div>
                <p v-if="playbackError" class="error" role="alert">{{ playbackError }} <button @click="open(selected!)">Retry</button></p>
                <div v-else class="playback"><TimelapsePlayer :key="selected" :strokes="strokes" :index="selected" :title="selectedTitle" :loading="opening" /></div>
              </template>
              <p v-else class="choose">Select an artwork to preview it and play its timelapse.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  </main>
</template>

<style scoped>
.gallery { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; background: #f3f5ee; color: #27372d; font-family: "Avenir Next", Avenir, "Segoe UI", sans-serif; }
button { font: inherit; cursor: pointer; border: 1px solid #d5dcc7; border-radius: 8px; background: white; color: inherit; padding: 10px 14px; min-height: 44px; }
button:focus-visible { outline: 2px solid #567b8a; outline-offset: 3px; }
.practice { background: #465a3d; color: white; border-color: #465a3d; font-size: 13px; }
.content { display: flex; flex-direction: column; flex: 1; min-height: 0; width: 100%; max-width: 1240px; margin: 0 auto; padding: 28px 28px 24px; }
h2 { font-family: Georgia, serif; font-weight: 400; margin: 0; font-size: 23px; }
.heading { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 20px; row-gap: 8px; align-items: center; width: 621px; max-width: 100%; margin: 0 0 16px; }
.name { grid-column: 1; grid-row: 1; min-width: 0; }
.name h2 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.25; }
.heading time { display: block; margin-top: 6px; color: #70776e; font-size: 13px; line-height: 1.3; white-space: nowrap; }
.heading :deep(.share) { display: contents; }
.heading :deep(.share button) { grid-column: 2; grid-row: 1; justify-self: end; }
.heading :deep(.share .status) { grid-column: 1 / -1; grid-row: 2; }
.choose, .empty p { color: #70776e; font-size: 14px; line-height: 1.6; }
.choose { margin: auto; max-width: 26em; text-align: center; }
.archive { display: grid; grid-template-columns: 316px minmax(0, 1fr); gap: 32px; flex: 1; min-height: 0; }
nav { min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
ol { list-style: none; margin: 0 0 16px; padding: 0; display: grid; gap: 12px; }
.recording { position: relative; display: block; width: 100%; aspect-ratio: 4 / 3; padding: 0; overflow: hidden; border-color: #c5cebb; background: white; text-align: left; transition: filter 0.16s ease; }
.recording::before { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 40%; background: linear-gradient(transparent, #ffffffe0); pointer-events: none; }
.recording img { display: block; width: 100%; height: 100%; object-fit: contain; }
.recording:hover, .recording:focus-visible { filter: brightness(0.9); }
.recording.selected { border-color: #465a3d; box-shadow: inset 0 0 0 1px #465a3d; }
.caption { position: absolute; left: 12px; right: 12px; bottom: 10px; z-index: 1; display: grid; gap: 2px; color: #1a1a1a; pointer-events: none; }
.caption strong { font-size: 15px; font-weight: 600; }
.caption time { font-size: 12px; color: #5c615c; }
.preview { min-width: 0; min-height: 0; display: flex; align-items: flex-start; }
.panel { display: grid; width: max-content; max-width: 100%; max-height: 100%; background: #fcfcf8; border: 1px solid #d5dcc7; border-radius: 16px; padding: 22px; overflow: auto; overscroll-behavior: contain; }
.reserve, .face { grid-area: 1 / 1; min-width: 0; }
.reserve { visibility: hidden; }
.face { display: flex; flex-direction: column; }
.frame { width: 100%; aspect-ratio: 4 / 3; }
.controls { height: 44px; margin-top: 18px; }
.playback { width: 621px; max-width: 100%; background: #e7eee4; border: 1px solid #d5dcc7; border-radius: 16px; padding: 22px 22px 18px; }
.playback :deep(canvas), .playback :deep(.loading) { border: 1px solid #c5cebb; border-radius: 8px; }
.empty { margin-top: 32px; padding: 36px; border: 1px dashed #bdc6b2; border-radius: 12px; }
.error { color: #88492d; }
@media (max-width: 760px) { .content { padding: 24px 20px; } .archive { grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) minmax(0, 1.2fr); gap: 24px; } ol { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); } .empty { padding: 24px; } }
</style>
