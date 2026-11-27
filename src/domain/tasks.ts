// src/domain/tasks.ts
import type { LevelId } from './levels';
import { COMMUNITY_FEATURED, COMMUNITY_TASKS } from './taskPacks';

export type TaskType = 'recharge' | 'contact' | 'voice' | 'camera' | 'broadcast' | 'stage';

export const TASK_XP: Record<TaskType, number> = {
  recharge: 5,
  contact: 10,
  voice: 15,
  camera: 20,
  broadcast: 40,
  stage: 80,
};

export interface Task {
  /** Also the i18n key suffix: `tasks.<id>`. */
  id: string;
  type: TaskType;
  /** Levels this task is offered at. Empty for recharge tasks (offered to every task-eligible level). */
  levels: readonly LevelId[];
  /** Set for the user's own tasks; built-in tasks are translated via `tasks.<id>`. */
  customText?: string;
  /** Overrides the type's XP (level tasks). */
  xp?: number;
  /** GitHub username of the community member who suggested an accepted task. */
  suggestedBy?: string;
}

/** XP a task is worth before any weekly bonus. */
export const taskXp = (task: Task): number => task.xp ?? TASK_XP[task.type];

/** Weekly tasks are worth double. */
export const WEEKLY_MULTIPLIER = 2;
export const LEVEL_TASK_XP = 100;

/**
 * One defining milestone per level ("level task"). Finishing it is the clearest
 * sign the level is mastered. Translated via `tasks.<id>`.
 */
export const LEVEL_TASKS: readonly Task[] = [
  { id: 'lv2_talk5', type: 'voice', levels: [2], xp: LEVEL_TASK_XP },
  { id: 'lv3_speak3', type: 'voice', levels: [3], xp: LEVEL_TASK_XP },
  { id: 'lv4_story_video', type: 'camera', levels: [4], xp: LEVEL_TASK_XP },
  { id: 'lv5_seven_days', type: 'broadcast', levels: [5], xp: LEVEL_TASK_XP },
  { id: 'lv6_host_ten', type: 'stage', levels: [6], xp: LEVEL_TASK_XP },
  { id: 'lv7_offline_month', type: 'recharge', levels: [7], xp: LEVEL_TASK_XP },
];

export const getLevelTask = (level: LevelId): Task | null => LEVEL_TASKS.find((t) => t.levels.includes(level)) ?? null;

export const MAIN_TASKS: readonly Task[] = [
  { id: 'l2_eye', type: 'contact', levels: [2] },
  { id: 'l2_order', type: 'contact', levels: [2] },
  { id: 'l2_reply', type: 'contact', levels: [2] },
  { id: 'l2_thanks', type: 'contact', levels: [2, 3] },
  { id: 'l3_question', type: 'voice', levels: [3] },
  { id: 'l3_no', type: 'voice', levels: [3, 7] },
  { id: 'l3_compliment', type: 'contact', levels: [3] },
  { id: 'l3_voicenote', type: 'voice', levels: [3, 4] },
  { id: 'l4_stranger', type: 'voice', levels: [4] },
  { id: 'l4_story', type: 'voice', levels: [4] },
  { id: 'l4_selfie', type: 'camera', levels: [4] },
  { id: 'l4_learned', type: 'camera', levels: [4, 5] },
  { id: 'l5_post', type: 'broadcast', levels: [5] },
  { id: 'l5_duet', type: 'broadcast', levels: [5] },
  { id: 'l5_live', type: 'stage', levels: [5, 6] },
  { id: 'l6_mentor', type: 'stage', levels: [6] },
  { id: 'l6_guest', type: 'stage', levels: [6] },
  { id: 'l6_event', type: 'stage', levels: [6] },
  { id: 'l7_off', type: 'recharge', levels: [7] },
  { id: 'l7_notif', type: 'recharge', levels: [7] },
  { id: 'l2_greet_neighbor', type: 'contact', levels: [2] },
  { id: 'l2_ask_time', type: 'contact', levels: [2] },
  { id: 'l2_wave', type: 'contact', levels: [2] },
  { id: 'l2_hold_door', type: 'contact', levels: [2] },
  { id: 'l2_kind_comment', type: 'contact', levels: [2] },
  { id: 'l2_group_react', type: 'contact', levels: [2] },
  { id: 'l2_call_service', type: 'voice', levels: [2] },
  { id: 'l2_smile_three', type: 'contact', levels: [2] },
  { id: 'l2_ask_recommend', type: 'contact', levels: [2] },
  { id: 'l2_sit_public', type: 'contact', levels: [2] },
  { id: 'l2_old_friend', type: 'contact', levels: [2] },
  { id: 'l3_opinion', type: 'voice', levels: [3] },
  { id: 'l3_ask_help', type: 'voice', levels: [3] },
  { id: 'l3_first_hello', type: 'contact', levels: [3] },
  { id: 'l3_call_friend', type: 'voice', levels: [3] },
  { id: 'l3_name_feeling', type: 'voice', levels: [3] },
  { id: 'l3_return_item', type: 'voice', levels: [3] },
  { id: 'l3_compliment_give', type: 'contact', levels: [3] },
  { id: 'l3_follow_up', type: 'voice', levels: [3] },
  { id: 'l3_meeting_idea', type: 'voice', levels: [3] },
  { id: 'l3_correct_kindly', type: 'voice', levels: [3] },
  { id: 'l4_coffee_invite', type: 'voice', levels: [4] },
  { id: 'l4_group_join', type: 'voice', levels: [4] },
  { id: 'l4_mirror_talk', type: 'voice', levels: [4] },
  { id: 'l4_voice_story', type: 'voice', levels: [4] },
  { id: 'l4_selfie_intro', type: 'camera', levels: [4] },
  { id: 'l4_rewatch', type: 'camera', levels: [4] },
  { id: 'l4_eye_lens', type: 'camera', levels: [4] },
  { id: 'l4_event', type: 'voice', levels: [4] },
  { id: 'l4_open_question', type: 'voice', levels: [4] },
  { id: 'l4_toast', type: 'voice', levels: [4] },
  { id: 'l4_video_call', type: 'camera', levels: [4] },
  { id: 'l4_teach', type: 'voice', levels: [4] },
  { id: 'l4_read_aloud', type: 'camera', levels: [4] },
  { id: 'l4_funny_story', type: 'voice', levels: [4] },
  { id: 'l4_beginner_class', type: 'voice', levels: [4] },
  { id: 'l4_three_takes', type: 'camera', levels: [4] },
  { id: 'l5_story_post', type: 'broadcast', levels: [5] },
  { id: 'l5_tip_video', type: 'broadcast', levels: [5] },
  { id: 'l5_reply_comments', type: 'broadcast', levels: [5] },
  { id: 'l5_video_reply', type: 'broadcast', levels: [5] },
  { id: 'l5_bts', type: 'broadcast', levels: [5] },
  { id: 'l5_hook_test', type: 'broadcast', levels: [5] },
  { id: 'l5_plan_week', type: 'broadcast', levels: [5] },
  { id: 'l5_collab_ask', type: 'broadcast', levels: [5] },
  { id: 'l5_own_voice', type: 'broadcast', levels: [5] },
  { id: 'l5_lesson_post', type: 'broadcast', levels: [5] },
  { id: 'l5_three_days', type: 'broadcast', levels: [5] },
  { id: 'l5_live_qna', type: 'stage', levels: [5] },
  { id: 'l5_long_video', type: 'broadcast', levels: [5] },
  { id: 'l5_thumbnail', type: 'camera', levels: [5] },
  { id: 'l5_poll', type: 'broadcast', levels: [5] },
  { id: 'l5_shoutout', type: 'broadcast', levels: [5] },
  { id: 'l5_ask_viewers', type: 'broadcast', levels: [5] },
  { id: 'l6_workshop', type: 'stage', levels: [6] },
  { id: 'l6_panel', type: 'stage', levels: [6] },
  { id: 'l6_series', type: 'stage', levels: [6] },
  { id: 'l6_feature', type: 'stage', levels: [6] },
  { id: 'l6_moderate', type: 'stage', levels: [6] },
  { id: 'l6_live_talk', type: 'stage', levels: [6] },
  { id: 'l6_interview', type: 'stage', levels: [6] },
  { id: 'l6_pair_up', type: 'stage', levels: [6] },
  { id: 'l6_retro', type: 'stage', levels: [6] },
  { id: 'l6_perform', type: 'stage', levels: [6] },
  { id: 'l7_offline_evening', type: 'recharge', levels: [7] },
  { id: 'l7_delegate', type: 'recharge', levels: [7] },
  { id: 'l7_batch_stop', type: 'recharge', levels: [7] },
  { id: 'l7_no_metrics', type: 'recharge', levels: [7] },
  { id: 'l7_slow_meal', type: 'recharge', levels: [7] },
  { id: 'l7_early_sleep', type: 'recharge', levels: [7] },
  { id: 'l7_unfilmed', type: 'recharge', levels: [7] },
  { id: 'l7_private_hobby', type: 'recharge', levels: [7] },
];

export const RECHARGE_TASKS: readonly Task[] = [
  { id: 'r_walk', type: 'recharge', levels: [] },
  { id: 'r_coffee', type: 'recharge', levels: [] },
  { id: 'r_breath', type: 'recharge', levels: [] },
  { id: 'r_stretch', type: 'recharge', levels: [] },
  { id: 'r_water', type: 'recharge', levels: [] },
  { id: 'r_journal', type: 'recharge', levels: [] },
  { id: 'r_calm_song', type: 'recharge', levels: [] },
  { id: 'r_tidy', type: 'recharge', levels: [] },
];

export const ALL_TASKS: readonly Task[] = [...MAIN_TASKS, ...RECHARGE_TASKS];

export { COMMUNITY_TASKS };
/** Built-in level tasks plus accepted community tasks: the pool for daily, weekly and stretch picks and the level map. */
export const LEVEL_POOL: readonly Task[] = [...MAIN_TASKS, ...COMMUNITY_TASKS];

/** Everything with an id, including level and community tasks (kept out of ALL_TASKS so the built-in count stays 100). */
export const ANY_TASKS: readonly Task[] = [...ALL_TASKS, ...LEVEL_TASKS, ...COMMUNITY_TASKS];

export const findTask = (id: string, extra: readonly Task[] = []): Task | undefined =>
  ANY_TASKS.find((t) => t.id === id) ?? extra.find((t) => t.id === id);

/** Small deterministic string hash (FNV-1a) so the same day always yields the same task. */
export const hashString = (input: string): number => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

export interface DailyTasks {
  main: Task;
  recharge: Task;
}

/** Days a completed task stays out of the daily pick. */
export const NO_REPEAT_DAYS = 14;

const pickFrom = <T>(pool: readonly T[], recent: ReadonlySet<string>, seed: number, idOf: (t: T) => string): T => {
  const fresh = pool.filter((t) => !recent.has(idOf(t)));
  const source = fresh.length > 0 ? fresh : pool;
  return source[seed % source.length];
};

/**
 * Returns the day's main task and recharge task for a level, or null for
 * levels below the safety threshold (L0–L1 get support, not tasks).
 * `recentIds` are tasks completed on earlier days; they are skipped until the
 * level's pool runs out, so the same task doesn't come back within two weeks.
 * Pass only earlier days: today's completions must not change today's pick.
 */
export const pickDailyTasks = (
  level: LevelId,
  dateKey: string,
  recentIds: ReadonlySet<string> = new Set(),
  custom: readonly Task[] = [],
): DailyTasks | null => {
  if (level < 2) return null;
  const pool = [...LEVEL_POOL, ...custom].filter((t) => t.levels.includes(level));
  const main = pickFrom(pool, recentIds, hashString(`${dateKey}:${level}`), (t) => t.id);
  const recharge = pickFrom(RECHARGE_TASKS, recentIds, hashString(`${dateKey}:recharge`), (t) => t.id);
  return { main, recharge };
};

/** Types that make a good "task of the week": the bigger steps of a level. */
const WEEKLY_TYPES: readonly TaskType[] = ['voice', 'camera', 'broadcast', 'stage'];

/**
 * The week's task for a level: a bigger step from the level pool (voice and up),
 * different from today's daily task, stable for the whole ISO week.
 */
export const pickWeeklyTask = (
  level: LevelId,
  weekKey: string,
  exclude?: string | readonly string[],
  custom: readonly Task[] = [],
): Task | null => {
  if (level < 2) return null;
  const skip = typeof exclude === 'string' ? [exclude] : (exclude ?? []);
  const pool = [...LEVEL_POOL, ...custom].filter((t) => t.levels.includes(level) && !skip.includes(t.id));
  const big = pool.filter((t) => WEEKLY_TYPES.includes(t.type));
  const source = big.length > 0 ? big : pool;
  if (source.length === 0) return null;
  return source[hashString(`${weekKey}:weekly:${level}`) % source.length];
};

/**
 * The community pick of the week: the task maintainers featured for this Monday in
 * tasks/*.json when it suits the level (at most one level up), otherwise a rotation
 * through accepted community tasks of the level. None at L0–L1.
 */
export const pickCommunityTask = (
  level: LevelId,
  weekKey: string,
  excludeIds: readonly string[] = [],
  pool: readonly Task[] = COMMUNITY_TASKS,
  featured: Readonly<Record<string, string>> = COMMUNITY_FEATURED,
): Task | null => {
  if (level < 2) return null;
  const chosen = pool.find((t) => t.id === featured[weekKey]);
  const fits = (t: Task) => !excludeIds.includes(t.id) && t.levels.some((l) => l >= 2 && l <= level + 1);
  if (chosen && fits(chosen)) return chosen;
  const own = pool.filter((t) => t.levels.includes(level) && !excludeIds.includes(t.id));
  if (own.length === 0) return null;
  return own[hashString(`${weekKey}:pick:${level}`) % own.length];
};
