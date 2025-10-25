# 🔌 FileMoon FTP Setup

## Important: FileMoon Uses FTP Upload

FileMoon provides file hosting via **FTP upload**, not HTTP API. Files are synced to your account **5 minutes after upload completes**.

## Your FTP Credentials

Your FileMoon FTP details are **already configured** in `.env`:

```
Host: ftp.filemoon.sx
Username: spiedz
Password: o1t2fsv01k
Port: 21 (standard FTP)
```

FTP URL: `ftp://spiedz:o1t2fsv01k@ftp.filemoon.sx/`

## How It Works

1. **Service downloads** torrent to `server/torrents/`
2. **Uploads via FTP** to `ftp.filemoon.sx`
3. **FileMoon syncs** the file (~5 minutes)
4. **File becomes available** on FileMoon CDN
5. **Embed URL** can be used in your player

## File Sync Timing

⏰ **Important**: After FTP upload completes, wait **~5 minutes** before the file is:
- Synced to your FileMoon account
- Available for streaming
- Accessible via embed URL

The service will mark videos as "completed" immediately after FTP upload, but note they need 5 minutes to be fully active on FileMoon.

## Testing FTP Connection

```bash
# Test FTP connection
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/filemoon/test
```

**Expected Response:**
```json
{
  "success": true,
  "fileCount": 0,
  "host": "ftp.filemoon.sx",
  "user": "spiedz"
}
```

## List Files on FileMoon

```bash
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/filemoon/files
```

## Manual FTP Upload (Optional)

You can also upload manually using any FTP client:

### Using FileZilla
1. Host: `ftp.filemoon.sx`
2. Username: `spiedz`
3. Password: `o1t2fsv01k`
4. Port: `21`
5. Upload files to root directory

### Using Command Line (Windows)
```powershell
ftp ftp.filemoon.sx
# Login: spiedz
# Password: o1t2fsv01k
# > put yourfile.mp4
```

### Using WinSCP
- Protocol: FTP
- Host: ftp.filemoon.sx
- Port: 21
- Username: spiedz
- Password: o1t2fsv01k

## File Limits

- **Max file size**: 100 GB per upload
- **Upload speed**: Depends on your connection
- **Storage**: Check your FileMoon account for quota

## Getting Embed URLs

After upload and sync (5 minutes), your files will appear in your FileMoon account dashboard:

1. Go to https://filemoon.sx/account
2. View your uploaded files
3. Copy the embed URL for each file
4. Update the database with the correct URL

**Note**: The service generates estimated URLs immediately, but you should verify/update them after the 5-minute sync period.

## Troubleshooting

### "FTP connection failed"
- Verify credentials are correct in `.env`
- Check firewall isn't blocking port 21
- Ensure internet connection is stable

### "Upload stuck at 99%"
- Large files take time to finalize
- Wait for completion
- Check available disk space

### "File not appearing in FileMoon account"
- Wait the full 5 minutes for sync
- Refresh your FileMoon dashboard
- Check file was uploaded successfully

### "Can't connect to FTP server"
```bash
# Test with curl
curl -v ftp://spiedz:o1t2fsv01k@ftp.filemoon.sx/
```

## Security Notes

⚠️ **Your FTP credentials are stored in `.env` file**
- Never commit `.env` to git (already in .gitignore)
- Keep credentials secure
- Don't share your `.env` file
- Consider changing password if exposed

## FileMoon Account

Access your FileMoon dashboard:
- URL: https://filemoon.sx/account
- View uploaded files
- Check storage quota
- Manage files
- Get actual embed URLs after sync

---

**Ready to upload?** Just add videos to the queue and the service handles everything automatically! 🚀





