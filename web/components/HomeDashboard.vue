<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { easternWeek, easternWeekDeadline } from "../../src/practice/week.ts";
import { api } from "../client.ts";
import CommunityFeed from "./CommunityFeed.vue";
import CoverageCard from "./CoverageCard.vue";

defineProps<{ username: string }>();
const emit = defineEmits<{ practice: []; timelapses: []; artists: [] }>();

const streak = ref<number | null>(null);
const lastActivePeriod = ref<number | null>(null);
const streakError = ref("");
const now = ref(Date.now());
let disposed = false;

/** Days, then hours, then minutes. A remaining minute is never shown as zero. */
function remainingLabel(ms: number) {
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const unit = (count: number, name: string) => `${count} ${name}${count === 1 ? "" : "s"}`;
  if (ms >= day) return unit(Math.ceil(ms / day), "day");
  if (ms >= hour) return unit(Math.ceil(ms / hour), "hour");
  return unit(Math.max(1, Math.ceil(ms / minute)), "minute");
}

const hint = computed(() => {
  if (streak.value === null || lastActivePeriod.value === null) return "";
  const instant = now.value;
  const amount = remainingLabel(Math.max(0, easternWeekDeadline({ instant }) - instant));
  return lastActivePeriod.value === easternWeek({ instant })
    ? `Nice job practicing! Check back in ${amount} to continue your streak.`
    : `Practice within the next ${amount} to keep it going!`;
});

async function loadStreak() {
  streakError.value = "";
  try {
    const result = await api.streaks.current();
    if (disposed) return;
    if ("error" in result) throw new Error(result.error === "UNAUTHORIZED" ? "Your session ended. Sign in again." : "Could not load your streak.");
    streak.value = result.streakCount;
    lastActivePeriod.value = result.lastActivePeriod;
  } catch (cause) {
    if (!disposed) streakError.value = cause instanceof Error ? cause.message : "Could not load your streak.";
  }
}

function tick() { now.value = Date.now(); }
function onVisible() { if (document.visibilityState === "visible") tick(); }
let timer = 0;
onMounted(() => {
  void loadStreak();
  timer = window.setInterval(tick, 10_000);
  document.addEventListener("visibilitychange", onVisible);
});
onBeforeUnmount(() => {
  disposed = true;
  window.clearInterval(timer);
  document.removeEventListener("visibilitychange", onVisible);
});
</script>

<template>
  <main class="home">
    <section class="hero" aria-labelledby="hero-title">
      <h1 id="hero-title" class="visually-hidden">Home</h1>
      <div class="practice-block">
        <p class="greeting">Welcome back, {{ username }}.</p>
        <button class="practice" @click="emit('practice')">Start Daily Practice</button>
      </div>
      <div class="side">
        <div class="streak" aria-labelledby="streak-title" role="group">
          <p id="streak-title" class="label">Weekly streak</p>
          <p v-if="streakError" class="error" role="alert">{{ streakError }} <button class="retry" @click="loadStreak">Retry</button></p>
          <template v-else>
            <p class="count" aria-live="polite"><strong :class="{ pending: streak === null }">{{ streak ?? 0 }}</strong> <span class="unit">{{ streak === 1 ? "week" : "weeks" }}</span></p>
            <p class="hint">
              <span class="hint-sizer" aria-hidden="true">Nice job practicing! Check back in 59 minutes to continue your streak.</span>
              <span :class="{ pending: !hint }">{{ hint }}</span>
            </p>
          </template>
        </div>
        <CoverageCard />
      </div>
    </section>

    <div class="below">
      <CommunityFeed :username="username" @timelapses="emit('timelapses')" @artists="emit('artists')" />
    </div>
  </main>
</template>

<style scoped>
.home { min-height: calc(100dvh - 65px); background: #f3f5ee; color: #27372d; font-family: "Avenir Next", Avenir, "Segoe UI", sans-serif; }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
/* The first screen holds only practice and the streak; the feed starts below it. */
.hero { min-height: min(62dvh, 560px); max-width: 860px; margin: auto; padding: 48px 28px; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 48px; }
.practice-block { display: grid; gap: 24px; justify-items: start; }
.greeting { margin: 0; font-family: Georgia, serif; font-size: 36px; line-height: 1.2; }
button { font: inherit; cursor: pointer; border: 1px solid #d5dcc7; border-radius: 8px; background: white; color: inherit; }
button:focus-visible { outline: 2px solid #567b8a; outline-offset: 3px; }
.practice { background: #465a3d; color: white; border-color: #465a3d; font-size: 20px; padding: 20px 40px; min-height: 64px; border-radius: 14px; box-shadow: 0 8px 24px rgba(70, 90, 61, 0.22); }
.practice:hover { background: #3c4e34; }
.side { width: 300px; display: grid; gap: 16px; }
.streak { padding: 24px 28px; background: white; border: 1px solid #dfe2d8; border-radius: 16px; display: grid; gap: 6px; text-align: center; }
.label { margin: 0; font-family: Georgia, serif; font-weight: 400; font-size: 20px; color: #27372d; }
.count { margin: 0; font-size: 16px; color: #57605a; }
.count strong { display: block; font-family: Georgia, serif; font-size: 64px; font-weight: 400; line-height: 1.1; font-variant-numeric: tabular-nums; color: #465a3d; }
.count strong.pending { visibility: hidden; }
.unit { display: inline-block; }
.unit::before { content: "weeks"; display: block; height: 0; overflow: hidden; visibility: hidden; }
.hint { display: grid; margin: 0; max-width: 24ch; justify-self: center; color: #70776e; font-size: 12px; line-height: 1.5; }
.hint > span { grid-area: 1 / 1; }
.hint-sizer, .hint .pending { visibility: hidden; }
.error { margin: 0; color: #88492d; font-size: 13px; }
.retry { padding: 6px 12px; font-size: 12px; }
.below { max-width: 680px; margin: auto; padding: 32px 28px 64px; border-top: 1px solid #dfe2d8; }
@media (max-width: 760px) {
  .hero { grid-template-columns: 1fr; min-height: 0; padding: 32px 16px; gap: 28px; }
  .greeting { font-size: 28px; }
  .practice { width: 100%; }
  .practice-block { justify-items: stretch; }
  .side { width: 100%; }
  .below { padding: 24px 16px 48px; }
}
</style>
