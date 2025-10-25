/**
 * @file Scheduler
 * @description Scheduled jobs for events and giveaways
 */

import cron from 'node-cron';
import { EmbedBuilder } from 'discord.js';
import config from '../config.js';
import { checkExpiredGiveaways } from './giveaway-utils.js';

/**
 * Start all scheduled jobs
 * @param {Client} client - Discord client
 */
export function startScheduledJobs(client) {
  console.log('🕐 Starting scheduled jobs...');
  
  // * Check for expired giveaways every minute
  cron.schedule('* * * * *', async () => {
    await checkExpiredGiveaways(client);
  });
  
  // * Check for event reminders every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    await checkEventReminders(client);
  });
  
  // * Weekly suggestion digest (every Monday at 9 AM)
  cron.schedule('0 9 * * 1', async () => {
    await sendSuggestionDigest(client);
  });
  
  console.log('✅ Scheduled jobs started');
}

/**
 * Check and send event reminders
 * @param {Client} client - Discord client
 */
async function checkEventReminders(client) {
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;
  const twentyFourHours = 24 * 60 * 60 * 1000;
  
  const stmt = client.db.prepare(`
    SELECT * FROM events
    WHERE status = 'scheduled'
    AND datetime(scheduled_time) > datetime('now')
    AND datetime(scheduled_time) <= datetime('now', '+24 hours')
  `);
  
  const upcomingEvents = stmt.all();
  
  for (const event of upcomingEvents) {
    const eventTime = new Date(event.scheduled_time).getTime();
    const timeUntil = eventTime - now;
    
    // * 24-hour reminder
    if (timeUntil <= twentyFourHours && timeUntil > (twentyFourHours - 5 * 60 * 1000)) {
      await sendEventReminder(client, event, '24 hours');
    }
    
    // * 1-hour reminder
    if (timeUntil <= oneHour && timeUntil > (oneHour - 5 * 60 * 1000)) {
      await sendEventReminder(client, event, '1 hour');
    }
  }
  
  // * Mark past events as completed
  const completeStmt = client.db.prepare(`
    UPDATE events
    SET status = 'completed'
    WHERE status = 'scheduled'
    AND datetime(scheduled_time) <= datetime('now')
  `);
  completeStmt.run();
}

/**
 * Send event reminder
 * @param {Client} client - Discord client
 * @param {Object} event - Event data
 * @param {string} timeframe - Time until event
 */
async function sendEventReminder(client, event, timeframe) {
  const announcementChannel = config.channels.announcements
    ? await client.channels.fetch(config.channels.announcements).catch(() => null)
    : null;
  
  if (!announcementChannel) return;
  
  const eventTime = new Date(event.scheduled_time);
  const timestamp = Math.floor(eventTime.getTime() / 1000);
  
  const embed = new EmbedBuilder()
    .setTitle(`⏰ Event Reminder: ${event.title}`)
    .setDescription(
      `${event.description || 'Join us for this event!'}\n\n` +
      `**Starts in ${timeframe}!**\n` +
      `**Time:** <t:${timestamp}:F>`
    )
    .setColor(config.colors.warning)
    .setFooter({ text: `Event ID: ${event.id}` })
    .setTimestamp();
  
  if (event.poster_url) {
    embed.setImage(event.poster_url);
  }
  
  let content = '🍿 **Event Starting Soon!**';
  if (config.roles.events) {
    content = `<@&${config.roles.events}> ${content}`;
  }
  
  try {
    await announcementChannel.send({
      content,
      embeds: [embed],
    });
  } catch (error) {
    console.error('Error sending event reminder:', error);
  }
}

/**
 * Send weekly suggestion digest to staff
 * @param {Client} client - Discord client
 */
async function sendSuggestionDigest(client) {
  const stmt = client.db.prepare(`
    SELECT * FROM suggestions
    WHERE status = 'open'
    ORDER BY (upvotes - downvotes) DESC
    LIMIT 10
  `);
  
  const topSuggestions = stmt.all();
  
  if (topSuggestions.length === 0) return;
  
  const modChatChannel = config.channels.modLog
    ? await client.channels.fetch(config.channels.modLog).catch(() => null)
    : null;
  
  if (!modChatChannel) return;
  
  const embed = new EmbedBuilder()
    .setTitle('📊 Weekly Suggestion Digest')
    .setDescription('Top community suggestions this week:')
    .setColor(config.colors.info)
    .setTimestamp();
  
  topSuggestions.forEach((suggestion, index) => {
    const score = suggestion.upvotes - suggestion.downvotes;
    embed.addFields({
      name: `${index + 1}. ${suggestion.content.substring(0, 50)}...`,
      value: `👍 ${suggestion.upvotes} | 👎 ${suggestion.downvotes} | Score: ${score}\nMessage ID: ${suggestion.message_id}`,
    });
  });
  
  try {
    await modChatChannel.send({
      content: '📋 **Weekly Community Feedback**',
      embeds: [embed],
    });
  } catch (error) {
    console.error('Error sending suggestion digest:', error);
  }
}




