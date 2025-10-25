/**
 * Notification Service
 * Sends notifications via Discord webhook and/or email
 */

import axios from 'axios';
import nodemailer from 'nodemailer';
import { NOTIFICATIONS } from './config.js';

// * Initialize email transporter (lazy initialization)
let emailTransporter = null;

function getEmailTransporter() {
  if (!NOTIFICATIONS.EMAIL_ENABLED) {
    return null;
  }
  
  if (!emailTransporter) {
    emailTransporter = nodemailer.createTransporter({
      host: NOTIFICATIONS.SMTP_HOST,
      port: NOTIFICATIONS.SMTP_PORT,
      secure: NOTIFICATIONS.SMTP_SECURE, // * true for 465, false for other ports
      auth: {
        user: NOTIFICATIONS.SMTP_USER,
        pass: NOTIFICATIONS.SMTP_PASS
      }
    });
  }
  
  return emailTransporter;
}

/**
 * Send Discord notification
 */
async function sendDiscordNotification(title, description, color = 0x00FF00, fields = []) {
  if (!NOTIFICATIONS.DISCORD_WEBHOOK) {
    return; // * Discord not configured
  }
  
  try {
    await axios.post(NOTIFICATIONS.DISCORD_WEBHOOK, {
      embeds: [{
        title,
        description,
        color,
        fields,
        timestamp: new Date().toISOString()
      }]
    });
  } catch (error) {
    console.error('❌ Failed to send Discord notification:', error.message);
  }
}

/**
 * Send email notification (if configured)
 */
async function sendEmailNotification(subject, body) {
  if (!NOTIFICATIONS.EMAIL_ENABLED) {
    return; // * Email not configured
  }
  
  const transporter = getEmailTransporter();
  if (!transporter) {
    return;
  }
  
  try {
    await transporter.sendMail({
      from: NOTIFICATIONS.EMAIL_FROM || NOTIFICATIONS.SMTP_USER,
      to: NOTIFICATIONS.EMAIL_TO,
      subject: `[FileMoon Uploader] ${subject}`,
      text: body,
      html: body.replace(/\n/g, '<br>')
    });
    console.log('📧 Email sent:', subject);
  } catch (error) {
    console.error('❌ Failed to send email notification:', error.message);
  }
}

/**
 * Notify when download starts
 */
export function notifyDownloadStarted(video) {
  const title = '⬇️ Download Started';
  const description = `Starting download: **${video.title}**`;
  
  sendDiscordNotification(title, description, 0x3498DB);
}

/**
 * Notify when download completes
 */
export function notifyDownloadCompleted(video) {
  const title = '✅ Download Completed';
  const description = `Downloaded: **${video.title}**`;
  
  sendDiscordNotification(title, description, 0x2ECC71);
}

/**
 * Notify when upload completes
 */
export function notifyUploadCompleted(video) {
  const title = '🎉 Upload Complete!';
  const description = `Successfully uploaded: **${video.title}**`;
  
  const fields = [
    {
      name: 'Embed URL',
      value: video.filemoon_embed_url || 'Pending...'
    },
    {
      name: 'File Size',
      value: video.file_size ? `${(video.file_size / 1024 / 1024 / 1024).toFixed(2)} GB` : 'Unknown'
    }
  ];
  
  sendDiscordNotification(title, description, 0x1ABC9C, fields);
  sendEmailNotification(
    `Upload Complete: ${video.title}`,
    `Video successfully uploaded to FileMoon!\n\nEmbed URL: ${video.filemoon_embed_url}`
  );
}

/**
 * Notify when download/upload fails
 */
export function notifyError(video, error) {
  const title = '❌ Error Occurred';
  const description = `Failed: **${video.title}**`;
  
  const fields = [
    {
      name: 'Error',
      value: error.message || 'Unknown error'
    }
  ];
  
  sendDiscordNotification(title, description, 0xE74C3C, fields);
  sendEmailNotification(
    `Error: ${video.title}`,
    `An error occurred:\n\n${error.message}`
  );
}

/**
 * Notify when video is queued
 */
export function notifyQueued(video) {
  const title = '📋 Video Queued';
  const description = `Added to queue: **${video.title}**`;
  
  sendDiscordNotification(title, description, 0xF39C12);
}

/**
 * Send daily summary notification
 */
export async function sendDailySummary() {
  try {
    const Database = (await import('better-sqlite3')).default;
    const db = new Database('./server/database/videos.db');
    
    // * Get stats for last 24 hours
    const stats = db.prepare(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'completed' AND datetime(completed_at) >= datetime('now', '-24 hours')) as completed,
        COUNT(*) FILTER (WHERE status = 'failed' AND datetime(updated_at) >= datetime('now', '-24 hours')) as failed,
        COUNT(*) FILTER (WHERE status = 'queued') as queued,
        COUNT(*) FILTER (WHERE status = 'downloading') as downloading,
        COUNT(*) FILTER (WHERE status = 'uploading') as uploading
      FROM videos
    `).get();
    
    const total = stats.completed + stats.failed;
    const successRate = total > 0 ? ((stats.completed / total) * 100).toFixed(1) : 0;
    
    // * Get top failed reasons
    const failedReasons = db.prepare(`
      SELECT error_message, COUNT(*) as count 
      FROM videos 
      WHERE status = 'failed' 
        AND error_message IS NOT NULL
        AND datetime(updated_at) >= datetime('now', '-24 hours')
      GROUP BY error_message
      ORDER BY count DESC
      LIMIT 3
    `).all();
    
    db.close();
    
    const title = '📊 Daily Summary Report';
    const description = `**Last 24 Hours Performance**`;
    
    const fields = [
      {
        name: '✅ Completed',
        value: stats.completed.toString(),
        inline: true
      },
      {
        name: '❌ Failed',
        value: stats.failed.toString(),
        inline: true
      },
      {
        name: '📈 Success Rate',
        value: `${successRate}%`,
        inline: true
      },
      {
        name: '📋 Queued',
        value: stats.queued.toString(),
        inline: true
      },
      {
        name: '⬇️ Downloading',
        value: stats.downloading.toString(),
        inline: true
      },
      {
        name: '⬆️ Uploading',
        value: stats.uploading.toString(),
        inline: true
      }
    ];
    
    if (failedReasons.length > 0) {
      fields.push({
        name: '🔍 Top Failure Reasons',
        value: failedReasons.map(r => `• ${r.error_message.substring(0, 60)}... (${r.count})`).join('\n')
      });
    }
    
    await sendDiscordNotification(title, description, 0x3498DB, fields);
    
    const emailBody = `Daily Summary Report\n\n` +
      `Last 24 Hours:\n` +
      `✅ Completed: ${stats.completed}\n` +
      `❌ Failed: ${stats.failed}\n` +
      `📈 Success Rate: ${successRate}%\n` +
      `📋 Queued: ${stats.queued}\n` +
      `⬇️ Downloading: ${stats.downloading}\n` +
      `⬆️ Uploading: ${stats.uploading}\n`;
    
    await sendEmailNotification('Daily Summary', emailBody);
    
    console.log('📊 Daily summary sent');
  } catch (error) {
    console.error('❌ Failed to send daily summary:', error.message);
  }
}

/**
 * Alert on high failure rate
 */
export async function alertHighFailureRate() {
  try {
    const Database = (await import('better-sqlite3')).default;
    const db = new Database('./server/database/videos.db');
    
    const stats = db.prepare(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'completed' AND datetime(completed_at) >= datetime('now', '-6 hours')) as completed,
        COUNT(*) FILTER (WHERE status = 'failed' AND datetime(updated_at) >= datetime('now', '-6 hours')) as failed
      FROM videos
    `).get();
    
    db.close();
    
    const total = stats.completed + stats.failed;
    if (total === 0) return; // * No data
    
    const failureRate = ((stats.failed / total) * 100).toFixed(1);
    
    if (parseFloat(failureRate) > 20) {
      const title = '⚠️ High Failure Rate Alert';
      const description = `Failure rate is **${failureRate}%** (last 6 hours)`;
      
      const fields = [
        {
          name: 'Failed',
          value: stats.failed.toString(),
          inline: true
        },
        {
          name: 'Completed',
          value: stats.completed.toString(),
          inline: true
        },
        {
          name: 'Total',
          value: total.toString(),
          inline: true
        }
      ];
      
      await sendDiscordNotification(title, description, 0xE74C3C, fields);
      await sendEmailNotification('High Failure Rate Alert', `Failure rate: ${failureRate}%\n\nFailed: ${stats.failed}\nCompleted: ${stats.completed}`);
      
      console.log(`⚠️ High failure rate alert sent: ${failureRate}%`);
    }
  } catch (error) {
    console.error('❌ Failed to check failure rate:', error.message);
  }
}

/**
 * Alert on low disk space
 */
export async function alertLowDiskSpace() {
  try {
    const { execSync } = await import('child_process');
    
    let diskUsage = { available: 0, percentUsed: 0 };
    
    if (process.platform === 'win32') {
      // * Windows
      const output = execSync('wmic logicaldisk get size,freespace,caption', { encoding: 'utf-8' });
      const lines = output.split('\n').filter(l => l.trim());
      if (lines.length > 1) {
        const drive = lines[1].trim().split(/\s+/);
        const freeSpace = parseInt(drive[1]) || 0;
        const totalSpace = parseInt(drive[2]) || 0;
        diskUsage = {
          available: Math.round(freeSpace / 1024 / 1024 / 1024),
          percentUsed: totalSpace > 0 ? Math.round(((totalSpace - freeSpace) / totalSpace) * 100) : 0
        };
      }
    } else {
      // * Linux/Unix
      const output = execSync('df -BG / | tail -1', { encoding: 'utf-8' });
      const parts = output.trim().split(/\s+/);
      diskUsage = {
        available: parseInt(parts[3]),
        percentUsed: parseInt(parts[4])
      };
    }
    
    if (diskUsage.available < 20) {
      const title = '💾 Low Disk Space Alert';
      const description = `**${diskUsage.available}GB available** (${diskUsage.percentUsed}% used)`;
      
      await sendDiscordNotification(title, description, 0xE74C3C);
      await sendEmailNotification('Low Disk Space Alert', `Available: ${diskUsage.available}GB\nUsed: ${diskUsage.percentUsed}%\n\nCleanup recommended!`);
      
      console.log(`💾 Low disk space alert sent: ${diskUsage.available}GB available`);
    }
  } catch (error) {
    console.error('❌ Failed to check disk space:', error.message);
  }
}

/**
 * Start notification services (daily summary, automated alerts)
 */
export async function startNotificationServices() {
  const enabled = process.env.ENABLE_NOTIFICATIONS !== 'false'; // * Enabled by default
  
  if (!enabled || (!NOTIFICATIONS.DISCORD_WEBHOOK && !NOTIFICATIONS.EMAIL_ENABLED)) {
    console.log('📢 Notification services disabled (no Discord or Email configured)');
    return;
  }
  
  console.log('📢 Starting notification services...');
  
  // * Daily summary at 9 AM
  const cron = (await import('node-cron')).default;
  cron.schedule('0 9 * * *', async () => {
    console.log('📊 Sending daily summary...');
    await sendDailySummary();
  });
  
  // * Check failure rate every 2 hours
  setInterval(async () => {
    await alertHighFailureRate();
  }, 2 * 60 * 60 * 1000);
  
  // * Check disk space every 6 hours
  setInterval(async () => {
    await alertLowDiskSpace();
  }, 6 * 60 * 60 * 1000);
  
  console.log('✅ Notification services started');
  console.log('   📊 Daily summary: 9:00 AM');
  console.log('   ⚠️  Failure rate check: Every 2 hours');
  console.log('   💾 Disk space check: Every 6 hours');
}

export default {
  notifyDownloadStarted,
  notifyDownloadCompleted,
  notifyUploadCompleted,
  notifyError,
  notifyQueued,
  sendDailySummary,
  alertHighFailureRate,
  alertLowDiskSpace,
  startNotificationServices
};




