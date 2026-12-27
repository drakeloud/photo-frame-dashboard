// The days to show from a saved Open-Meteo forecast, from today on, with each day's place on a shared scale.
export function tenDays(daily, todayStart) {
  if (!daily || !daily.time) return [];
  const col = (name, i) => (daily[name] ? daily[name][i] : null);
  const days = daily.time.map((t, i) => ({ at: t * 1000, hi: col('temperature_2m_max', i), lo: col('temperature_2m_min', i), code: col('weather_code', i), rain: col('precipitation_probability_max', i), snow: col('snowfall_sum', i) || 0 }))
    .filter((d) => d.at >= todayStart && d.hi != null && d.lo != null).slice(0, 10)
    .map((d) => ({ ...d, hi: Math.round(d.hi), lo: Math.round(d.lo) }));
  if (!days.length) return [];
  const min = Math.min(...days.map((d) => d.lo)), span = Math.max(1, Math.max(...days.map((d) => d.hi)) - min);
  return days.map((d) => ({ ...d, from: (d.lo - min) / span * 100, to: (d.hi - min) / span * 100 }));
}
