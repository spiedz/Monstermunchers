#!/usr/bin/env pwsh
# Upload Top 1000 Movies to FileMoon Uploader
# Uploads in batches of 200 to avoid timeouts

Write-Host "🎬 Top 1000 Movies Uploader" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════" -ForegroundColor Gray
Write-Host ""

$API_URL = "http://91.98.78.170:3001/api/queue/bulk"
$totalBatches = 5

Write-Host "📊 This will upload 1000 movies in 5 batches of 200" -ForegroundColor Yellow
Write-Host "⏱️  Estimated time: 15-20 minutes total" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press Enter to continue or Ctrl+C to cancel..."
Read-Host

for ($i = 1; $i -le $totalBatches; $i++) {
    $batchFile = "TOP_1000_MOVIES_BATCH_$i.json"
    
    if (!(Test-Path $batchFile)) {
        Write-Host "❌ File not found: $batchFile" -ForegroundColor Red
        Write-Host "   Run: node generate-top-1000-movies.js first" -ForegroundColor Yellow
        exit 1
    }
    
    Write-Host "📦 Batch $i/$totalBatches - Uploading $batchFile..." -ForegroundColor Cyan
    
    try {
        $json = Get-Content $batchFile -Raw
        $response = Invoke-RestMethod -Uri $API_URL `
            -Method Post `
            -ContentType "application/json" `
            -Body $json `
            -TimeoutSec 300 # 5 minute timeout per batch
        
        Write-Host "   ✅ Success!" -ForegroundColor Green
        Write-Host "      Added: $($response.added)/$($response.total)" -ForegroundColor White
        Write-Host "      Failed: $($response.failed)" -ForegroundColor $(if ($response.failed -gt 0) { "Yellow" } else { "Gray" })
        Write-Host "      Duplicates: $($response.stats.duplicates)" -ForegroundColor Gray
        Write-Host "      Duration: $($response.stats.duration)s" -ForegroundColor Gray
        Write-Host ""
        
        # Save results
        $resultFile = "upload_result_batch_$i.json"
        $response | ConvertTo-Json -Depth 10 | Out-File $resultFile
        Write-Host "      📝 Full results saved to: $resultFile" -ForegroundColor Gray
        Write-Host ""
        
    } catch {
        Write-Host "   ❌ Error uploading batch $i" -ForegroundColor Red
        Write-Host "      $($_.Exception.Message)" -ForegroundColor Red
        Write-Host ""
        Write-Host "Continue with next batch? (Y/N)" -ForegroundColor Yellow
        $continue = Read-Host
        if ($continue -ne 'Y' -and $continue -ne 'y') {
            Write-Host "Upload cancelled." -ForegroundColor Yellow
            exit 1
        }
    }
    
    # Wait between batches to avoid overwhelming the server
    if ($i -lt $totalBatches) {
        Write-Host "⏳ Waiting 5 seconds before next batch..." -ForegroundColor Gray
        Start-Sleep -Seconds 5
    }
}

Write-Host ""
Write-Host "🎉 ═══════════════════════════════════════" -ForegroundColor Green
Write-Host "🎉 ALL BATCHES UPLOADED!" -ForegroundColor Green
Write-Host "🎉 ═══════════════════════════════════════" -ForegroundColor Green
Write-Host ""
Write-Host "📊 Next steps:" -ForegroundColor Cyan
Write-Host "   1. Check FileMoon uploader queue: http://91.98.78.170:3001" -ForegroundColor White
Write-Host "   2. Monitor download progress" -ForegroundColor White
Write-Host "   3. Wait for uploads to FileMoon to complete" -ForegroundColor White
Write-Host "   4. Movies will appear on MonsterMunchers automatically!" -ForegroundColor White
Write-Host ""
Write-Host "💡 Tip: Downloads happen in priority order (priority=1 first)" -ForegroundColor Yellow
Write-Host ""




