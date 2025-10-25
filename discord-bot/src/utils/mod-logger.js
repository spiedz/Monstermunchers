/**
 * @file Moderation logger utility
 * @description Logs moderation actions to mod log channel
 */

import { EmbedBuilder } from 'discord.js';
import config from '../config.js';

/**
 * Log a moderation action to the mod log channel
 * @param {Client} client - Discord client
 * @param {Object} data - Action data
 */
export async function logModAction(client, data) {
  const { action, moderator, target, reason, duration } = data;
  
  const modLogChannel = config.channels.modLog
    ? await client.channels.fetch(config.channels.modLog).catch(() => null)
    : null;
  
  if (!modLogChannel) return;
  
  const actionEmojis = {
    warn: '⚠️',
    timeout: '⏰',
    kick: '👢',
    ban: '🔨',
  };
  
  const embed = new EmbedBuilder()
    .setTitle(`${actionEmojis[action] || '🔧'} ${action.toUpperCase()}`)
    .setColor(config.colors.warning)
    .addFields(
      { name: 'Moderator', value: `${moderator.tag} (${moderator.id})`, inline: true },
      { name: 'Target', value: `${target.tag} (${target.id})`, inline: true },
      { name: 'Reason', value: reason || 'No reason provided' }
    )
    .setFooter({ text: `Case ID: ${Date.now()}` })
    .setTimestamp();
  
  if (duration) {
    const durationMinutes = Math.floor(duration / 60000);
    embed.addFields({ name: 'Duration', value: `${durationMinutes} minutes` });
  }
  
  try {
    await modLogChannel.send({ embeds: [embed] });
  } catch (error) {
    console.error('Error logging mod action:', error);
  }
}

/**
 * Log bot errors to bot log channel
 * @param {Client} client - Discord client
 * @param {string} message - Error message
 * @param {Error} error - Error object
 */
export async function logBotError(client, message, error) {
  const botLogChannel = config.channels.botLog
    ? await client.channels.fetch(config.channels.botLog).catch(() => null)
    : null;
  
  if (!botLogChannel) {
    console.error(message, error);
    return;
  }
  
  const embed = new EmbedBuilder()
    .setTitle('🔴 Bot Error')
    .setDescription(message)
    .setColor(config.colors.error)
    .addFields({ name: 'Error', value: `\`\`\`${error.message}\`\`\`` })
    .setTimestamp();
  
  if (error.stack) {
    embed.addFields({ name: 'Stack', value: `\`\`\`${error.stack.substring(0, 1000)}\`\`\`` });
  }
  
  try {
    await botLogChannel.send({ embeds: [embed] });
  } catch (err) {
    console.error('Error logging to bot log channel:', err);
  }
}




