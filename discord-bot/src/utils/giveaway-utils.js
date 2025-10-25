/**
 * @file Giveaway utilities
 * @description Helper functions for giveaway management
 */

import { EmbedBuilder } from 'discord.js';
import config from '../config.js';

/**
 * End a giveaway and pick a winner
 * @param {Client} client - Discord client
 * @param {Object} giveaway - Giveaway data
 */
export async function endGiveaway(client, giveaway) {
  try {
    // * Get channel and message
    const channel = await client.channels.fetch(giveaway.channel_id);
    const message = await channel.messages.fetch(giveaway.message_id);
    
    // * Get entries
    const stmt = client.db.prepare('SELECT user_id FROM giveaway_entries WHERE giveaway_id = ?');
    const entries = stmt.all(giveaway.id);
    
    if (entries.length === 0) {
      // * No entries
      const embed = message.embeds[0];
      embed.fields[1].value = 'Ended - No entries';
      embed.color = config.colors.error;
      
      await message.edit({
        embeds: [embed],
        components: [],
      });
      
      await channel.send('❌ Giveaway ended with no entries.');
      
      // * Update database
      const updateStmt = client.db.prepare('UPDATE giveaways SET status = ? WHERE id = ?');
      updateStmt.run('ended', giveaway.id);
      
      return;
    }
    
    // * Pick random winner
    const winner = entries[Math.floor(Math.random() * entries.length)];
    
    // * Update database
    const updateStmt = client.db.prepare('UPDATE giveaways SET status = ?, winner_id = ? WHERE id = ?');
    updateStmt.run('ended', winner.user_id, giveaway.id);
    
    // * Update message
    const embed = message.embeds[0];
    embed.fields[1].value = 'Ended';
    embed.color = config.colors.success;
    embed.fields.push({ name: '🎉 Winner', value: `<@${winner.user_id}>` });
    
    await message.edit({
      embeds: [embed],
      components: [],
    });
    
    // * Announce winner
    await channel.send(`🎉 **Giveaway Winner!**\n<@${winner.user_id}> won **${giveaway.prize}**!\nCongratulations! 🎊`);
    
    // * DM winner
    try {
      const user = await client.users.fetch(winner.user_id);
      await user.send(
        `🎉 **Congratulations!**\n\n` +
        `You won the giveaway in **${channel.guild.name}**!\n` +
        `**Prize:** ${giveaway.prize}\n\n` +
        `Please contact a staff member to claim your prize.`
      );
    } catch (error) {
      console.log(`Could not DM winner ${winner.user_id}`);
    }
    
  } catch (error) {
    console.error('Error ending giveaway:', error);
  }
}

/**
 * Check and end expired giveaways
 * @param {Client} client - Discord client
 */
export async function checkExpiredGiveaways(client) {
  const stmt = client.db.prepare(`
    SELECT * FROM giveaways
    WHERE status = 'active'
    AND datetime(ends_at) <= datetime('now')
  `);
  
  const expired = stmt.all();
  
  for (const giveaway of expired) {
    await endGiveaway(client, giveaway);
  }
}




