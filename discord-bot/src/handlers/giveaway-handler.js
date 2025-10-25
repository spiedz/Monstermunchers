/**
 * @file Giveaway button handler
 * @description Handles giveaway entry button interactions
 */

export async function handleGiveawayButton(interaction, client) {
  if (interaction.customId === 'giveaway_enter') {
    const messageId = interaction.message.id;
    
    // * Get giveaway from database
    const stmt = client.db.prepare('SELECT * FROM giveaways WHERE message_id = ?');
    const giveaway = stmt.get(messageId);
    
    if (!giveaway) {
      return interaction.reply({
        content: '❌ Giveaway not found.',
        ephemeral: true,
      });
    }
    
    if (giveaway.status !== 'active') {
      return interaction.reply({
        content: '❌ This giveaway has ended.',
        ephemeral: true,
      });
    }
    
    // * Check if user already entered
    const checkStmt = client.db.prepare('SELECT * FROM giveaway_entries WHERE giveaway_id = ? AND user_id = ?');
    const existing = checkStmt.get(giveaway.id, interaction.user.id);
    
    if (existing) {
      return interaction.reply({
        content: '✅ You are already entered in this giveaway!',
        ephemeral: true,
      });
    }
    
    // * Add entry
    try {
      const insertStmt = client.db.prepare('INSERT INTO giveaway_entries (giveaway_id, user_id) VALUES (?, ?)');
      insertStmt.run(giveaway.id, interaction.user.id);
      
      // * Update embed with new entry count
      const countStmt = client.db.prepare('SELECT COUNT(*) as count FROM giveaway_entries WHERE giveaway_id = ?');
      const { count } = countStmt.get(giveaway.id);
      
      const embed = interaction.message.embeds[0];
      embed.fields[0].value = count.toString();
      
      await interaction.message.edit({ embeds: [embed] });
      
      await interaction.reply({
        content: '🎉 You have been entered into the giveaway! Good luck!',
        ephemeral: true,
      });
      
    } catch (error) {
      console.error('Error entering giveaway:', error);
      await interaction.reply({
        content: '❌ Failed to enter giveaway.',
        ephemeral: true,
      });
    }
  }
}




