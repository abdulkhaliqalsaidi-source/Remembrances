const { getTodayOccasions } = require('./occasions');

const TICK_INTERVAL_MS = 30 * 1000;
const SCHEDULE_GRACE_MS = 5 * 60 * 1000;
const RANDOM_DRIFT_GRACE_MS = 2 * 60 * 1000;

/**
 * Parses "HH:mm" string into { hours, minutes } or null if invalid.
 */
function parseTimeHHMM(str) {
  if (typeof str !== 'string') return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(str.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return { hours, minutes };
}

function getDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Checks if `date` falls within configured quiet hours (supports midnight wrap e.g. 23:00 -> 05:00).
 */
function isInQuietHours(date, quietHours) {
  if (!quietHours || !quietHours.enabled) return false;
  const start = parseTimeHHMM(quietHours.start);
  const end = parseTimeHHMM(quietHours.end);
  if (!start || !end) return false;

  const startMin = start.hours * 60 + start.minutes;
  const endMin = end.hours * 60 + end.minutes;
  if (startMin === endMin) return false;

  const curMin = date.getHours() * 60 + date.getMinutes();
  if (startMin < endMin) {
    return curMin >= startMin && curMin < endMin;
  }
  return curMin >= startMin || curMin < endMin;
}

/**
 * Checks if reminders are currently paused.
 */
function isPausedAt(nowMs, settings) {
  return Boolean(settings?.pauseUntil && Number(settings.pauseUntil) > nowMs);
}

/**
 * Picks a random thikr from `list` guaranteed not to match `lastId` when `list.length > 1`.
 */
function pickNextRandomThikr(list, lastId, randomFn = Math.random) {
  if (!Array.isArray(list) || list.length === 0) return null;
  if (list.length === 1) return list[0];

  const candidates = list.filter((item) => item && item.id !== lastId);
  const pool = candidates.length > 0 ? candidates : list;
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(randomFn() * pool.length)));
  return pool[idx];
}

/**
 * Builds a concise notification body snippet from a thikr object.
 */
function formatNotificationBody(thikr) {
  if (!thikr || !thikr.text) return '';
  const clean = thikr.text.replace(/\s+/g, ' ').trim();
  const maxLen = 135;
  const snippet = clean.length > maxLen ? `${clean.slice(0, maxLen).trim()}…` : clean;
  if (thikr.repeat && thikr.repeat > 1) {
    return `${snippet} (${thikr.repeat} مرات)`;
  }
  return snippet;
}

/**
 * Removes sent-key entries older than 2 days to keep store compact.
 */
function pruneSentKeys(lastSentKeys, todayKey) {
  const result = {};
  if (!lastSentKeys || typeof lastSentKeys !== 'object') return result;
  const todayDate = new Date(`${todayKey}T00:00:00`);
  for (const [key, val] of Object.entries(lastSentKeys)) {
    const parts = key.split(':');
    const datePart = parts[parts.length - 1];
    const parsed = new Date(`${datePart}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      const diffDays = Math.abs(todayDate.getTime() - parsed.getTime()) / (24 * 60 * 60 * 1000);
      if (diffDays <= 2) {
        result[key] = val;
      }
    }
  }
  return result;
}

/**
 * Creates a resilient reminder scheduler that handles:
 * - Random interval athkar (never repeating same item twice in a row)
 * - Morning & evening scheduled reminders
 * - Optional post-prayer reminders via injected prayerTimesProvider
 * - Quiet hours & temporary pauses
 * - OS sleep/wake and clock/timezone shifts without flooding accumulated notifications
 */
function createScheduler({
  getSettings,
  getAthkarList,
  getState,
  saveState,
  onNotify,
  getPrayerTimesForDate = null,
  logger = console,
  nowProvider = () => Date.now(),
  randomFn = Math.random,
}) {
  let timerId = null;
  let running = false;
  let lastTickAt = nowProvider();
  let nextRandomAt = null;

  function computeIntervalMs(settings) {
    const mins = Number(settings?.randomReminder?.intervalMinutes);
    const safeMins = Number.isFinite(mins) && mins >= 0.5 ? mins : 3;
    return Math.round(safeMins * 60 * 1000);
  }

  function resetRandomTimer(nowMs = nowProvider()) {
    const settings = getSettings();
    if (settings?.randomReminder?.enabled) {
      nextRandomAt = nowMs + computeIntervalMs(settings);
    } else {
      nextRandomAt = null;
    }
  }

  function getNextPlannedTimestamp(nowMs = nowProvider()) {
    const settings = getSettings();
    const now = new Date(nowMs);
    const candidates = [];

    if (settings?.randomReminder?.enabled && nextRandomAt) {
      candidates.push(nextRandomAt);
    }

    if (settings?.morningEveningReminder?.enabled) {
      for (const [kind, timeStr] of [
        ['morning', settings.morningEveningReminder.morningTime],
        ['evening', settings.morningEveningReminder.eveningTime],
      ]) {
        const parsed = parseTimeHHMM(timeStr);
        if (parsed) {
          const t = new Date(now);
          t.setHours(parsed.hours, parsed.minutes, 0, 0);
          if (t.getTime() <= nowMs) {
            t.setDate(t.getDate() + 1);
          }
          candidates.push(t.getTime());
        }
      }
    }

    if (
      (settings?.postPrayerReminder?.enabled ||
        settings?.postPrayerReminder?.prePrayerEnabled ||
        settings?.postPrayerReminder?.adhanAlertEnabled) &&
      typeof getPrayerTimesForDate === 'function'
    ) {
      const delayMs = (Number(settings.postPrayerReminder.delayMinutes) || 10) * 60 * 1000;
      const preMs = (Number(settings.postPrayerReminder.prePrayerMinutes) || 10) * 60 * 1000;
      const times = getPrayerTimesForDate(now, settings);
      if (times && typeof times === 'object') {
        for (const pTime of Object.values(times)) {
          if (pTime instanceof Date && !Number.isNaN(pTime.getTime())) {
            if (settings.postPrayerReminder.enabled) {
              const triggerAt = pTime.getTime() + delayMs;
              if (triggerAt > nowMs) candidates.push(triggerAt);
            }
            if (settings.postPrayerReminder.prePrayerEnabled) {
              const preAt = pTime.getTime() - preMs;
              if (preAt > nowMs) candidates.push(preAt);
            }
            if (settings.postPrayerReminder.adhanAlertEnabled) {
              const adhanAt = pTime.getTime();
              if (adhanAt > nowMs) candidates.push(adhanAt);
            }
          }
        }
      }
    }

    if (settings?.occasionsReminder?.enabled) {
      const parsed = parseTimeHHMM(settings.occasionsReminder.reminderTime || '09:00');
      if (parsed) {
        const occList = getTodayOccasions(now, settings.occasionsReminder);
        if (occList.length > 0) {
          const t = new Date(now);
          t.setHours(parsed.hours, parsed.minutes, 0, 0);
          if (t.getTime() > nowMs) candidates.push(t.getTime());
        }
      }
    }

    if (candidates.length === 0) return null;
    return Math.min(...candidates);
  }

  function pickCategoryThikr(list, categoryTag, preferredCategory) {
    const matching = list.filter(
      (item) =>
        item.category === preferredCategory ||
        (Array.isArray(item.tags) && item.tags.includes(categoryTag))
    );
    return matching[0] || list[0] || null;
  }

  /**
   * Evaluates one scheduler cycle at `nowMs`. Exposed publicly for deterministic unit testing.
   */
  function evaluate(nowMs = nowProvider()) {
    const settings = getSettings();
    const now = new Date(nowMs);
    const todayKey = getDateKey(now);
    const state = getState();
    const sentKeys = pruneSentKeys(state.lastSentKeys, todayKey);
    let stateChanged = Object.keys(sentKeys).length !== Object.keys(state.lastSentKeys || {}).length;
    let lastRandomThikrId = state.lastRandomThikrId || null;

    const elapsedSinceLastTick = nowMs - lastTickAt;
    const jumpedOrSlept = elapsedSinceLastTick < 0 || elapsedSinceLastTick > RANDOM_DRIFT_GRACE_MS;
    lastTickAt = nowMs;

    const quiet = isInQuietHours(now, settings.quietHours);
    const paused = isPausedAt(nowMs, settings);
    const suppressed = quiet || paused;

    const athkarList = getAthkarList() || [];
    const triggeredEvents = [];

    // If system resumed from sleep or clock shifted backward/forward significantly,
    // recalculate random timer from `nowMs` instead of firing stale backlog alerts.
    if (jumpedOrSlept && settings?.randomReminder?.enabled) {
      nextRandomAt = nowMs + computeIntervalMs(settings);
    }

    // 1) Morning / Evening scheduled checks (strict 5-minute window, once per day)
    if (settings?.morningEveningReminder?.enabled) {
      const checks = [
        {
          id: 'morning',
          timeStr: settings.morningEveningReminder.morningTime,
          title: 'أذكار الصباح',
          tag: 'صباح',
          category: 'morning',
        },
        {
          id: 'evening',
          timeStr: settings.morningEveningReminder.eveningTime,
          title: 'أذكار المساء',
          tag: 'مساء',
          category: 'evening',
        },
      ];

      for (const item of checks) {
        const parsed = parseTimeHHMM(item.timeStr);
        if (!parsed) continue;
        const target = new Date(now);
        target.setHours(parsed.hours, parsed.minutes, 0, 0);
        const delta = nowMs - target.getTime();
        const key = `${item.id}:${todayKey}`;

        if (delta >= 0 && delta <= SCHEDULE_GRACE_MS && !sentKeys[key]) {
          sentKeys[key] = true;
          stateChanged = true;
          if (!suppressed && athkarList.length > 0) {
            const thikr = pickCategoryThikr(athkarList, item.tag, item.category);
            if (thikr) {
              const payload = {
                type: item.id,
                title: item.title,
                body: `حان وقت ${item.title} — ${formatNotificationBody(thikr)}`,
                thikr,
                category: item.category,
              };
              triggeredEvents.push(payload);
              onNotify(payload);
            }
          }
        }
      }
    }

    // 2) Prayer-based scheduled checks (pre-prayer, adhan, and post-prayer)
    const prayerCfg = settings?.postPrayerReminder || {};
    if (
      (prayerCfg.enabled || prayerCfg.prePrayerEnabled || prayerCfg.adhanAlertEnabled) &&
      typeof getPrayerTimesForDate === 'function'
    ) {
      const delayMins = Number(prayerCfg.delayMinutes) || 10;
      const delayMs = delayMins * 60 * 1000;
      const preMins = Number(prayerCfg.prePrayerMinutes) || 10;
      const preMs = preMins * 60 * 1000;
      const times = getPrayerTimesForDate(now, settings);
      const prayerLabels = {
        fajr: 'الفجر',
        dhuhr: 'الظهر',
        asr: 'العصر',
        maghrib: 'المغرب',
        isha: 'العشاء',
      };

      if (times && typeof times === 'object') {
        for (const [prayerKey, prayerDate] of Object.entries(times)) {
          if (!(prayerDate instanceof Date) || Number.isNaN(prayerDate.getTime())) continue;
          if (!prayerLabels[prayerKey]) continue;

          // 2a) Pre-prayer reminder
          if (prayerCfg.prePrayerEnabled) {
            const preAt = prayerDate.getTime() - preMs;
            const preDelta = nowMs - preAt;
            const preKey = `pre_prayer:${prayerKey}:${todayKey}`;
            if (preDelta >= 0 && preDelta <= SCHEDULE_GRACE_MS && !sentKeys[preKey]) {
              sentKeys[preKey] = true;
              stateChanged = true;
              if (!suppressed) {
                const payload = {
                  type: 'pre_prayer',
                  prayer: prayerKey,
                  title: `اقترب موعد صلاة ${prayerLabels[prayerKey]}`,
                  body: `بقي ${preMins} دقائق على أذان صلاة ${prayerLabels[prayerKey]} — استعد للوضوء والصلاة.`,
                  thikr: null,
                  category: 'after_prayer',
                };
                triggeredEvents.push(payload);
                onNotify(payload);
              }
            }
          }

          // 2b) On-time Adhan alert
          if (prayerCfg.adhanAlertEnabled) {
            const adhanDelta = nowMs - prayerDate.getTime();
            const adhanKey = `adhan:${prayerKey}:${todayKey}`;
            if (adhanDelta >= 0 && adhanDelta <= SCHEDULE_GRACE_MS && !sentKeys[adhanKey]) {
              sentKeys[adhanKey] = true;
              stateChanged = true;
              if (!suppressed) {
                const payload = {
                  type: 'adhan',
                  prayer: prayerKey,
                  title: `حان الآن موعد أذان ${prayerLabels[prayerKey]}`,
                  body: `حيَّ على الصلاة، حيَّ على الفلاح — أذان صلاة ${prayerLabels[prayerKey]} حسب توقيت ${prayerCfg.cityName || 'مكة المكرمة'}.`,
                  thikr: null,
                  category: 'after_prayer',
                };
                triggeredEvents.push(payload);
                onNotify(payload);
              }
            }
          }

          // 2c) Post-prayer athkar reminder
          if (prayerCfg.enabled) {
            const triggerAt = prayerDate.getTime() + delayMs;
            const delta = nowMs - triggerAt;
            const sentKey = `prayer:${prayerKey}:${todayKey}`;

            if (delta >= 0 && delta <= SCHEDULE_GRACE_MS && !sentKeys[sentKey]) {
              sentKeys[sentKey] = true;
              stateChanged = true;
              if (!suppressed && athkarList.length > 0) {
                const thikr = pickCategoryThikr(athkarList, 'بعد الصلاة', 'after_prayer');
                if (thikr) {
                  const payload = {
                    type: 'after_prayer',
                    prayer: prayerKey,
                    title: `أذكار بعد صلاة ${prayerLabels[prayerKey]}`,
                    body: formatNotificationBody(thikr),
                    thikr,
                    category: 'after_prayer',
                  };
                  triggeredEvents.push(payload);
                  onNotify(payload);
                }
              }
            }
          }
        }
      }
    }

    // 2.5) Islamic occasions reminders (Friday Kahf/Salawat, Mon/Thu fasting, White Days)
    if (settings?.occasionsReminder?.enabled) {
      const parsed = parseTimeHHMM(settings.occasionsReminder.reminderTime || '09:00');
      if (parsed) {
        const target = new Date(now);
        target.setHours(parsed.hours, parsed.minutes, 0, 0);
        const delta = nowMs - target.getTime();
        if (delta >= 0 && delta <= SCHEDULE_GRACE_MS) {
          const occasions = getTodayOccasions(now, settings.occasionsReminder);
          for (const occ of occasions) {
            const occKey = `occasion:${occ.key}:${todayKey}`;
            if (!sentKeys[occKey]) {
              sentKeys[occKey] = true;
              stateChanged = true;
              if (!suppressed) {
                const payload = {
                  type: 'occasion',
                  occasionKey: occ.key,
                  title: occ.title,
                  body: occ.body,
                  thikr: null,
                  category: 'all',
                };
                triggeredEvents.push(payload);
                onNotify(payload);
              }
            }
          }
        }
      }
    }

    // 3) Random interval reminder
    if (settings?.randomReminder?.enabled) {
      const intervalMs = computeIntervalMs(settings);
      if (nextRandomAt === null) {
        nextRandomAt = nowMs + intervalMs;
      } else if (nowMs >= nextRandomAt) {
        const drift = nowMs - nextRandomAt;
        // Always recalculate next future timestamp without catching up missed cycles
        nextRandomAt = nowMs + intervalMs;

        if (drift <= RANDOM_DRIFT_GRACE_MS && !suppressed && athkarList.length > 0) {
          const thikr = pickNextRandomThikr(athkarList, lastRandomThikrId, randomFn);
          if (thikr) {
            lastRandomThikrId = thikr.id;
            stateChanged = true;
            const payload = {
              type: 'random',
              title: 'أذكار المسلم',
              body: formatNotificationBody(thikr),
              thikr,
              category: thikr.category || 'all',
            };
            triggeredEvents.push(payload);
            onNotify(payload);
          }
        }
      }
    } else {
      nextRandomAt = null;
    }

    if (stateChanged) {
      saveState({
        lastRandomThikrId,
        lastSentKeys: sentKeys,
      });
    }

    return {
      triggeredEvents,
      nextReminderAt: getNextPlannedTimestamp(nowMs),
      inQuietHours: quiet,
      paused,
    };
  }

  function scheduleNextTick() {
    if (!running) return;
    if (timerId) clearTimeout(timerId);
    const nowMs = nowProvider();
    const nextPlanned = getNextPlannedTimestamp(nowMs);
    let delay = TICK_INTERVAL_MS;
    if (nextPlanned !== null) {
      const untilNext = Math.max(250, nextPlanned - nowMs + 50);
      delay = Math.min(TICK_INTERVAL_MS, untilNext);
    }
    timerId = setTimeout(() => {
      try {
        evaluate(nowProvider());
      } catch (err) {
        logger.error('Scheduler tick failed', err);
      }
      scheduleNextTick();
    }, delay);
  }

  function start() {
    if (running) return;
    running = true;
    lastTickAt = nowProvider();
    resetRandomTimer(lastTickAt);
    scheduleNextTick();
  }

  function stop() {
    running = false;
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function onSettingsChanged() {
    const nowMs = nowProvider();
    resetRandomTimer(nowMs);
    if (running) {
      scheduleNextTick();
    }
  }

  function onSystemResume() {
    const nowMs = nowProvider();
    lastTickAt = nowMs;
    resetRandomTimer(nowMs);
    // Run evaluate immediately (e.g. if woke inside valid prayer/morning window, without firing missed randoms)
    const res = evaluate(nowMs);
    if (running) {
      scheduleNextTick();
    }
    return res;
  }

  function triggerImmediateTest() {
    const athkarList = getAthkarList() || [];
    const state = getState();
    const thikr = pickNextRandomThikr(athkarList, state.lastRandomThikrId, randomFn);
    if (!thikr) return null;
    saveState({
      ...state,
      lastRandomThikrId: thikr.id,
    });
    const payload = {
      type: 'test',
      title: 'أذكار المسلم (إشعار تجريبي)',
      body: formatNotificationBody(thikr),
      thikr,
      category: thikr.category || 'all',
    };
    onNotify(payload);
    return payload;
  }

  function getStatus() {
    const nowMs = nowProvider();
    const settings = getSettings();
    return {
      paused: isPausedAt(nowMs, settings),
      pauseUntil: settings.pauseUntil || null,
      inQuietHours: isInQuietHours(new Date(nowMs), settings.quietHours),
      nextReminderAt: getNextPlannedTimestamp(nowMs),
    };
  }

  return {
    start,
    stop,
    evaluate,
    onSettingsChanged,
    onSystemResume,
    triggerImmediateTest,
    getStatus,
  };
}

module.exports = {
  TICK_INTERVAL_MS,
  SCHEDULE_GRACE_MS,
  RANDOM_DRIFT_GRACE_MS,
  parseTimeHHMM,
  isInQuietHours,
  isPausedAt,
  pickNextRandomThikr,
  formatNotificationBody,
  createScheduler,
};
