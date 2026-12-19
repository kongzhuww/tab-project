import { TabDataCoordinator } from "../core/tab-coordinator";
import {
  WEATHER_CACHE_KEY,
  WEATHER_CACHE_TTL_MS,
  fetchWeatherPayload,
  type WeatherForecastPayload
} from "../services/weather.service";

declare const chrome: any;

const WEATHER_ALARM_NAME = "tab-project:weather-refresh";
const WEATHER_REFRESH_PERIOD_MINUTES = 30;

let initialized = false;

async function readConfiguredCity(): Promise<string> {
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local?.get) {
      const data = await new Promise<Record<string, any>>((resolve) => {
        chrome.storage.local.get("city", (res: Record<string, any>) => resolve(res || {}));
      });
      if (typeof data?.city === "string" && data.city.trim()) {
        return data.city.trim();
      }
    }
  } catch {}
  return "武汉";
}

/**
 * MV3 Service Worker 无状态天气刷新协调任务：
 * 每次被 chrome.alarms 唤醒后直接从 storage 读取城市并走同一 Web Lock + BroadcastChannel 协调刷新。
 */
export async function refreshWeatherInBackground(): Promise<void> {
  const city = await readConfiguredCity();
  const coordinator = new TabDataCoordinator<WeatherForecastPayload, string>({
    resourceId: "weather",
    storageKey: WEATHER_CACHE_KEY,
    ttlMs: WEATHER_CACHE_TTL_MS,
    fetcher: (targetCity) => fetchWeatherPayload(targetCity),
    getRequestKey: (targetCity) => targetCity.trim().toLowerCase(),
    isCacheValid: (envelope, targetCity) =>
      envelope.data?.city?.toLowerCase() === targetCity.trim().toLowerCase()
  });

  try {
    await coordinator.getOrRefresh(city, { allowWhenHidden: true });
  } catch {
    // 网络不可用时静默跳过，等待下次 alarm 或活跃标签页切回前台重试
  } finally {
    coordinator.dispose();
  }
}

export function initWeatherBackgroundSync(): void {
  if (initialized) return;
  initialized = true;
  if (typeof chrome === "undefined" || !chrome.alarms) return;

  try {
    chrome.alarms.get(WEATHER_ALARM_NAME, (alarm: any) => {
      if (!alarm) {
        chrome.alarms.create(WEATHER_ALARM_NAME, {
          periodInMinutes: WEATHER_REFRESH_PERIOD_MINUTES,
          delayInMinutes: WEATHER_REFRESH_PERIOD_MINUTES
        });
      }
    });

    chrome.alarms.onAlarm.addListener((alarm: any) => {
      if (alarm?.name === WEATHER_ALARM_NAME) {
        void refreshWeatherInBackground();
      }
    });
  } catch {}
}
