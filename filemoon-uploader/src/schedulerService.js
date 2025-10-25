/**
 * Scheduler Service
 * Manages scheduled downloads during off-peak hours
 */

import { SCHEDULE } from './config.js';

/**
 * Check if current time is within schedule window
 */
export function isWithinSchedule() {
  if (!SCHEDULE.ENABLED) {
    return true; // * Always allow if schedule is disabled
  }
  
  const now = new Date();
  const currentHour = now.getHours();
  
  const startHour = SCHEDULE.START_HOUR;
  const endHour = SCHEDULE.END_HOUR;
  
  // * Handle schedule that crosses midnight
  if (startHour < endHour) {
    // * Normal schedule (e.g., 2 AM to 8 AM)
    return currentHour >= startHour && currentHour < endHour;
  } else {
    // * Schedule crosses midnight (e.g., 10 PM to 6 AM)
    return currentHour >= startHour || currentHour < endHour;
  }
}

/**
 * Calculate time until next schedule window
 * Returns milliseconds
 */
export function timeUntilNextWindow() {
  if (!SCHEDULE.ENABLED) {
    return 0;
  }
  
  const now = new Date();
  const currentHour = now.getHours();
  const startHour = SCHEDULE.START_HOUR;
  
  let hoursUntilStart;
  
  if (currentHour < startHour) {
    hoursUntilStart = startHour - currentHour;
  } else {
    hoursUntilStart = 24 - currentHour + startHour;
  }
  
  return hoursUntilStart * 60 * 60 * 1000;
}

/**
 * Get schedule status message
 */
export function getScheduleStatus() {
  if (!SCHEDULE.ENABLED) {
    return 'Schedule disabled - downloads run 24/7';
  }
  
  if (isWithinSchedule()) {
    return `Within schedule window (${SCHEDULE.START_HOUR}:00 - ${SCHEDULE.END_HOUR}:00) - downloads active`;
  } else {
    const msUntilNext = timeUntilNextWindow();
    const hoursUntilNext = Math.floor(msUntilNext / (60 * 60 * 1000));
    const minutesUntilNext = Math.floor((msUntilNext % (60 * 60 * 1000)) / (60 * 1000));
    
    return `Outside schedule window - downloads paused. Resuming in ${hoursUntilNext}h ${minutesUntilNext}m`;
  }
}

/**
 * Format schedule time range
 */
export function getScheduleRange() {
  return `${SCHEDULE.START_HOUR.toString().padStart(2, '0')}:00 - ${SCHEDULE.END_HOUR.toString().padStart(2, '0')}:00`;
}

export default {
  isWithinSchedule,
  timeUntilNextWindow,
  getScheduleStatus,
  getScheduleRange
};




