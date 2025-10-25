/**
 * @file Suggestion button handler
 * @description Handles suggestion voting button interactions
 */

export async function handleSuggestionButton(interaction, client) {
  const messageId = interaction.message.id;
  const isUpvote = interaction.customId === 'suggest_upvote';
  
  // * Get suggestion from database
  const stmt = client.db.prepare('SELECT * FROM suggestions WHERE message_id = ?');
  const suggestion = stmt.get(messageId);
  
  if (!suggestion) {
    return interaction.reply({
      content: '❌ Suggestion not found.',
      ephemeral: true,
    });
  }
  
  // * Check if user already voted
  const voteStmt = client.db.prepare('SELECT * FROM suggestion_votes WHERE suggestion_id = ? AND user_id = ?');
  const existingVote = voteStmt.get(suggestion.id, interaction.user.id);
  
  const voteType = isUpvote ? 'upvote' : 'downvote';
  
  if (existingVote) {
    if (existingVote.vote_type === voteType) {
      // * Remove vote
      const deleteStmt = client.db.prepare('DELETE FROM suggestion_votes WHERE suggestion_id = ? AND user_id = ?');
      deleteStmt.run(suggestion.id, interaction.user.id);
      
      await interaction.reply({
        content: `✅ Your ${voteType} has been removed.`,
        ephemeral: true,
      });
    } else {
      // * Change vote
      const updateStmt = client.db.prepare('UPDATE suggestion_votes SET vote_type = ? WHERE suggestion_id = ? AND user_id = ?');
      updateStmt.run(voteType, suggestion.id, interaction.user.id);
      
      await interaction.reply({
        content: `✅ Your vote has been changed to ${voteType}.`,
        ephemeral: true,
      });
    }
  } else {
    // * Add new vote
    const insertStmt = client.db.prepare('INSERT INTO suggestion_votes (suggestion_id, user_id, vote_type) VALUES (?, ?, ?)');
    insertStmt.run(suggestion.id, interaction.user.id, voteType);
    
    await interaction.reply({
      content: `✅ You ${voteType}d this suggestion!`,
      ephemeral: true,
    });
  }
  
  // * Update vote counts
  const upvotesStmt = client.db.prepare('SELECT COUNT(*) as count FROM suggestion_votes WHERE suggestion_id = ? AND vote_type = ?');
  const upvotes = upvotesStmt.get(suggestion.id, 'upvote').count;
  const downvotes = upvotesStmt.get(suggestion.id, 'downvote').count;
  
  // * Update suggestion in database
  const updateSuggestionStmt = client.db.prepare('UPDATE suggestions SET upvotes = ?, downvotes = ? WHERE id = ?');
  updateSuggestionStmt.run(upvotes, downvotes, suggestion.id);
  
  // * Update embed
  const embed = interaction.message.embeds[0];
  embed.fields[0].value = upvotes.toString();
  embed.fields[1].value = downvotes.toString();
  embed.fields[2].value = (upvotes - downvotes).toString();
  
  await interaction.message.edit({ embeds: [embed] });
}




