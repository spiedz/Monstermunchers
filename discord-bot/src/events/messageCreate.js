/**
 * @file Message Create event
 * @description Handles anti-spam and link filtering
 */

import config from '../config.js';

// * In-memory spam tracking (reset on bot restart)
const spamTracking = new Map();

export default {
  name: 'messageCreate',
  once: false,
  
  async execute(message, client) {
    // * Ignore bots and DMs
    if (message.author.bot || !message.guild) return;
    
    // * Check if auto-moderation is enabled
    if (!config.features.autoModeration) return;
    
    // * Anti-spam protection
    await handleSpam(message, client);
    
    // * Link filtering (only in specific channels)
    await handleLinks(message, client);
  },
};

/**
 * Handle spam detection and action
 */
async function handleSpam(message, client) {
  const userId = message.author.id;
  const now = Date.now();
  
  // * Get or create tracking data
  let userData = spamTracking.get(userId);
  
  if (!userData) {
    userData = {
      messages: [],
      warnings: 0,
    };
    spamTracking.set(userId, userData);
  }
  
  // * Add current message
  userData.messages.push(now);
  
  // * Remove old messages (outside spam window)
  const windowMs = config.moderation.spamWindowSeconds * 1000;
  userData.messages = userData.messages.filter(timestamp => now - timestamp < windowMs);
  
  // * Check if spam threshold exceeded
  if (userData.messages.length >= config.moderation.spamThreshold) {
    userData.warnings++;
    
    // * Delete messages
    try {
      await message.delete();
    } catch (error) {
      console.error('Error deleting spam message:', error);
    }
    
    // * First warning - just notify
    if (userData.warnings === 1) {
      const warning = await message.channel.send(
        `⚠️ ${message.author}, slow down! You're sending messages too quickly.`
      );
      
      // * Delete warning after 5 seconds
      setTimeout(() => warning.delete().catch(() => {}), 5000);
      
    } else if (userData.warnings >= 2) {
      // * Second warning - timeout
      try {
        const member = await message.guild.members.fetch(message.author.id);
        
        if (member.moderatable) {
          await member.timeout(
            config.moderation.spamTimeoutDuration,
            'Auto-moderation: Spam detected'
          );
          
          // * Log to mod channel
          const modLogChannel = config.channels.modLog
            ? await client.channels.fetch(config.channels.modLog).catch(() => null)
            : null;
          
          if (modLogChannel) {
            await modLogChannel.send(
              `🤖 **Auto-Mod Action**\n` +
              `**User:** ${message.author.tag} (${message.author.id})\n` +
              `**Action:** Timeout (${config.moderation.spamTimeoutDuration / 1000}s)\n` +
              `**Reason:** Spam detected`
            );
          }
          
          // * Save to database
          const stmt = client.db.prepare(`
            INSERT INTO mod_logs (action, moderator_id, target_id, reason, duration)
            VALUES (?, ?, ?, ?, ?)
          `);
          stmt.run(
            'timeout',
            client.user.id,
            message.author.id,
            'Auto-moderation: Spam detected',
            config.moderation.spamTimeoutDuration
          );
          
          const notification = await message.channel.send(
            `⏰ ${message.author.tag} has been timed out for spam.`
          );
          
          setTimeout(() => notification.delete().catch(() => {}), 5000);
        }
      } catch (error) {
        console.error('Error timing out spammer:', error);
      }
      
      // * Reset warnings
      userData.warnings = 0;
      userData.messages = [];
    }
  }
  
  // * Clean up old entries
  if (userData.messages.length === 0 && now - userData.messages[userData.messages.length - 1] > 60000) {
    spamTracking.delete(userId);
  }
}

/**
 * Handle link filtering in restricted channels
 */
async function handleLinks(message, client) {
  // * Check if message contains links
  const urlRegex = /(https?:\/\/[^\s]+)/gi;
  const hasLinks = urlRegex.test(message.content);
  
  if (!hasLinks) return;
  
  // * Allow links in self-promo and partnerships channels
  const allowedChannels = [
    config.channels.selfPromo,
    config.channels.partnerships,
  ].filter(Boolean);
  
  if (allowedChannels.includes(message.channel.id)) return;
  
  // * Check if user has mod permissions
  if (message.member.permissions.has('ManageMessages')) return;
  
  // * Check for Discord invite links (always delete unless in allowed channels)
  const inviteRegex = /(discord\.gg|discord\.com\/invite)\/.+/gi;
  const hasInvites = inviteRegex.test(message.content);
  
  if (hasInvites) {
    try {
      await message.delete();
      
      const warning = await message.channel.send(
        `⚠️ ${message.author}, invite links are not allowed here. ` +
        `Use <#${config.channels.selfPromo || 'self-promo'}> for promotion.`
      );
      
      setTimeout(() => warning.delete().catch(() => {}), 5000);
      
      // * Log to mod channel
      const modLogChannel = config.channels.modLog
        ? await client.channels.fetch(config.channels.modLog).catch(() => null)
        : null;
      
      if (modLogChannel) {
        await modLogChannel.send(
          `🔗 **Invite Link Deleted**\n` +
          `**User:** ${message.author.tag}\n` +
          `**Channel:** ${message.channel}\n` +
          `**Content:** ${message.content.substring(0, 200)}`
        );
      }
    } catch (error) {
      console.error('Error deleting invite link:', error);
    }
  }
}




