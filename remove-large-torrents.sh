#!/bin/bash
# * Remove Large Torrent Files Script
# * Removes large torrent downloads to free up more space

set -e

echo "🎬 Removing Large Torrent Files..."
echo "Date: $(date)"
echo ""

# * Function to safely remove files/directories
remove_safely() {
    local path="$1"
    local description="$2"
    
    if [ -e "$path" ]; then
        size=$(du -sh "$path" 2>/dev/null | cut -f1 || echo "0")
        echo "🗑️  Found: $description - $size"
        
        if rm -rf "$path" 2>/dev/null; then
            echo "   ✅ Removed: $path"
        else
            echo "   ❌ Failed to remove: $path"
        fi
    fi
}

echo "🎬 Step 1: Removing large movie torrents from /opt/filemoon-uploader/server/torrents/..."

# * Remove large movie files
large_movies=(
    "/opt/filemoon-uploader/server/torrents/Deadpool 2016 1080p BluRay x264 DTS-JYK"
    "/opt/filemoon-uploader/server/torrents/Spider-Man Into The Spider-Verse (2018) [BluRay] [1080p] [YTS.AM]"
    "/opt/filemoon-uploader/server/torrents/Batman The Dark Knight (2008) [1080p]"
    "/opt/filemoon-uploader/server/torrents/Inception.2010.1080p.BluRay.DDP5.1.x265.10bit-GalaxyRG265[TGx]"
)

for movie in "${large_movies[@]}"; do
    remove_safely "$movie" "Movie torrent: $(basename "$movie")"
done

echo ""
echo "🎬 Step 2: Removing large movie torrents from /root/filemoon-uploader/server/torrents/..."

# * Remove large movie files from root directory
root_movies=(
    "/root/filemoon-uploader/server/torrents/Drive Back 2024 1080p WEB-DL x265 DDP-KiNGDOM.mkv"
    "/root/filemoon-uploader/server/torrents/Southpaw.2015.1080p.REPACK.BluRay.x264.AC3-ETRG.mp4"
)

for movie in "${root_movies[@]}"; do
    remove_safely "$movie" "Root movie file: $(basename "$movie")"
done

echo ""
echo "🎬 Step 3: Removing Witcher torrents from /home/spiedz/downloads/qbittorrent/..."

# * Remove Witcher series torrents
witcher_episodes=(
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S03E03.Reunion.1080p.NF.WEB-DL.DDP5.1.x264-NTb[TGx]"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S03E07.Out.of.the.Fire.Into.the.Frying.Pan.1080p.NF.WEB-DL.DDP5.1.x264-NTb[TGx]"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S03E02.Unbound.1080p.NF.WEB-DL.DDP5.1.x264-NTb[TGx]"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S02E06.Dear.Friend.2160p.10bit.HDR.WEBRip.6CH.x265.HEVC-PSA.mkv"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S02E07.1080p.WEB.H264-PECULATE[TGx]"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S03E06.Everybody.Has.a.Plan.til.They.Get.Punched.in.the.Face.1080p.NF.WEB-DL.DDP5.1.x264-NTb[TGx]"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S03E08.The.Cost.of.Chaos.1080p.NF.WEB-DL.DDP5.1.x264-NTb[TGx]"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S02E03.What.Is.Lost.2160p.10bit.HDR.WEBRip.6CH.x265.HEVC-PSA.mkv"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S03E04.The.Invitation.1080p.NF.WEB-DL.DDP5.1.x264-NTb[TGx]"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S02E08.Family.2160p.10bit.HDR.WEBRip.6CH.x265.HEVC-PSA.mkv"
    "/home/spiedz/downloads/qbittorrent/The.Witcher.S02E05.Turn.Your.Back.2160p.10bit.HDR.WEBRip.6CH.x265.HEVC-PSA.mkv"
)

for episode in "${witcher_episodes[@]}"; do
    remove_safely "$episode" "Witcher episode: $(basename "$episode")"
done

echo ""
echo "🎬 Step 4: Removing Queen's Gambit torrents..."

# * Remove Queen's Gambit torrents
queens_gambit=(
    "/home/spiedz/downloads/qbittorrent/The Queen's Gambit Gambit Królowej [PROAC]"
)

for gambit in "${queens_gambit[@]}"; do
    remove_safely "$gambit" "Queen's Gambit: $(basename "$gambit")"
done

echo ""
echo "🧹 Step 5: Cleaning up qBittorrent configuration..."

# * Stop qBittorrent if running
systemctl stop qbittorrent 2>/dev/null || true

# * Clean qBittorrent data
qbittorrent_paths=(
    "/root/.config/qBittorrent"
    "/home/spiedz/.config/qBittorrent"
)

for qb_path in "${qbittorrent_paths[@]}"; do
    remove_safely "$qb_path" "qBittorrent config: $qb_path"
done

echo ""
echo "🧹 Step 6: Removing any remaining torrent directories..."

# * Remove any remaining torrent directories
torrent_dirs=(
    "/opt/filemoon-uploader/server/torrents"
    "/root/filemoon-uploader/server/torrents"
    "/home/spiedz/downloads/qbittorrent"
    "/home/spiedz/downloads"
)

for torrent_dir in "${torrent_dirs[@]}"; do
    if [ -d "$torrent_dir" ]; then
        echo "🧹 Cleaning remaining files in: $torrent_dir"
        find "$torrent_dir" -type f -delete 2>/dev/null || true
        find "$torrent_dir" -type d -empty -delete 2>/dev/null || true
    fi
done

echo ""
echo "📊 Final Disk Usage:"
df -h

echo ""
echo "✅ Large torrent cleanup completed!"
echo "Date: $(date)"




