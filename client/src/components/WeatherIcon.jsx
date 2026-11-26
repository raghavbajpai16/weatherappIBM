import {
  Sun,
  Moon,
  Cloud,
  CloudSun,
  CloudRain,
  CloudDrizzle,
  CloudLightning,
  Snowflake,
  CloudFog,
} from 'lucide-react';

export default function WeatherIcon({ icon = '01d', condition = '', size = 28, className = '' }) {
  const code = String(icon).slice(0, 2);
  const isNight = String(icon).endsWith('n');
  const normCond = condition.toLowerCase();

  if (code === '01' || normCond === 'clear') {
    return isNight ? (
      <Moon size={size} className={`weather-icon weather-icon--clear ${className}`} />
    ) : (
      <Sun size={size} className={`weather-icon weather-icon--clear ${className}`} />
    );
  }
  if (code === '02') {
    return <CloudSun size={size} className={`weather-icon weather-icon--partly ${className}`} />;
  }
  if (code === '03' || code === '04' || normCond === 'clouds') {
    return <Cloud size={size} className={`weather-icon weather-icon--clouds ${className}`} />;
  }
  if (code === '09') {
    return <CloudDrizzle size={size} className={`weather-icon weather-icon--rain ${className}`} />;
  }
  if (code === '10' || normCond === 'rain') {
    return <CloudRain size={size} className={`weather-icon weather-icon--rain ${className}`} />;
  }
  if (code === '11' || normCond === 'thunderstorm') {
    return <CloudLightning size={size} className={`weather-icon weather-icon--storm ${className}`} />;
  }
  if (code === '13' || normCond === 'snow') {
    return <Snowflake size={size} className={`weather-icon weather-icon--snow ${className}`} />;
  }
  if (code === '50' || normCond === 'mist' || normCond === 'haze' || normCond === 'fog') {
    return <CloudFog size={size} className={`weather-icon weather-icon--mist ${className}`} />;
  }

  return <CloudSun size={size} className={`weather-icon ${className}`} />;
}
